import assert from 'node:assert/strict';
import { sites } from '../../shared/chapter.js';
import { canWalk } from '../../shared/terrain.js';
import { localServer, wait, until } from './harness.js';

const anchors = Object.fromEntries(sites.map(s=>[s.id,s]));
function pathTo(x,z,goal) {
  const steps=[[.5,0],[-.5,0],[0,.5],[0,-.5]];
  const start={x,z,parent:null}, queue=[start], seen=new Set([x+','+z]);
  for(let i=0;i<queue.length;i++){
    const here=queue[i];
    if(Math.hypot(here.x-goal.x,here.z-goal.z) < 0.95) {
      const path=[];
      for (let n=here; n.parent; n=n.parent) path.push(n);
      return path.reverse();
    }
    for(const [dx,dz] of steps) {
      const nx=here.x+dx, nz=here.z+dz,k=nx+','+nz;
      if(seen.has(k)||!canWalk(nx,nz)||!canWalk(here.x+dx/2,here.z+dz/2)) continue;
      seen.add(k); queue.push({x:nx,z:nz,parent:here});
    }
  }
  throw new Error('No walking route to '+goal.id);
}
async function walk(probe,site) {
  const actor=probe.snapshot.players[probe.room.sessionId];
  const path=pathTo(actor.x,actor.z,anchors[site]);
  let last=actor;
  for(const node of path) {
    const facing=Math.atan2(node.x-last.x,node.z-last.z);
    await wait(108);
    probe.room.send('move',{x:node.x,z:node.z,facing,animation:'run'});
    last=node;
  }
  probe.room.send('move',{x:last.x,z:last.z,facing:0,animation:'idle'});
  await until(()=>probe.snapshot.players[probe.room.sessionId].x===last.x && probe.snapshot.players[probe.room.sessionId].z===last.z);
}
async function act(probe,type,target,value) {
  const revision=probe.events.length, notices=probe.notices.length;
  probe.room.send('act',{type:'chapter',action:{type,target,...(value?{value}:{})}});
  await until(()=>probe.events.length>revision || probe.notices.length>notices);
  if(probe.notices.length>notices) throw new Error(type+' '+target+': '+probe.notices.at(-1).message);
  await until(()=>probe.snapshot.revision >= probe.events.at(-1).revision);
  await wait(110);
}
const api=await localServer(), crew=[];
try {
  const key=await api.open();
  const a=await api.enter('wandering-alchemist',null,'rpg',key);
  const b=await api.enter('wandering-alchemist',a.code);
  crew.push(a,b);
  await until(()=>a.snapshot?.players[b.room.sessionId] && b.snapshot);
  await Promise.all([walk(a,'perfumer'),walk(b,'market')]);
  await act(a,'accept','perfumer');
  await act(b,'imprint','market','limonene');
  await act(b,'collect','market','orange');
  await Promise.all([walk(a,'wheel'),walk(b,'garden')]);
  await act(b,'imprint','garden','linalool');
  await act(b,'collect','garden','lavender');
  await walk(b,'sluice');
  await act(a,'engage','wheel');
  await act(b,'unlatch','sluice');
  await act(b,'imprint','sluice','vanillin');
  await act(b,'collect','sluice','vanilla');
  await Promise.all([walk(b,'cedar'),walk(a,'bellows')]);
  for(const line of ['rain','paper','spark']) await act(b,'rubbing','cedar',line);
  await walk(b,'still');
  for(const leaf of ['fresh','noon','dusk']) await act(b,'observe','still',leaf);
  for(const drop of ['vanilla','lavender','lavender','orange','orange','orange']) await act(b,'dose','still',drop);
  await act(a,'engage','bellows');
  await act(b,'stopper','still');
  await walk(b,'fountain');
  await act(b,'offer','fountain');
  await until(()=>a.snapshot.quest.complete && b.snapshot.quest.complete);
  assert.deepEqual(a.snapshot.quest,b.snapshot.quest);
  assert.equal(a.corrections.length+b.corrections.length,0);
  console.log('Two independent Colyseus clients completed First Ferry, including both coordinated mechanisms, with identical final chapters and zero movement corrections.');
} finally {await Promise.all(crew.map(p=>p.room.leave()));await api.stop();}
