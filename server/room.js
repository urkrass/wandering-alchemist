import { Room } from '@colyseus/core';
import { limits, roomIndex, Budget, templates, isKey, isNumber, isRecord, isValue } from './policy.js';
import { initialChapter, applyChapterAction } from '../shared/chapter.js';
import { newCombat, addFighter, combatAction, advanceCombat } from '../shared/combat.js';
import { initialAlchemy, applyAlchemyAction } from '../shared/alchemy.js';
import { LabCheckpoints } from './lab-checkpoints.js';
import { canWalk } from '../shared/terrain.js';
import { DEFAULT_APPEARANCE, isValidAppearance } from '../shared/appearance.js';

const aliases = ['Copper Finch', 'Juniper Hare', 'Saffron Moth', 'Silver Wren'];
const motions = new Set(['idle', 'walk', 'run', 'interact']);
function allowedKey(map, key) {
  return isKey(key) && (Object.hasOwn(map, key) || Object.keys(map).length < limits.keys);
}
function freshWorld() {
  return {objects: Object.create(null), values: Object.create(null), scores: Object.create(null)};
}
export class ClassroomRoom extends Room {
  async onCreate({code, game, template}) {
    this.maxClients = limits.players;
    this.setSeatReservationTime(12);
    await this.setPrivate(true);
    this.patchRate = null;
    this.code = code;
    this.motion = new Map();
    this.strokes = new Map();
    this.budget = new Budget(48, 1000);
    this.actionBudget = new Budget(10, 1000);
    this.lastScore = new Map();
    this.recentRequests = new Map();
    this.lastAction = Date.now();
    this.dirty = true;
    this.closing = false;
    this.data = {
      code, game, template, host: null, turn: null, players: Object.create(null),
      ...freshWorld(), quest: template === 'rpg' ? initialChapter() : null,
      startedAt: Date.now(), revision: 0, time: Date.now(),
    };
    if (template === 'rpg') {
      this.data.combat = newCombat();
      this.data.alchemyVersion = 1;
      this.alchemy = initialAlchemy();
      this.checkpoints = new LabCheckpoints();
      this.labDirty = true;
    }
    roomIndex.set(code, this);
    const handle = (type, fn) => this.onMessage(type, (client, msg) => {
      if (!this.budget.take(client.sessionId)) return client.leave(4008);
      if (!this.closing && this.data.players[client.sessionId]?.connected) fn.call(this, client, msg);
    });
    handle('move', this.movePlayer);
    handle('act', this.act);
    handle('sync', client => client.send('state', this.snapshot(true)));
    handle('ping', (client, msg) => {
      if (isRecord(msg) && Number.isSafeInteger(msg.nonce)) client.send('pong', {nonce:msg.nonce});
    });
    this.onMessage('*', client => client.leave(4002));
    this.setSimulationInterval(delta => {
      const now = Date.now();
      if (now - this.lastAction > limits.idleMs || now - this.data.startedAt > limits.lifetimeMs) {
        this.closeRoom('The room has expired.');
      } else {
        if(this.data.combat&&advanceCombat(this.data.combat,this.data.players,now,delta/1000)){
          this.data.revision++;
          this.dirty=true;
        }
        if(this.dirty){
          this.broadcast('state', this.snapshot(this.labDirty));
          this.labDirty = false;
          this.dirty=false;
        }
      }
    }, 100);
  }
  snapshot(includeLab = false) {
    this.data.time = Date.now();
    // Lab geometry and inventory change far less often than player movement.
    return includeLab && this.alchemy ? {...this.data, alchemy:this.alchemy} : this.data;
  }
  labChanged() {
    this.labDirty = true;
    this.changed();
  }
  changed() {
    this.data.revision++;
    this.lastAction = Date.now();
    this.dirty = true;
  }
  onJoin(client) {
    const id = client.sessionId;
    const {players, template} = this.data;
    const occupied = new Set(Object.values(players).map(p => p.slot));
    const slot = aliases.findIndex((_, i) => !occupied.has(i));
    players[id] = {slot, alias: aliases[slot], x: 0, z: template === 'rpg' ? 9 : 0, facing: 0, animation: 'idle', connected: true};
    if (template === 'rpg') players[id].appearance = {...DEFAULT_APPEARANCE};
    if(this.data.combat)addFighter(this.data.combat,id);
    this.motion.set(id, {time:Date.now(), allowance:0.45});
    this.data.scores[id] = 0;
    this.data.host ??= id;
    this.data.turn ??= id;
    if (this.alchemy) this.labDirty = true;
    this.changed();
    client.send('state', this.snapshot(true));
  }
  async onLeave(client, consented) {
    const id = client.sessionId;
    const actor = this.data.players[id];
    if (!actor) return;
    this.strokes.delete(id);
    actor.connected = false;
    actor.animation = 'idle';
    if (this.alchemy) this.labDirty = true;
    this.changed();
    if (!consented && !this.closing) {
      try {
        const returning = await this.allowReconnection(client, limits.graceSeconds);
        actor.connected = true;
        if (this.alchemy) this.labDirty = true;
        this.motion.set(id, {time:Date.now(), allowance:0.45});
        this.changed();
        returning.send('state', this.snapshot(true));
        return;
      } catch { /* Grace period ended or staff closed the room. */ }
    }
    delete this.data.players[id];
    delete this.data.scores[id];
    if(this.data.combat)delete this.data.combat.fighters[id];
    this.motion.delete(id);
    this.lastScore.delete(id);
    this.recentRequests.delete(id);
    this.budget.entries.delete(id);
    this.actionBudget.entries.delete(id);
    const next = Object.keys(this.data.players).find(key => this.data.players[key].connected)
      ?? Object.keys(this.data.players)[0] ?? null;
    if (this.data.host === id) this.data.host = next;
    if (this.data.turn === id) this.data.turn = next;
    if (this.alchemy) this.labDirty = true;
    this.changed();
  }
  closeRoom(message) {
    if (this.closing) return;
    this.closing = true;
    this.broadcast('notice', {message});
    this.disconnect(4000).catch(() => {});
  }
  onDispose() { roomIndex.delete(this.code); }
  movePlayer(client, msg) {
    if (!isRecord(msg) || !isNumber(msg.x, 1000) || !isNumber(msg.z, 1000)
      || !isNumber(msg.facing, 8 * Math.PI) || !motions.has(msg.animation)) return;
    const id = client.sessionId;
    const actor = this.data.players[id];
    const dx = msg.x - actor.x, dz = msg.z - actor.z;
    if (this.data.template === 'rpg') {
      const now = Date.now();
      const movement = this.motion.get(id);
      const distance = Math.hypot(dx, dz);
      movement.allowance = Math.min(1.7, movement.allowance + (now - movement.time) * 0.0055);
      movement.time = now;
      if (distance > movement.allowance + 0.001) return client.send('correction', {...actor});
      const steps = Math.ceil(distance / 0.18);
      for (let i = 1; i <= steps; i++) {
        if (!canWalk(actor.x + dx * i / steps, actor.z + dz * i / steps)) return client.send('correction', {...actor});
      }
      movement.allowance = Math.max(0, movement.allowance - distance);
    }
    if (dx === 0 && dz === 0 && actor.facing === msg.facing && actor.animation === msg.animation) return;
    if(dx||dz)this.strokes.delete(id);
    Object.assign(actor, {x:msg.x, z:msg.z, facing:msg.facing, animation:msg.animation});
    this.changed();
  }
  act(client, msg) {
    const id = client.sessionId;
    if (!isRecord(msg) || typeof msg.type !== 'string') return;
    const requestId = Number.isSafeInteger(msg.requestId) && msg.requestId >= 0 ? msg.requestId : null;
    const recent = this.recentRequests.get(id) || new Map();
    const answer = (ok, reason, notice, quiet, outcome) => {
      if (!['chapter', 'combat', 'alchemy'].includes(msg.type)) return;
      const receipt = {type:msg.type+'-result',ok,reason,requestId,revision:this.data.revision,...(notice?{notice}:{}),...(quiet?{quiet}:{} )};
      if (outcome) Object.assign(receipt, {outcome,message:notice});
      if (requestId !== null && recent.has(requestId)) recent.set(requestId,receipt);
      if (ok&&!quiet) client.send('state',this.snapshot(msg.type === 'alchemy'));
      client.send('event',receipt);
    };
    const reject = message => {
      answer(false, message);
      client.send('notice', {message});
    };
    if (msg.requestId !== undefined && requestId === null) return reject('Choose a valid action identifier.');
    if (requestId !== null) {
      if (recent.has(requestId)) {
        const receipt = recent.get(requestId);
        if (receipt) {
          if (receipt.ok) client.send('state',this.snapshot(msg.type === 'alchemy'));
          client.send('event',receipt);
        }
        return;
      }
      recent.set(requestId,null);
      if (recent.size > 64) recent.delete(recent.keys().next().value);
      this.recentRequests.set(id,recent);
    }
    if (!this.actionBudget.take(id)) return reject('Give the instrument a moment before trying again.');
    const {type, key, value} = msg;
    const d = this.data;
    let notice, outcome;
    if (type === 'close' || type === 'reset') {
      if (id !== d.host) return reject('Only the room host can do that.');
      if (type === 'close') return this.closeRoom('The host closed the room.');
      Object.assign(d, freshWorld(), {turn:d.host, quest:d.template === 'rpg' ? initialChapter() : null});
      this.resetCombat();
      for (const [playerId, actor] of Object.entries(d.players)) {
        d.scores[playerId] = 0;
        Object.assign(actor, {x:0,z:d.template === 'rpg' ? 9 : 0,facing:0,animation:'idle'});
      }
    } else {
      if (!templates[d.template].includes(type)) return reject('This room does not support that action.');
      if (d.template === 'turns' && d.turn !== id) return reject('Wait for your turn.');
      switch (type) {
        case 'claim':
          if (!allowedKey(d.objects, key)) return reject('Choose an available object.');
          if (Object.hasOwn(d.objects, key)) return reject('Someone already collected this object.');
          d.objects[key] = id;
          break;
        case 'toggle':
          if (!allowedKey(d.values, key)) return reject('Choose an available switch.');
          d.values[key] = !d.values[key];
          break;
        case 'set':
          if (!allowedKey(d.values, key) || !isValue(value)) return reject('Choose a supported key and value.');
          d.values[key] = value;
          break;
        case 'turn': {
          const ids = Object.keys(d.players).filter(pid => d.players[pid].connected);
          d.turn = ids[(ids.indexOf(id) + 1) % ids.length];
          break;
        }
        case 'score': {
          const now = Date.now();
          if (msg.delta !== 1 || now - (this.lastScore.get(id) || 0) < 500 || d.scores[id] >= 999) return;
          d.scores[id]++;
          this.lastScore.set(id, now);
          break;
        }
        case 'appearance': {
          if (!isValidAppearance(msg.appearance)) return reject('Choose an outfit from the travelling wardrobe.');
          const actor = d.players[id];
          if (Object.keys(DEFAULT_APPEARANCE).every(field => actor.appearance[field] === msg.appearance[field])) return;
          actor.appearance = {...msg.appearance};
          break;
        }
        case 'chapter': {
          if (!isRecord(msg.action) || !isKey(msg.action.type) || !isKey(msg.action.target)
            || (msg.action.value != null && !isKey(msg.action.value))) return reject('Choose a chapter action at a village site.');
          const players = Object.entries(d.players).filter(([, p]) => p.connected)
            .map(([pid,p]) => ({id:pid, x:p.x, z:p.z}));
          const actor = d.players[id];
          const result = applyChapterAction(d.quest, msg.action, {id,x:actor.x,z:actor.z,players,now:Date.now(),hostId:d.host});
          if (!result.ok) return reject(result.reason || 'Look closer and try again.');
          d.quest = result.chapter;
          if(msg.action.type==='reset')this.resetCombat();
          break;
        }
        case 'alchemy': {
          if (requestId === null || !isRecord(msg.action) || !isKey(msg.action.type)) {
            return answer(false, 'Choose a laboratory action and try again.');
          }
          // Gathering only adds one fixed item. An unrelated change to a partner's
          // shelf must not interrupt a timed sequence already in flight.
          const stroke=msg.action.type==='gather'&&this.strokes.has(id)&&msg.action.step>0;
          if (!Number.isSafeInteger(msg.action.revision) || (!stroke&&msg.action.revision !== this.alchemy.revision)) {
            client.send('state', this.snapshot(true));
            return answer(false, 'The workshop changed. Check the current journal and try again.');
          }
          const actor = d.players[id];
          const result = applyAlchemyAction(this.alchemy, msg.action, {
            id, hostId:d.host, x:actor.x, z:actor.z, now:Date.now(),
            chapter:d.quest, pack:d.combat.fighters[id].pack, players:d.players, strokes:this.strokes, jitter:65
          });
          if (!result.ok) return answer(false, result.reason);
          if(result.working)return answer(true,undefined,undefined,true);
          this.alchemy = result.state;
          this.labDirty = true;
          this.checkpoints.touched = true;
          notice = result.message;
          outcome = result.outcome;
          break;
        }
        case 'combat': {
          if(!isRecord(msg.action)||!isKey(msg.action.type))return answer(false,'Choose a sparring action.');
          const result=combatAction(d.combat,id,d.players[id],msg.action,Date.now());
          if(!result.ok)return answer(false,result.reason,undefined,result.quiet);
          notice=result.notice;
          break;
        }
      }
    }
    this.changed();
    const event = {type,actor:id,revision:d.revision};
    if (type === 'claim' || type === 'toggle' || type === 'set') event.key = key;
    if (type === 'toggle' || type === 'set') event.value = d.values[key];
    answer(true,undefined,notice,undefined,outcome);
    this.broadcast('event', event);
  }
  resetCombat(){
    if(!this.data.combat)return;
    this.data.combat=newCombat();
    for(const id of Object.keys(this.data.players))addFighter(this.data.combat,id);
  }
}
