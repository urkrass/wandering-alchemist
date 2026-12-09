import test from 'node:test';
import assert from 'node:assert/strict';
import {initialChapter,ingredientIds,sites,spawn} from '../shared/chapter.js';
import {clearSegment} from '../game/navigation.js';
import {questStops,routeGuide,specimenForSite} from '../game/quest-directions.js';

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
