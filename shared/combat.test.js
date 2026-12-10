import assert from 'node:assert/strict';
import test from 'node:test';
import {canWalk} from './terrain.js';
import {advanceCombat,addFighter,combatAction,combatOpportunity,healthLimit,newCombat,normalizePack,playerInBout,sentries,underThreat,weapons,yard} from './combat.js';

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
  assert.equal(action('strike',{facing:0},1350).ok,false,'the recovery is authoritative');
  assert.equal(action('strike',{facing:0},1550).ok,true);
  assert.equal(action('equip',{weapon:'staff'},1560).ok,false);
  advanceCombat(state,actors,1610,0);
  assert.equal(enemy.hp,3,'damage waits for the animation wind-up');
  advanceCombat(state,actors,1700,0);
  assert.equal(enemy.hp,1);
  assert.equal(fighter.pack.weapon,'blade');
});

test('a telegraph locks direction, dodge protects during its window, and a salve heals once',()=>{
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
  advanceCombat(state,actors,enemy.until,0);
  assert.equal(enemy.mode,'tell');
  advanceCombat(state,actors,enemy.until,0);
  assert.equal(fighter.hp,healthLimit-sentries.sprout.damage);
  assert.equal(action('salve',{},enemy.until).ok,true);
  assert.equal(fighter.hp,healthLimit);
  assert.equal(fighter.pack.salves,0);
  assert.equal(action('salve',{},enemy.until).ok,false);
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
        advanceCombat(state,actors,now+weapons.blade.windup,0);
        now+=weapons.blade.recovery+22;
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
