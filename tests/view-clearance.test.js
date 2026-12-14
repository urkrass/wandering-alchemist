import test from 'node:test';
import assert from 'node:assert/strict';
import {HOUSES,canWalk} from '../shared/terrain.js';
import {inPerfumery} from '../game/art/view-clearance.js';

const shop=HOUSES.find(h=>h.id==='perfumery');
function local(x,z){
  const c=Math.cos(shop.r),s=Math.sin(shop.r);
  return [shop.x+c*x+s*z,shop.z-s*x+c*z];
}
test('the east wall and other exterior approaches never reveal the room',()=>{
  for(const x of [-5.41,-5.45]){
    assert.ok(canWalk(x,-1.8));
    assert.equal(inPerfumery(x,-1.8),false);
  }
  for(let x=-4;x<=4;x+=.05)for(let z=-2.5;z<=2.5;z+=.05){
    if(Math.abs(x)<shop.w/2&&Math.abs(z)<shop.d/2)continue;
    assert.equal(inPerfumery(...local(x,z)),false);
  }
});
test('doorway tolerates a reversal, resets outside, and opens for indoor saves',()=>{
  let inside=false;
  for(const [z,expected] of [[2.24,false],[2.02,false],[1.90,true],[2.05,true],[1.97,true],[2.15,false]]){
    const p=local(.52,z);
    assert.ok(canWalk(...p));
    inside=inPerfumery(...p,inside);
    assert.equal(inside,expected);
  }
  assert.equal(inPerfumery(...local(-1,1.5)),true);
  assert.equal(inPerfumery(...local(2,1.97),true),false);
});
