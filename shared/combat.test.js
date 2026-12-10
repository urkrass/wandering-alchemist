import assert from 'node:assert/strict';
import test from 'node:test';
import {canWalk} from './terrain.js';
import {advanceCombat,addFighter,armorLimit,attackCombo,attackPlan,attackSpec,combatAction,combatOpportunity,healthLimit,newCombat,normalizePack,playerInBout,sentries,underThreat,yard} from './combat.js';

const local='solo';
const besideBell=()=>({...yard.bell,connected:true});
function training(){
  const actor=besideBell(),actors={[local]:actor},state=newCombat(null,local);
  const action=(type,fields={},now=1000)=>combatAction(state,local,actor,{type,...fields},now);
  return {actor,actors,state,action,fighter:state.fighters[local]};
}

test('old packs start with both weapons while saved gear and rewards survive normalization',()=>{
  assert.deepEqual(normalizePack(null),{weapons:['staff','blade'],weapon:'staff',salves:1,reward:false});
  assert.deepEqual(normalizePack({weapons:['blade','maul','unknown'],weapon:'maul',salves:36,reward:true}),
    {weapons:['staff','blade','maul'],weapon:'maul',salves:3,reward:true});
  assert.equal(normalizePack({weapon:'maul'}).weapon,'staff');
});

test('yard approaches are traversable and attacks require opt-in, reach and improved timing',()=>{
  const {actor,state,action,actors,fighter}=training();
  for(const point of [yard,yard.bell,yard.cache])assert.ok(canWalk(point.x,point.z));
  assert.equal(action('strike',{facing:0}).ok,false);
  assert.equal(action('equip',{weapon:'maul'}).ok,false);
  assert.equal(action('loot').ok,false);
  assert.equal(action('equip',{weapon:'blade'}).ok,true);
  assert.equal(combatOpportunity(state,local,actor).type,'ring');
  assert.equal(action('ring').ok,true);
  assert.equal(playerInBout(state,local),true);
  const [enemy]=state.enemies;
  actor.z=enemy.z-1.47;actor.x=enemy.x;
  assert.equal(action('strike',{facing:Math.PI},1100).ok,true);
  advanceCombat(state,actors,1300,0);
  assert.equal(enemy.hp,3,'a backwards strike misses');
  assert.deepEqual(state.impacts,[],'a miss does not create a contact effect');
  assert.equal(attackPlan(fighter,1350),null,'a known miss cannot open a link');
  assert.equal(action('strike',{facing:0},1550).ok,true);
  assert.equal(action('equip',{weapon:'staff'},1560).ok,false);
  advanceCombat(state,actors,1610,0);
  assert.equal(enemy.hp,3,'damage waits for the animation wind-up');
  advanceCombat(state,actors,1700,0);
  assert.equal(enemy.hp,1);
  assert.equal(fighter.pack.weapon,'blade');
  assert.deepEqual(state.impacts,[{at:1700,weapon:'blade',step:0,x:enemy.x,z:enemy.z,
    facing:0,kind:'hit',target:enemy.id,fighter:local}]);
});

test('dodge protects both meters, armor absorbs and overflows damage, and salve heals only HP',()=>{
  const {state,actors,actor,action,fighter}=training();
  action('ring');
  const [enemy]=state.enemies;
  actor.x=enemy.x;actor.z=enemy.z-1.04;
  advanceCombat(state,actors,1100,0);
  assert.equal(enemy.mode,'tell');
  assert.equal(underThreat(state,actor),true);
  const dodgeTime=enemy.until-180;
  assert.equal(action('dodge',{},dodgeTime).ok,true);
  assert.equal(action('dodge',{},dodgeTime+15).ok,false);
  advanceCombat(state,actors,enemy.until,0);
  assert.equal(fighter.hp,healthLimit);
  assert.equal(fighter.armor,armorLimit);
  assert.equal(fighter.hurtAt,0);
  advanceCombat(state,actors,enemy.until,0);
  assert.equal(enemy.mode,'tell');
  const blockedAt=enemy.until;
  advanceCombat(state,actors,blockedAt,0);
  assert.equal(fighter.hurtAt,blockedAt);
  assert.equal(fighter.armor,armorLimit-sentries.sprout.damage);
  assert.equal(fighter.hp,healthLimit);
  assert.equal(action('salve',{},blockedAt).ok,false);
  assert.equal(fighter.pack.salves,1);

  enemy.kind='keeper';
  advanceCombat(state,actors,enemy.until,0);
  const overflowAt=enemy.until;
  advanceCombat(state,actors,overflowAt,0);
  assert.equal(fighter.hurtAt,overflowAt);
  assert.equal(fighter.armor,0);
  assert.equal(fighter.hp,healthLimit-1);
  assert.equal(action('salve',{},overflowAt).ok,true);
  assert.equal(fighter.hp,healthLimit);
  assert.equal(fighter.armor,0);
  assert.equal(fighter.pack.salves,0);
  assert.equal(action('salve',{},overflowAt).ok,false);
});

test('armor defaults for older fighters, persists into the next wave and resets at the bell',()=>{
  const {state,actors,actor,action,fighter}=training();
  assert.equal(fighter.armor,armorLimit);
  action('ring');
  const [enemy]=state.enemies;
  actor.x=enemy.x;actor.z=enemy.z-1.04;
  delete fighter.armor;
  advanceCombat(state,actors,1100,0);
  const firstHit=enemy.until;
  advanceCombat(state,actors,firstHit,0);
  assert.equal(fighter.armor,armorLimit-sentries.sprout.damage);
  assert.equal(fighter.hp,healthLimit);

  enemy.hp=0;
  advanceCombat(state,actors,firstHit+1,0);
  assert.equal(state.phase,'between');
  advanceCombat(state,actors,state.nextWave,0);
  assert.equal(state.wave,2);
  assert.equal(fighter.armor,1);
  actor.z=yard.z+yard.radius+3;
  advanceCombat(state,actors,state.nextWave+1,0);
  assert.equal(state.phase,'rest');
  assert.equal(fighter.joined,false);
  Object.assign(actor,yard.bell);
  assert.equal(action('ring',{},state.nextWave+2).ok,true);
  assert.equal(fighter.armor,armorLimit);
  assert.equal(fighter.hurtAt,0);
  assert.deepEqual(fighter.pack,normalizePack(null));
});

test('both bouts award each entrant a personal prize, and the unlocked maul can be equipped',()=>{
  const {state,actor,actors,action,fighter}=training();
  addFighter(state,'partner');addFighter(state,'spectator');
  actors.partner=besideBell();actors.spectator=besideBell();
  action('equip',{weapon:'blade'});action('ring');
  assert.equal(combatAction(state,'partner',actors.partner,{type:'ring'},1080).ok,true);
  let now=1400;
  for(let wave=1;wave<=2;wave++){
    for(const enemy of state.enemies){
      actor.x=enemy.x;actor.z=enemy.z-.73;
      while(enemy.hp){
        assert.equal(action('strike',{facing:0},now).ok,true);
        advanceCombat(state,actors,fighter.strike.hitAt,0);
        now=fighter.strikeReady+22;
      }
    }
    if(wave===1){assert.equal(state.phase,'between');now=state.nextWave;advanceCombat(state,actors,now,0);now+=450;}
  }
  assert.equal(state.phase,'won');
  assert.equal(state.fighters.spectator.pack.reward,false);
  assert.equal(state.fighters.partner.pack.reward,true);
  assert.equal(action('loot',{},now).ok,false,'the reward still needs a nearby player');
  Object.assign(actor,yard.cache);
  assert.equal(action('loot',{},now).ok,true);
  assert.equal(action('loot',{},now+1).ok,false);
  assert.equal(action('equip',{weapon:'maul'},now+2).ok,true);
  assert.equal(fighter.pack.salves,2);
});

test('timed confirmed hits quicken the cadence and mark the three follow-up contacts',()=>{
  const {actor,actors,state,action,fighter}=training();
  action('ring');
  const [enemy]=state.enemies;
  Object.assign(actor,{x:enemy.x,z:enemy.z-1.47});
  enemy.hp=7;
  const hit=now=>action('strike',{facing:0},now);
  assert.equal(hit(1100).ok,true);
  assert.equal(fighter.strike.step,0);
  assert.equal(hit(1110).ok,false);
  const gaps=[];
  for(const step of [1,2,3]){
    const contact=fighter.strike.hitAt;
    assert.equal(attackCombo(fighter,contact-90).hits,step-1);
    assert.deepEqual(hit(contact-90),{ok:true,queued:true});
    assert.equal(hit(contact-70).ok,false,'only one follow-up is buffered');
    advanceCombat(state,actors,contact,0);
    const queued=fighter.queuedStrike;
    assert.equal(queued.fast,true);
    assert.ok(queued.start<fighter.strikeReady);
    advanceCombat(state,actors,queued.start,0);
    assert.equal(fighter.strike.step,step);
    gaps.push(fighter.strike.hitAt-contact);
    assert.equal(state.impacts.some(impact=>impact.combo===step+1),false,'no label precedes damage');
  }
  advanceCombat(state,actors,fighter.strike.hitAt,0);
  assert.deepEqual(gaps,[370,347,345]);
  assert.equal(enemy.hp,1);
  assert.equal(fighter.strike.combo,4);
  assert.deepEqual(state.impacts.filter(impact=>impact.combo).map(impact=>impact.combo),[3,4]);
  assert.equal(attackPlan(fighter,fighter.strike.hitAt),null,'the finisher ends the chain');
  assert.equal(hit(fighter.strikeReady+1).ok,true);
  assert.equal(fighter.strike.step,0);
});

test('late inputs wait longer and misses, long pauses and dodges clear the chain',()=>{
  const {actor,actors,state,action,fighter}=training();
  action('ring');
  const [enemy]=state.enemies;
  Object.assign(actor,{x:enemy.x,z:enemy.z-1.47});
  enemy.hp=10;
  const hit=(now,facing=0)=>action('strike',{facing},now);
  assert.equal(hit(1100,Math.PI).ok,true);
  assert.equal(hit(1200).queued,true);
  const resetAt=fighter.strikeReady;
  advanceCombat(state,actors,fighter.strike.hitAt,0);
  assert.equal(fighter.strike.combo,0);
  advanceCombat(state,actors,fighter.queuedStrike.start,0);
  assert.equal(fighter.strike.facing,Math.PI,'a missed opener keeps its full recovery');
  advanceCombat(state,actors,resetAt,0);
  assert.equal(fighter.strike.step,0);
  assert.equal(fighter.strike.facing,0);
  const contact=fighter.strike.hitAt;
  advanceCombat(state,actors,contact,0);
  assert.equal(fighter.strike.combo,1);
  assert.equal(hit(contact+235).queued,true);
  assert.equal(fighter.queuedStrike.fast,false);
  assert.equal(fighter.queuedStrike.start,fighter.strikeReady);
  advanceCombat(state,actors,fighter.strikeReady,0);
  advanceCombat(state,actors,fighter.strike.hitAt,0);
  assert.equal(fighter.strike.combo,2);
  assert.equal(hit(fighter.strike.hitAt+1300).ok,true,'a late attack starts its own chain');
  assert.equal(fighter.strike.step,0);
  const dodgeAt=fighter.strike.hitAt+1;
  assert.equal(hit(dodgeAt-40).queued,true);
  assert.equal(action('dodge',{},dodgeAt).ok,true);
  assert.equal(fighter.queuedStrike,null);
  assert.equal(hit(Math.max(fighter.strikeReady,fighter.evadeUntil)).ok,true);
  assert.equal(fighter.strike.step,0);
});

test('the staff reaches farther than before and the maul splashes beside its impact',()=>{
  const staff=training();
  staff.action('ring');
  const [sprout]=staff.state.enemies;
  Object.assign(staff.actor,{x:sprout.x,z:sprout.z-2.65});
  staff.action('strike',{facing:0},1100);
  advanceCombat(staff.state,staff.actors,staff.fighter.strike.hitAt,0);
  assert.equal(sprout.hp,2,'the staff connects beyond its old 2.32 reach');

  const {state,actor,actors,action,fighter}=training();
  fighter.pack=normalizePack({weapons:['maul'],weapon:'maul'});
  action('ring');
  Object.assign(actor,{x:yard.x,z:yard.z});
  const [enemy]=state.enemies;
  const direct={...enemy,kind:'keeper',hp:7,x:actor.x,z:actor.z+1.48};
  const side={...enemy,id:'side',hp:3,x:direct.x+.65,z:direct.z+.30};
  const outside={...enemy,id:'outside',hp:3,x:direct.x+1.6,z:direct.z};
  state.enemies=[direct,side,outside];
  const strikeAt=1100;
  assert.equal(action('strike',{facing:0},strikeAt).ok,true);
  advanceCombat(state,actors,fighter.strike.hitAt-1,0);
  assert.equal(side.hp,3);
  assert.deepEqual(state.impacts,[]);
  advanceCombat(state,actors,fighter.strike.hitAt,0);
  assert.deepEqual([direct.hp,side.hp,outside.hp],[4,2,3]);
  assert.equal(direct.mode,'recover');
  assert.deepEqual(fighter.strike.impact,{x:direct.x,z:direct.z,at:fighter.strike.hitAt,radius:attackSpec('maul').splashRadius});
  assert.deepEqual(state.impacts.map(({kind,target})=>[kind,target]),[['hit',direct.id],['splash',side.id]]);
  advanceCombat(state,actors,fighter.strike.hitAt+1,0);
  assert.deepEqual([direct.hp,side.hp,outside.hp],[4,2,3],'the splash resolves only once');
  assert.equal(state.impacts.length,2,'subsequent ticks do not replay the impact');
  advanceCombat(state,actors,fighter.strike.hitAt+650,0);
  assert.deepEqual(state.impacts,[],'spent effects are removed from room snapshots');
});
