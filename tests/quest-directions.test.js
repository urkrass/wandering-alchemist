import test from 'node:test';
import assert from 'node:assert/strict';
import {initialChapter,ingredientIds,sites,spawn} from '../shared/chapter.js';
import {clearSegment} from '../game/navigation.js';
import {bearingFilter,questStops,routeGuide,specimenForSite} from '../game/quest-directions.js';

const now=100;
const stopIds=(chapter,...args)=>questStops(chapter,...args).map(s=>s.id);
const find=id=>sites.find(s=>s.id===id);
const active=(id,wedged=false)=>({id,until:now+15_000,wedged});
const gather={...initialChapter(),started:true};
const vanilla={...gather,items:['orange','lavender']};
const blending={...gather,items:ingredientIds,cedar:true,observed:['fresh','noon','dusk']};
const fullBottle={...blending,blend:['vanilla','lavender','lavender','orange','orange','orange']};

test('only unfinished samples remain traceable, including the chest prerequisite',()=>{
  assert.deepEqual(stopIds(initialChapter(),'me',[],now),['perfumer']);
  assert.deepEqual(stopIds(gather,'me',[],now),['market','garden','wheel']);
  assert.deepEqual(stopIds({...gather,items:['lavender']},'me',[],now),['market','wheel']);
  assert.equal(specimenForSite.sluice,specimenForSite.wheel);
  assert.deepEqual(stopIds({...vanilla,tide:'open'},'me',[],now),['sluice']);
});

test('shared mechanism directs each player to the object they can operate',()=>{
  for(const [chapter,key,lever,receiver] of [[vanilla,'wheel','wheel','sluice'],[fullBottle,'air','bellows','still']]){
    const state={...chapter,[key]:active('helper')};
    const helper={...find(lever),id:'helper'};
    assert.deepEqual(stopIds(state,'helper',[helper],now),[lever]);
    assert.deepEqual(stopIds(state,'guest',[helper],now),[receiver]);
    assert.match(questStops(state,'guest',[{...helper,x:0,z:10}],now)[0].label,/Wait/);
    assert.deepEqual(stopIds(state,'guest',[helper],state[key].until),[lever]);
    assert.deepEqual(stopIds({...state,[key]:active('solo',true)},'solo',[],now),[receiver]);
  }
});

test('cedar, observation rail, blend, stopper and fountain follow chapter progress',()=>{
  assert.deepEqual(stopIds({...gather,items:ingredientIds},'me',[],now),['cedar']);
  assert.deepEqual(stopIds({...blending,observed:[]},'me',[],now),['still']);
  assert.deepEqual(stopIds(blending,'me',[],now),['still']);
  assert.deepEqual(stopIds(fullBottle,'me',[],now),['bellows']);
  assert.deepEqual(stopIds({...fullBottle,bottled:true},'me',[],now),['fountain']);
  assert.deepEqual(stopIds({...fullBottle,bottled:true,complete:true},'me',[],now),[]);
});

test('route follows unobstructed bends and suppresses the pointer at the selected interaction',()=>{
  const guide=routeGuide(),target=find('wheel');
  assert.equal(clearSegment(spawn.x,spawn.z,target.x,target.z),false);
  const start=guide(spawn,target);
  assert.ok(start.points.length>1);
  let previous=spawn;
  for(const point of start.points){
    assert.equal(clearSegment(previous.x,previous.z,point.x,point.z),true);
    previous=point;
  }
  assert.ok(start.length>Math.hypot(spawn.x-target.x,spawn.z-target.z));
  let route=guide(start.points[0],target);
  assert.ok(route.length<start.length);
  route=guide(target,target);
  assert.equal(route.near,true);
  assert.deepEqual(guide(target,null).points,[]);
  assert.equal(guide(target,find('garden')).near,false);
});

test('turn preview stays on traversable ground through every corner of the ferry route',()=>{
  const guide=routeGuide(),target=find('wheel'),route=guide(spawn,target).points;
  let start=spawn;
  for(const end of route){
    const steps=Math.ceil(Math.hypot(end.x-start.x,end.z-start.z)/.08);
    for(let k=0;k<steps;k++){
      const p={x:start.x+(end.x-start.x)*k/steps,z:start.z+(end.z-start.z)*k/steps};
      const {aim,near}=guide(p,target);
      if(!near){
        assert.ok(aim);
        assert.ok(clearSegment(p.x,p.z,aim.x,aim.z),'a bend must never aim through an obstruction');
        assert.ok(Math.hypot(p.x-aim.x,p.z-aim.z)>.01);
      }
    }
    start=end;
  }
});
test('bearing takes the short turn across ±π and limits speed at different frame rates',()=>{
  for(const hz of [30,60,120]){
    const step=bearingFilter();
    let angle=step(Math.PI-.05,1/hz,false);
    const across=step(-Math.PI+.05,1/hz,false);
    assert.ok(across>angle);
    angle=across;
    for(let i=0;i<hz*2;i++){
      const next=step(.23,1/hz,false);
      assert.ok(Math.abs(next-angle)<=5.2/hz+1e-8);angle=next;
    }
    assert.ok(Math.abs(angle-.23)<.001);
  }
});
test('a delayed frame cannot spend the missed time in one visible turn',()=>{
  const step=bearingFilter();
  let previous=step(0,1/60,false);
  for(const seconds of [.017,.075,.13,.3,.016]){
    const angle=step(Math.PI,seconds,false);
    assert.ok(angle>previous);
    assert.ok(angle-previous<=8*Math.PI/180+1e-8);
    previous=angle;
  }
});
test('reduced bearings stay in one sector while direction fluctuates near its edge',()=>{
  const aim=bearingFilter();
  aim(0,1/60,true);
  for(const degrees of [19,23,21,26])assert.equal(aim(degrees*Math.PI/180,1/60,true),0);
  assert.equal(aim(32*Math.PI/180,1/60,true),Math.PI/4);
  assert.equal(aim(20*Math.PI/180,1/60,true),Math.PI/4);
});
