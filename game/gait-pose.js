import * as T from 'three';
import {plantedFoot,wrapPhase} from './gait.js';

// Match the planted boot to the distance covered by the actor. The source
// clips still supply the swing, heel roll, torso, and hands.
export function footPlacement(model,root){
  const legs=['l','r'].map(side=>['upperleg','lowerleg','foot','toes'].map(part=>model.getObjectByName(part+side)));
  if(legs.some(leg=>leg.some(bone=>!bone)))return ()=>{};
  const hip=new T.Vector3(),knee=new T.Vector3(),ankle=new T.Vector3(),toe=new T.Vector3();
  const forward=new T.Vector3(),direction=new T.Vector3(),bend=new T.Vector3();
  const target=new T.Vector3(),joint=new T.Vector3(),before=new T.Vector3(),after=new T.Vector3();
  const delta=new T.Quaternion(),orientation=new T.Quaternion(),parent=new T.Quaternion(),footAngle=new T.Quaternion();

  function rotateBone(bone,oldDirection,newDirection){
    delta.setFromUnitVectors(oldDirection.normalize(),newDirection.normalize());
    bone.getWorldQuaternion(orientation).premultiply(delta);
    bone.parent.getWorldQuaternion(parent).invert();
    bone.quaternion.copy(parent.multiply(orientation));
    bone.updateWorldMatrix(false,true);
  }

  return (mode,phase,amount)=>{
    root.updateWorldMatrix(true,true);
    forward.set(Math.sin(root.rotation.y),0,Math.cos(root.rotation.y));
    for(const [index,[upper,lower,foot,toes]] of legs.entries()){
      const plant=plantedFoot(mode,wrapPhase(phase+.5*index));
      if(!plant||plant.weight*amount<.001)continue;
      upper.getWorldPosition(hip);
      lower.getWorldPosition(knee);
      foot.getWorldPosition(ankle);
      toes.getWorldPosition(toe);
      foot.getWorldQuaternion(footAngle);
      const correction=T.MathUtils.clamp(plant.z-toe.sub(root.position).dot(forward),-.16,.16)*plant.weight*amount;
      if(Math.abs(correction)<.0005)continue;
      target.copy(ankle).addScaledVector(forward,correction);
      const thigh=hip.distanceTo(knee),shin=knee.distanceTo(ankle);
      direction.subVectors(target,hip);
      const distance=Math.min(direction.length(),thigh+shin-.001);
      direction.normalize();
      const projection=(distance*distance+thigh*thigh-shin*shin)/(2*distance);
      bend.subVectors(knee,hip).addScaledVector(direction,-bend.dot(direction));
      if(bend.lengthSq()<.000001)bend.copy(forward).addScaledVector(direction,-forward.dot(direction));
      joint.copy(hip).addScaledVector(direction,projection)
        .addScaledVector(bend.normalize(),Math.sqrt(Math.max(0,thigh*thigh-projection*projection)));
      target.copy(hip).addScaledVector(direction,distance);
      rotateBone(upper,before.subVectors(knee,hip),after.subVectors(joint,hip));
      foot.getWorldPosition(ankle);
      rotateBone(lower,before.subVectors(ankle,joint),after.subVectors(target,joint));
      foot.parent.getWorldQuaternion(parent).invert();
      foot.quaternion.copy(parent.multiply(footAngle));
      foot.updateWorldMatrix(false,true);
    }
  };
}
