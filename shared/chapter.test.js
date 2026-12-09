import test from 'node:test';
import assert from 'node:assert/strict';
import {applyChapterAction,initialChapter,sites,npcAt,nearestSite,ingredientIds,objective} from './chapter.js';
import {canWalk} from './terrain.js';

const place=id=>sites.find(s=>s.id===id);
const player=(id,target)=>({id,x:place(target).x,z:place(target).z});
function table(crew) {
  let state=initialChapter(), now=1700000000000;
  const party=crew.map(id=>player(id,'perfumer'));
  return {
    get state(){return state;},
    party,
    stand(i,target){Object.assign(party[i],player(party[i].id,target));},
    later(ms){now+=ms;},
    act(i,type,target,value){
      const result=applyChapterAction(state,{type,target,value},{...party[i],players:party,now,hostId:party[0].id});
      if(result.ok)state=result.chapter;
      return result;
    },
    do(i,type,target,value){
      this.stand(i,target);
      const result=this.act(i,type,target,value);
      assert.ok(result.ok,`${i} ${type} ${target} ${value||''}: ${result.reason}`);
    }
  };
}
for(const count of [1,2,4]) test('First Ferry full authoritative route with '+count+' traveller(s)',()=>{
  const t=table(Array.from({length:count},(_,i)=>'guest'+i)), second=count>1?1:0;
  t.do(0,'accept','perfumer');
  t.do(0,'imprint','market','limonene');
  t.do(0,'collect','market','orange');
  t.do(second,'imprint','garden','linalool');
  t.do(second,'collect','garden','lavender');
  t.do(0,'engage','wheel');
  t.do(second,'unlatch','sluice');
  t.do(second,'imprint','sluice','vanillin');
  t.do(second,'collect','sluice','vanilla');
  for(const mark of ['spark','paper','rain']) t.do(second,'rubbing','cedar',mark);
  for(const period of ['noon','fresh','dusk'])t.do(second,'observe','still',period);
  for(const id of ['vanilla','lavender','lavender','orange','orange','orange'])t.do(second,'dose','still',id);
  t.do(0,'engage','bellows');t.do(second,'stopper','still');t.do(second,'offer','fountain');
  assert.equal(t.state.complete,true);
  assert.equal(t.state.items.length,ingredientIds.length);
  assert.match(objective(t.state),/crossed/);
  t.do(0,'reset','fountain');
  assert.deepEqual(t.state,initialChapter());
});
test('Incorrect stamp, repeated collection, absent partner, stale hold and unauthorised reset preserve state',()=>{
  const t=table(['a','b']);
  t.do(0,'accept','perfumer');
  assert.equal(t.act(0,'imprint','market','limonene').ok,false);
  t.stand(0,'market');assert.equal(t.act(0,'imprint','market','vanillin').ok,false);
  assert.equal(t.act(0,'collect','market','orange').ok,false);
  t.do(1,'imprint','market','limonene');t.do(0,'collect','market','orange');
  const snapshot=t.state;t.stand(1,'market');assert.equal(t.act(1,'collect','market','orange').ok,false);
  assert.equal(t.state,snapshot);
  t.do(0,'engage','wheel');t.stand(0,'market');t.stand(1,'sluice');assert.equal(t.act(1,'unlatch','sluice').ok,false);
  t.do(0,'engage','wheel');t.later(16001);assert.equal(t.act(1,'unlatch','sluice').ok,false);
  assert.equal(t.act(1,'reset','fountain').ok,false);
  assert.equal(t.state.tide,'closed');
});
test('All interaction sites and NPC routines are reachable, and NPC positions depend only on shared time',()=>{
  const origin={x:0,z:9}, key=(x,z)=>x+','+z, reachable=new Set([key(origin.x,origin.z)]),queue=[origin];
  for(let k=0;k<queue.length;k++){
    const p=queue[k];
    for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){
      const x=p.x+dx,z=p.z+dz,h=key(x,z);
      if(!reachable.has(h)&&canWalk(x,z)){reachable.add(h);queue.push({x,z});}
    }
  }
  for(const site of sites) {
    assert.ok(reachable.has(key(site.x,site.z)),site.id+' disconnected');
    assert.equal(nearestSite(site).id,site.id);
  }
  for(const npc of ['gardener','perfumer','ferryman'])for(let t=0;t<40;t++){
    const a=npcAt(npc,t);
    assert.ok(canWalk(a.x,a.z),npc+' route blocked');
    assert.deepEqual(a,npcAt(npc,t+36));
  }
});
test('Unrecognised actions and invalid movement context are rejected without changing the chapter',()=>{
  const state=initialChapter(), ctx={...player('a','perfumer'),now:100,players:[],hostId:'a'};
  for(const action of [null,{}, {type:'collect',target:'toString'}, {type:'dose',target:'still',value:{}},{type:'accept',target:'imaginary'}]) {
    const ref=applyChapterAction(state,action,ctx);assert.equal(ref.ok,false);assert.equal(ref.chapter,state);
  }
  assert.equal(applyChapterAction(state,{type:'accept',target:'perfumer'},{...ctx,x:NaN}).ok,false);
});
