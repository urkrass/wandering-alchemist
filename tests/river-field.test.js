import test from 'node:test';
import assert from 'node:assert/strict';
import {canWalk,nearBridge} from '../shared/terrain.js';
import {riverHalfWidth,riverLevel} from '../game/art/river.js';
import {makeRiverGeometry,riverField,riverStones} from '../game/art/river-field.js';

test('ferry pool slows toward the bed edge and the rocky bend carries faster current',()=>{
  const pool=riverField(29.5,0), bank=riverField(29.5,1.58), bend=riverField(34.6,0);
  assert.ok(pool.depth>bank.depth);
  assert.ok(pool.shallow<bank.shallow);
  assert.ok(bank.speed<pool.speed);
  assert.ok(pool.speed<bend.speed&&pool.turbulence<bend.turbulence);
  const upstream=riverField(34.1,0),downstream=riverField(33.9,0);
  const towardsDownstream=(downstream.x-upstream.x)*upstream.directionX+(downstream.z-upstream.z)*upstream.directionZ;
  assert.ok(towardsDownstream>0);
});

test('both river meshes carry finite flow fields, and shoals stay out of crossings',()=>{
  const full=makeRiverGeometry(),compact=makeRiverGeometry({compact:true});
  for(const mesh of [full,compact]){
    for(const attribute of Object.values(mesh.attributes)){
      assert.equal(attribute.count,mesh.attributes.position.count);
      assert.ok(attribute.array.every(Number.isFinite));
    }
    assert.ok(Math.abs(mesh.attributes.uv.getY(0)+riverHalfWidth)<.00001);
    assert.ok(mesh.index.array.every(index=>index<mesh.attributes.position.count));
    mesh.dispose();
  }
  assert.ok(compact.index.count<full.index.count);
  assert.ok(riverStones.length>0);
  for(const stone of riverStones){
    assert.ok(stone.y+stone.ry>riverLevel);
    assert.equal(canWalk(stone.x,stone.z),false);
    assert.equal(nearBridge(stone.x,stone.z),false);
  }
});
