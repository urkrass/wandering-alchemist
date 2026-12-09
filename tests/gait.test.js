import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceGait,gaits,gaitClipPhase,pace,plantedFoot} from '../game/gait.js';

test('gait covers the same distance and counts the same footfalls across unequal frames',()=>{
  for(const mode of ['walk','run']){
    const distances=[.18,.015,.25,.013,.37,.055];
    let gait, contacts=0;
    for(const distance of distances){
      gait=advanceGait(gait,mode,distance);
      contacts+=gait.contacts;
    }
    const whole=advanceGait(null,mode,distances.reduce((sum,distance)=>sum+distance,0));
    assert.ok(Math.abs(gait.phase-whole.phase)<1e-8);
    assert.equal(contacts,whole.contacts);
  }
});
test('blocked movement preserves phase and switching to a run keeps the next footfall',()=>{
  const walking=advanceGait(null,'walk',gaits.walk.stride*.42);
  assert.deepEqual(advanceGait(walking,'walk',0),{phase:walking.phase,contacts:0});
  assert.deepEqual(advanceGait(walking,'idle',0),{phase:walking.phase,contacts:0});
  const running=advanceGait(walking,'run',gaits.run.stride*.1);
  assert.ok(Math.abs(running.phase-.52)<1e-8);
  assert.equal(running.contacts,1);
  assert.ok(pace.run>pace.walk&&gaits.run.stride>gaits.walk.stride);
  assert.notEqual(gaitClipPhase('run',0),gaitClipPhase('walk',0));
});
test('a supporting boot moves back by the exact distance travelled',()=>{
  for(const mode of ['walk','run']){
    const from=.06,end=.15;
    const lateral=plantedFoot(mode,from).z-plantedFoot(mode,end).z;
    assert.ok(Math.abs(lateral-(end-from)*gaits[mode].stride)<1e-8);
    assert.equal(plantedFoot(mode,.55),null);
  }
});
