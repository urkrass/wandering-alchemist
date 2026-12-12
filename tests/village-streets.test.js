import assert from 'node:assert/strict';
import test from 'node:test';
import {ROADS,radii,curb,streetClearance} from '../game/art/street-plan.js';
import {HOUSES,TREES,canWalk,gardenWalls,laundryPost} from '../shared/terrain.js';
import {bridges} from '../shared/ground.js';
import {clearSegment,pathTo} from '../game/navigation.js';
import {spawn} from '../shared/chapter.js';
import {villageFurnishings} from '../shared/alchemy-sites.js';

// Distance to a rotated building footprint. Three.js uses a +Y rotation for
// the house, so the inverse transform takes a street point into local metres.
function setback(x,z,{x:cx,z:cz,r=0,w,d}){
  const c=Math.cos(r),s=Math.sin(r),dx=x-cx,dz=z-cz;
  const u=Math.abs(dx*c-dz*s)-w/2,v=Math.abs(dx*s+dz*c)-d/2;
  return Math.hypot(Math.max(0,u),Math.max(0,v));
}

test('full paved lanes, round ends and verges clear every house and counter',()=>{
  const plots=[
    ...HOUSES.map(h=>({...h,margin:.4})),
    ...villageFurnishings.map(f=>({id:f.id,x:f.x,z:f.propZ,w:f.width,d:f.depth,margin:0}))
  ];
  for(const plot of plots){
    assert.ok(setback(1.1,-1.57,plot)>=3.42+plot.margin,plot.id+' meets the fountain square');
  }
  for(const [i,line] of ROADS.entries()){
    const radius=radii[i]+curb;
    assert.ok(radius>0);
    for(let j=1;j<line.length;j++){
      const [ax,az]=line[j-1],dx=line[j][0]-ax,dz=line[j][1]-az;
      // Each point between checks lies at most half a step from a check.
      // Add this to the radius to bound the *entire* painted stroke.
      const length=Math.hypot(dx,dz),n=Math.ceil(length/.02);
      for(let k=0;k<=n;k++){
        const x=ax+dx*k/n,z=az+dz*k/n;
        for(const plot of plots){
          if(setback(x,z,plot)<radius+plot.margin+length/(2*n)){
            assert.fail('Street '+i+' crowds '+plot.id+' at '+x+', '+z);
          }
        }
        if(Math.abs(x)<=18&&Math.abs(z)<=18){
          assert.ok(canWalk(x,z),'Blocked centre of street '+i+' at '+x+', '+z);
        }
      }
    }
  }
});

test('tree trunks stand outside painted street edges',()=>{
  for(const [x,z,scale] of TREES)assert.ok(streetClearance(x,z)>.29*scale,'Tree at '+x+', '+z);
});

test('stonework and the laundry post leave the lanes clear, with open gaps and soft flower beds',()=>{
  for(const [ax,az,bx,bz] of gardenWalls){
    const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.05);
    for(let j=0;j<=n;j++){
      const x=ax+(bx-ax)*j/n,z=az+(bz-az)*j/n;
      assert.equal(canWalk(x,z),false);
      assert.ok(streetClearance(x,z)>.30,'Wall extends onto the road');
    }
  }
  assert.equal(canWalk(laundryPost.x,laundryPost.z),false);
  assert.ok(streetClearance(laundryPost.x,laundryPost.z)>.25);
  assert.ok(canWalk(-8.5,8));
  assert.ok(canWalk(2.03,11.72));
});

test('manual and automatic movement respect the garden wall beside the village entrance',()=>{
  assert.equal(canWalk(2.8,10.4),false);
  assert.equal(clearSegment(spawn.x,spawn.z,4,11),false);
  const route=pathTo(spawn.x,spawn.z,4,11);
  assert.ok(route.length>1);
  assert.deepEqual(route.at(-1),{x:4,z:11});
  let p=spawn;
  for(const q of route){
    assert.ok(clearSegment(p.x,p.z,q.x,q.z));
    p=q;
  }
});

test('automatic walking can enter and leave the tight gaps behind the perfumery and arcade',()=>{
  for(const p of [{x:-11.55,z:-3.85},{x:-10.61,z:-4.08},{x:-10.1,z:8.68}]){
    assert.ok(canWalk(p.x,p.z));
    for(const [start,end] of [[p,spawn],[spawn,p]]){
      const route=pathTo(start.x,start.z,end.x,end.z);
      assert.deepEqual(route.at(-1),{x:end.x,z:end.z});
      let a=start;
      for(const b of route){
        assert.ok(clearSegment(a.x,a.z,b.x,b.z,.01));
        a=b;
      }
    }
  }
});

test('both bridges can be crossed lengthwise, but the rails stop a sideways step',()=>{
  for(const {x,z,r,span} of bridges){
    const dx=Math.sin(r)*span/2,dz=Math.cos(r)*span/2;
    assert.ok(clearSegment(x-dx,z-dz,x+dx,z+dz));
    for(const side of [-.94,.94]){
      assert.equal(clearSegment(x,z,x+Math.cos(r)*side,z-Math.sin(r)*side),false);
    }
  }
});
