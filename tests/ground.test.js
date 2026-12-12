import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Atelier,rng} from '../game/art/atelier.js';
import {dressRiverbank,riverbankSeed} from '../game/art/river-bank.js';
import {ruralBridge,sluice,interior} from '../game/art/props.js';
import {pace} from '../game/gait.js';
import {bridges,ferryLanding,shopFloor,groundAt,onBoards} from '../shared/ground.js';

test('boots meet the top of every rendered plank and shop tile, including the corners',()=>{
  let boards=0;
  class BoardCheck extends Atelier {
    box(x,y,z,w,h,d){
      const top=y+h/2;
      if(top<.04||top>.15||w<.4||d<.2||this.frame.elements[13]!==0)return;
      boards++;
      for(const u of [-.5,0,.5])for(const v of [-.5,0,.5]){
        const p=new Vector3(x+u*w,top,z+v*d).applyMatrix4(this.frame);
        assert.ok(Math.abs(groundAt(p.x,p.z)-p.y)<1e-8,'Bad foot contact on board '+boards);
      }
    }
  }
  const probe=new BoardCheck();
  for(const {x,z,r,span} of bridges)ruralBridge(probe,x,z,r,span);
  sluice(probe);
  interior(probe);
  assert.equal(boards,17+18+11+12*7);
});

test('walking and running across a threshold in both directions stay smooth',()=>{
  for(const [surface,u,start,end,height] of [
    ...bridges.map(b=>[b,0,-b.span/2-.6,b.span/2+.6,.09]),
    [ferryLanding,0,-.36,1,.145],
    [shopFloor,.52,1,2.35,.05]
  ]){
    const {x,z,r}=surface,c=Math.cos(r),s=Math.sin(r);
    const sample=v=>groundAt(x+c*u+s*v,z-s*u+c*v);
    for(const speed of [pace.walk,pace.run]){
      const steps=Math.ceil((end-start)*60/speed);
      const path=Array.from({length:steps+1},(_,i)=>start+i*(end-start)/steps);
      const heights=path.map(sample);
      const reverse=path.slice().reverse().map(sample);
      assert.deepEqual(heights,reverse.reverse());
      let changes=0;
      for(let i=1;i<=steps;i++){
        const y=heights[i];
        assert.ok(y>=0&&y<=height);
        const change=Math.abs(y-heights[i-1]);
        assert.ok(change<.035,'Abrupt transition at '+path[i]);
        changes+=change;
      }
      const expected=sample(start)===0?2*height:height;
      assert.ok(Math.abs(changes-expected)<1e-7,'Unexpected bumps across the boards');
    }
  }
  assert.equal(groundAt(0,9),0);
  assert.equal(groundAt(-5.45,-1.8),0);
});

test('shore reeds stay outside ferry planks without clearing the bank',()=>{
  let neighbours=0;
  dressRiverbank({
    spindle(){},
    face(points){
      for(const [x,,z] of points){
        assert.ok(!onBoards(x,z),'Blade penetrates a deck');
        if(Math.abs(x-ferryLanding.x)<3&&Math.abs(z-ferryLanding.z)<1.5)neighbours++;
      }
    }
  },rng(riverbankSeed));
  assert.ok(neighbours>0);
});
