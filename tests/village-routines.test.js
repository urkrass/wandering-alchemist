import test from 'node:test';
import assert from 'node:assert/strict';
import {villageAt,villagers,round} from '../game/village-routines.js';
import {canWalk} from '../shared/terrain.js';
import {clearSegment} from '../game/navigation.js';

const jobs=villagers.map(v=>v.job);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
test('residents walk complete circuits including the loop boundary without crossing walls or each other',()=>{
  const hz=30;
  let prev=villageAt(0);
  const working=new Set();
  for(let i=1;i<=hz*round;i++){
    const now=villageAt(i/hz);
    for(const job of jobs){
      const p=now[job],q=prev[job];
      if(p.action==='work')working.add(job);
      assert.ok(canWalk(p.x,p.z)&&clearSegment(q.x,q.z,p.x,p.z),job+' blocked at '+i/hz);
      assert.ok(distance(p,q)*hz<2.25,job+' jumped at '+i/hz);
      for(const other of jobs)if(job<other)assert.ok(distance(p,now[other])>.78,job+' crossed '+other+' at '+i/hz);
    }
    prev=now;
  }
  assert.equal(working.size,jobs.length);
});
test('conversations alternate between nearby, stationary residents facing one another',()=>{
  const exchanges=[],heard=new Set();
  for(let i=0;i<round*30;i++){
    const people=villageAt(i/10);
    const voices=jobs.filter(id=>people[id].line);
    assert.ok(voices.length<=1);
    if(!voices.length)continue;
    const name=voices[0],a=people[name],b=Object.values(people).find(p=>p.action==='listen');
    assert.ok(b&&a.action==='talk');
    assert.ok(distance(a,b)<1.9);
    for(const [p,q] of [[a,b],[b,a]]){
      const facing=(q.x-p.x)*Math.sin(p.heading)+(q.z-p.z)*Math.cos(p.heading);
      assert.ok(Math.abs(facing-distance(p,q))<1e-5);
    }
    if(!heard.has(a.line)){exchanges.push(name);heard.add(a.line);}
  }
  assert.equal(heard.size,27);
  assert.equal(new Set(exchanges).size,6);
  for(let i=0;i<exchanges.length;i+=3){
    assert.notEqual(exchanges[i],exchanges[i+1]);
    assert.equal(exchanges[i],exchanges[i+2]);
  }
});
