import {canWalk} from './terrain.js';

export const healthLimit=6;
export const salveLimit=3;
export const yard=Object.freeze({
  x:-5.25,z:14.50,radius:3.36,
  bell:Object.freeze({x:-5.25,z:11.34}),
  cache:Object.freeze({x:-5.25,z:16.68})
});
export const weapons=Object.freeze({
  staff:Object.freeze({name:'Ash staff',description:'Two long sweeps lead into a thrust. Can reach two sentries.',reach:2.95,arc:1.02,damage:1,windup:150,recovery:530,count:2}),
  blade:Object.freeze({name:'Copper blade',description:'Two quick cuts lead into a close-range lunge.',reach:1.62,arc:.67,damage:2,windup:110,recovery:430,count:1}),
  maul:Object.freeze({name:'Ironwood maul',description:'Heavy blows interrupt the target and deal splash damage around the impact.',reach:1.91,arc:.81,damage:3,windup:275,recovery:810,count:1,stagger:650,splashRadius:.92,splashDamage:1})
});
const chains={
  staff:[weapons.staff,{...weapons.staff,arc:1.15,windup:135,recovery:460},
    {...weapons.staff,reach:3.15,arc:.40,damage:2,windup:190,recovery:610}],
  blade:[weapons.blade,{...weapons.blade,arc:.79,windup:110,recovery:370},
    {...weapons.blade,reach:1.83,arc:.52,damage:3,windup:165,recovery:530}],
  maul:[weapons.maul,{...weapons.maul,arc:.98,windup:225,recovery:680,splashRadius:1.02},
    {...weapons.maul,windup:315,recovery:970,splashRadius:1.30,splashDamage:2}]
};
export const comboLength=3;
const comboGrace=550,bufferLead=130;
const impactRetention=620,impactLimit=24;
export const attackSpec=(weapon,step=0)=>chains[weapon][step]||weapons[weapon];
export const sentries=Object.freeze({
  sprout:Object.freeze({name:'Wicker sprout',health:3,reach:1.56,arc:.75,windup:710,damage:1,speed:1.58,recovery:680}),
  keeper:Object.freeze({name:'Hedgerow keeper',health:7,reach:1.90,arc:Math.PI,windup:980,damage:2,speed:1.04,recovery:930})
});
const waves=[
  [['sedge','sprout',.34,1.22]],
  [['thorn','keeper',-.84,1.18],['rush','sprout',1.93,.44]]
];
export const waveCount=waves.length;
export const dodgeDuration=430;
const dodgeRecovery=940;
const approachDistance=1.93;
const fieldMargin=1.24;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const near=(actor,point)=>distance(actor,point)<approachDistance;
const angleTo=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);
const angleDelta=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
const active=state=>state.phase==='fighting'||state.phase==='between';
const inside=actor=>distance(actor,yard)<yard.radius+fieldMargin;
const canRing=actor=>inside(actor)&&near(actor,yard.bell);
const ready=(state,id)=>active(state)&&Boolean(state.fighters[id]?.joined);

export function normalizePack(value){
  const hasMaul=Array.isArray(value?.weapons)&&value.weapons.includes('maul');
  const owned=hasMaul?['staff','blade','maul']:['staff','blade'];
  return {weapons:owned,weapon:owned.includes(value?.weapon)?value.weapon:'staff',
    salves:Number.isInteger(value?.salves)?Math.min(salveLimit,Math.max(0,value.salves)):1,
    reward:value?.reward===true};
}
export function newCombat(pack,id){
  const state={version:1,phase:'idle',wave:0,enemies:[],impacts:[],nextWave:0,fighters:Object.create(null)};
  if(id)addFighter(state,id,pack);
  return state;
}
export function addFighter(state,id,pack){
  state.fighters[id]={pack:normalizePack(pack),joined:false,hp:healthLimit,strike:null,queuedStrike:null,strikeReady:0,evadeAt:0,evadeUntil:0,evadeReady:0,hurtAt:0};
}
export function playerInBout(state,id){return ready(state,id);}

function beginWave(state,number){
  state.wave=number;state.phase='fighting';
  state.impacts=[];
  for(const fighter of Object.values(state.fighters)){fighter.strike=null;fighter.queuedStrike=null;}
  state.enemies=waves[number-1].map(([id,kind,x,z])=>({id,kind,x:yard.x+x,z:yard.z+z,hp:sentries[kind].health,
    facing:Math.PI,mode:'approach',until:0,hurtAt:0}));
}
function enter(fighter){
  Object.assign(fighter,{joined:true,hp:healthLimit,strike:null,queuedStrike:null,strikeReady:0,evadeAt:0,evadeUntil:0,evadeReady:0,hurtAt:0});
}
export function combatOpportunity(state,id,actor){
  const fighter=state?.fighters[id];
  if(!fighter||ready(state,id))return null;
  if(fighter.pack.reward&&near(actor,yard.cache))return {type:'loot',name:'Open the prize chest',point:yard.cache,height:.78};
  if(canRing(actor))return {type:'ring',name:active(state)?'Join the bout':'Ring the sparring bell',point:yard.bell,height:1.29};
  return null;
}

export function nextAttackStep(fighter,now){
  const strike=fighter.strike;
  if(!Number.isInteger(strike?.step)||strike.weapon!==fighter.pack.weapon)return 0;
  return strike.step<comboLength-1&&now<=fighter.strikeReady+comboGrace?strike.step+1:0;
}
export function attackInput(fighter,now){
  if(now<fighter.evadeUntil||fighter.queuedStrike)return null;
  if(now>=fighter.strikeReady)return 'strike';
  if(nextAttackStep(fighter,now)>0&&now>=fighter.strike.hitAt-bufferLead)return 'buffer';
  return null;
}
export function attackCombo(fighter,now){
  const strike=fighter.strike;
  if(!Number.isInteger(strike?.step)||now>fighter.strikeReady+comboGrace)return null;
  return {weapon:strike.weapon,step:strike.step,total:comboLength,queued:Boolean(fighter.queuedStrike),
    inWindow:nextAttackStep(fighter,now)>0&&now>=strike.hitAt-bufferLead&&now>=fighter.evadeUntil};
}
function beginStrike(fighter,facing,step,now){
  const weapon=fighter.pack.weapon,spec=attackSpec(weapon,step);
  fighter.strike={at:now,hitAt:now+spec.windup,facing,weapon,step,resolved:false};
  fighter.queuedStrike=null;
  fighter.strikeReady=now+spec.recovery;
}

export function combatAction(state,id,actor,action,now){
  const no=(reason,quiet=false)=>({ok:false,reason,quiet});
  const fighter=state?.fighters[id];
  if(!fighter||!action||!actor?.connected||!Number.isFinite(now))return no('The yard is unavailable.');
  const {type,weapon,facing}=action;
  const engaged=ready(state,id);
  if(type==='ring'){
    if(!canRing(actor))return no('Step up to the sparring bell.');
    if(engaged)return no('You are already in this bout.',true);
    if(!active(state)){
      for(const rival of Object.values(state.fighters))rival.joined=false;
      beginWave(state,1);
    }
    enter(fighter);
    return {ok:true};
  }
  if(type==='equip'){
    if(engaged)return no('Step out of the yard to change weapons.');
    if(!fighter.pack.weapons.includes(weapon))return no('That weapon is still locked.');
    fighter.pack.weapon=weapon;
    return {ok:true};
  }
  if(type==='loot'){
    if(engaged||!near(actor,yard.cache)||!fighter.pack.reward)return no('There is no prize to collect here.');
    const first=!fighter.pack.weapons.includes('maul');
    if(first)fighter.pack.weapons.push('maul');
    fighter.pack.salves=Math.min(salveLimit,fighter.pack.salves+1);
    fighter.pack.reward=false;
    return {ok:true,notice:first?'Collected Ironwood maul and a Green salve.':'Collected a Green salve.'};
  }
  if(!engaged||!inside(actor)||!fighter.hp)return no('Ring the bell to spar.',true);
  if(type==='salve'){
    if(fighter.hp===healthLimit||fighter.pack.salves===0)return no('A salve is unavailable.',true);
    fighter.pack.salves--;
    fighter.hp=Math.min(healthLimit,fighter.hp+3);
    return {ok:true};
  }
  if(type==='dodge'){
    if(now<fighter.evadeReady||fighter.strike?.hitAt>now)return no('Finish your move first.',true);
    // Resolve a due hit even when the dodge arrives between simulation ticks.
    resolveStrike(state,fighter,actor,now);
    fighter.strike=null;fighter.queuedStrike=null;
    fighter.evadeAt=now;fighter.evadeUntil=now+dodgeDuration;fighter.evadeReady=now+dodgeRecovery;
    return {ok:true};
  }
  if(type==='strike'){
    if(!Number.isFinite(facing)||Math.abs(facing)>Math.PI+0.001)return no('Choose a direction.');
    const input=state.phase==='fighting'&&attackInput(fighter,now);
    if(!input)return no('The next strike is settling.',true);
    const step=nextAttackStep(fighter,now);
    if(input==='buffer'){
      fighter.queuedStrike={facing,step};
      return {ok:true,queued:true};
    }
    resolveStrike(state,fighter,actor,now);
    beginStrike(fighter,facing,step,now);
    return {ok:true};
  }
  return no('Choose an action at the sparring yard.');
}

function inArc(origin,target,facing,reach,arc){
  const range=distance(origin,target);
  return range<=reach&&(range<.10||Math.abs(angleDelta(facing,angleTo(origin,target)))<=arc);
}
export function underThreat(state,actor){
  return state.enemies.some(enemy=>enemy.hp&&enemy.mode==='tell'&&inArc(enemy,actor,enemy.facing,sentries[enemy.kind].reach,sentries[enemy.kind].arc));
}
function recordImpact(state,strike,enemy,now,kind,facing){
  // Keep enough history for clients to draw a hit between room snapshots.
  const impacts=state.impacts??=[];
  discardImpacts(impacts,now);
  if(impacts.length>=impactLimit)impacts.shift();
  impacts.push({at:now,weapon:strike.weapon,step:strike.step??0,x:enemy.x,z:enemy.z,facing,kind,target:enemy.id});
}
function discardImpacts(impacts,now){
  if(!impacts?.length||now-impacts[0].at<impactRetention)return false;
  while(impacts.length&&now-impacts[0].at>=impactRetention)impacts.shift();
  return true;
}
function resolveStrike(state,fighter,actor,now){
  const strike=fighter.strike;
  if(!strike||strike.resolved||strike.hitAt>now)return false;
  strike.resolved=true;
  const spec=attackSpec(strike.weapon,strike.step);
  const targets=state.enemies.filter(enemy=>enemy.hp>0&&inArc(actor,enemy,strike.facing,spec.reach,spec.arc))
    .sort((a,b)=>distance(actor,a)-distance(actor,b)).slice(0,spec.count);
  for(const enemy of targets){
    enemy.hp=Math.max(0,enemy.hp-spec.damage);enemy.hurtAt=now;
    recordImpact(state,strike,enemy,now,'hit',strike.facing);
    if(spec.stagger&&enemy.hp){enemy.mode='recover';enemy.until=now+spec.stagger;}
  }
  if(spec.splashRadius){
    const contact=targets[0];
    const impact={x:contact?.x??actor.x+Math.sin(strike.facing)*1.45,
      z:contact?.z??actor.z+Math.cos(strike.facing)*1.45,at:now,radius:spec.splashRadius};
    strike.impact=impact;
    for(const enemy of state.enemies){
      if(!enemy.hp||enemy===contact||distance(impact,enemy)>impact.radius)continue;
      enemy.hp=Math.max(0,enemy.hp-spec.splashDamage);enemy.hurtAt=now;
      recordImpact(state,strike,enemy,now,'splash',angleTo(impact,enemy));
    }
  }
  return true;
}
function advanceSentry(enemy,targets,now,seconds){
  const spec=sentries[enemy.kind];
  if(enemy.mode==='tell'){
    if(now<enemy.until)return false;
    enemy.mode='recover';enemy.until=now+spec.recovery;
    for(const {actor,fighter} of targets){
      if(now<fighter.evadeUntil||!inArc(enemy,actor,enemy.facing,spec.reach,spec.arc))continue;
      fighter.hp=Math.max(0,fighter.hp-spec.damage);fighter.hurtAt=now;
      if(!fighter.hp)fighter.queuedStrike=null;
    }
    return true;
  }
  if(enemy.mode==='recover'&&now<enemy.until)return false;
  let nearest=null,range=Infinity;
  for(const entry of targets){
    if(!entry.fighter.hp)continue;
    const gap=distance(enemy,entry.actor);
    if(gap<range){nearest=entry.actor;range=gap;}
  }
  if(!nearest)return false;
  enemy.facing=angleTo(enemy,nearest);
  if(range<=spec.reach*.83){enemy.mode='tell';enemy.until=now+spec.windup;return true;}
  enemy.mode='approach';
  const step=Math.min(range,spec.speed*seconds);
  const x=enemy.x+Math.sin(enemy.facing)*step,z=enemy.z+Math.cos(enemy.facing)*step;
  if(Math.hypot(x-yard.x,z-yard.z)<=yard.radius&&canWalk(x,z)){enemy.x=x;enemy.z=z;}
  return true;
}

// Both the server and solo game use this tick. A slow render frame never
// advances enemy movement by more than one short, collision-checked step.
export function advanceCombat(state,actors,now,seconds){
  let changed=discardImpacts(state.impacts,now);
  if(!active(state))return changed;
  const targets=[];
  for(const [id,fighter] of Object.entries(state.fighters)){
    if(!fighter.joined)continue;
    const actor=actors[id];
    if(!actor?.connected){
      if(fighter.queuedStrike){fighter.queuedStrike=null;changed=true;}
      continue;
    }
    if(!inside(actor)){fighter.joined=false;fighter.strike=null;fighter.queuedStrike=null;changed=true;continue;}
    if(fighter.hp>0)targets.push({actor,fighter});
  }
  if(!targets.length){state.phase='rest';state.enemies=[];return true;}
  if(state.phase==='between'){
    if(now<state.nextWave)return changed;
    beginWave(state,state.wave+1);
    return true;
  }
  for(const {actor,fighter} of targets)changed=resolveStrike(state,fighter,actor,now)||changed;
  if(state.enemies.every(enemy=>!enemy.hp)){
    for(const fighter of Object.values(state.fighters))fighter.queuedStrike=null;
    if(state.wave<waveCount){state.phase='between';state.nextWave=now+970;}
    else{
      state.phase='won';
      for(const fighter of Object.values(state.fighters))if(fighter.joined)fighter.pack.reward=true;
    }
    return true;
  }
  for(const enemy of state.enemies)if(enemy.hp>0)changed=advanceSentry(enemy,targets,now,Math.max(0,Math.min(.13,seconds)))||changed;
  for(const {fighter} of targets){
    const queued=fighter.queuedStrike;
    if(!queued||now<fighter.strikeReady)continue;
    beginStrike(fighter,queued.facing,queued.step,now);
    changed=true;
  }
  return changed;
}
