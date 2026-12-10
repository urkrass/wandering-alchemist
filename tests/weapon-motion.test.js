import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {weapons} from '../shared/combat.js';
import {weaponMotion} from '../game/weapon-motion.js';
import {sparringPose} from '../game/sparring-pose.js';

function rig(){
  const root=new T.Group(),chest=new T.Bone();chest.name='chest';chest.position.y=1.15;root.add(chest);
  for(const side of ['r','l']){
    const upper=new T.Bone(),lower=new T.Bone(),hand=new T.Bone();
    upper.name='upperarm'+side;lower.name='lowerarm'+side;hand.name='handslot'+side;
    upper.position.x=side==='r'?-.23:.23;lower.position.y=-.25;hand.position.y=-.34;
    chest.add(upper);upper.add(lower);lower.add(hand);
  }
  return root;
}
const motion=(id,t,step=0)=>weaponMotion(id,t,weapons[id].windup,weapons[id].recovery,undefined,step);

test('each weapon hits at its gameplay impact and returns to its own guard',()=>{
  const hits=Object.keys(weapons).map(id=>motion(id,weapons[id].windup));
  assert.deepEqual(hits.map(pose=>pose[3]),[0,0,0]);
  assert.ok(hits[0][4]>0&&hits[1][4]<0&&hits[2][4]<hits[1][4]);
  for(const [id,{windup,recovery}] of Object.entries(weapons)){
    assert.deepEqual(motion(id,0),motion(id,recovery));
    const before=motion(id,windup-.01),after=motion(id,windup+.01);
    assert.ok(before.every((value,i)=>Math.abs(value-after[i])<.03));
  }
  const impact=weapons.staff.windup;
  const swingIn=motion('staff',impact)[3]-motion('staff',impact-.1)[3];
  const swingOut=motion('staff',impact+.1)[3]-motion('staff',impact)[3];
  assert.ok(swingIn>.05&&Math.abs(swingIn-swingOut)<.01);
  assert.ok(motion('maul',weapons.maul.windup*.76)[1]>1.55);
  assert.ok(motion('staff',weapons.staff.windup*.62)[3]<-90);
});

test('follow-ups reverse or extend a strike and share a seamless guard',()=>{
  for(const [id,{windup,recovery}] of Object.entries(weapons)){
    const hits=[0,1,2].map(step=>motion(id,windup,step));
    assert.equal(new Set(hits.map(pose=>pose.join())).size,3);
    for(const step of [1,2]){
      assert.deepEqual(motion(id,0,step),motion(id,recovery,step-1));
      assert.deepEqual(motion(id,recovery,step),motion(id,0));
      assert.equal(hits[step][3],0);
    }
  }
  assert.ok(motion('staff',weapons.staff.windup*.54,1)[3]>80);
  assert.ok(motion('staff',weapons.staff.windup,2)[2]>.55);
  assert.ok(motion('blade',weapons.blade.windup*.57,1)[4]<-40);
  assert.ok(motion('blade',weapons.blade.windup,1)[4]>15);
  assert.ok(motion('maul',weapons.maul.windup,2)[4]<-55);
});

test('two-handed weapons stay on both palms and release the base rig cleanly',()=>{
  const root=rig(),pose=sparringPose(root,root),bones=[];
  root.traverse(node=>{if(node.isBone)bones.push(node);});
  const base=bones.map(bone=>bone.quaternion.clone());
  for(const [weapon,{windup,recovery}] of Object.entries(weapons)){
    for(const step of [0,1,2]){
      for(const elapsed of [0,windup*.62,windup,windup+(recovery-windup)*.25,recovery]){
        pose.paint({weapon,step,elapsed,windup,recovery});
        const right=root.getObjectByName('handslotr'),left=root.getObjectByName('handslotl');
        const axis=new T.Vector3(0,1,0).applyQuaternion(right.children[0].getWorldQuaternion(new T.Quaternion()));
        const between=right.getWorldPosition(new T.Vector3()).sub(left.getWorldPosition(new T.Vector3())).normalize();
        if(weapon!=='blade')assert.ok(axis.dot(between)>.999);
        assert.equal(root.userData.weaponPose.step,step);
        assert.ok(bones.some((bone,index)=>bone.quaternion.angleTo(base[index])>.1));
        pose.restore();
        assert.ok(bones.every((bone,index)=>bone.quaternion.equals(base[index])));
      }
    }
  }
  pose.paint(null);
  assert.equal(root.getObjectByName('handslotr').children[0].visible,false);
});
