import assert from 'node:assert/strict';
import test from 'node:test';
import {ROADS,radii,curb,streetClearance} from '../game/art/street-plan.js';
import {HOUSES,TREES,canWalk} from '../shared/terrain.js';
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
