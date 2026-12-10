import * as T from 'three';
import {fieldItem} from './art/sparring-objects.js';
import {gripSpacing,weaponMotion} from './weapon-motion.js';

const up=new T.Vector3(0,1,0);
const radians=Math.PI/180;

// Steer the two joints in world space so the palms keep their grip as the
// torso and existing gait animate beneath them.
function armSolver(model,side){
  // GLTFLoader removes the dots in the authored joint names.
  const find=name=>model.getObjectByName(T.PropertyBinding.sanitizeNodeName(name));
  const upper=find('upperarm.'+side),lower=find('lowerarm.'+side),palm=find('handslot.'+side);
  if(!upper||!lower||!palm)return null;
  const shoulder=new T.Vector3(),elbow=new T.Vector3(),end=new T.Vector3();
  const forward=new T.Vector3(),bend=new T.Vector3(),joint=new T.Vector3(),target=new T.Vector3();
  const oldAxis=new T.Vector3(),newAxis=new T.Vector3();
  const delta=new T.Quaternion(),parent=new T.Quaternion(),inverse=new T.Quaternion();
  function steer(bone,start,child,goal){
    oldAxis.subVectors(child,start).normalize();newAxis.subVectors(goal,start).normalize();
    delta.setFromUnitVectors(oldAxis,newAxis);
    bone.parent.getWorldQuaternion(parent);
    bone.quaternion.premultiply(inverse.copy(parent).invert().multiply(delta).multiply(parent));
  }
  return {upper,lower,palm,aim(point,pole){
    upper.getWorldPosition(shoulder);lower.getWorldPosition(elbow);palm.getWorldPosition(end);
    const a=shoulder.distanceTo(elbow),b=elbow.distanceTo(end);
    forward.subVectors(point,shoulder);
    const reach=forward.length();
    if(reach<.001||a<.001||b<.001)return;
    forward.divideScalar(reach);
    const d=T.MathUtils.clamp(reach,Math.abs(a-b)+.002,a+b-.005);
    bend.subVectors(pole,shoulder).addScaledVector(forward,-forward.dot(bend)).normalize();
    const near=(a*a-b*b+d*d)/(2*d);
    joint.copy(shoulder).addScaledVector(forward,near).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-near*near)));
    target.copy(shoulder).addScaledVector(forward,d);
    steer(upper,shoulder,elbow,joint);
    lower.getWorldPosition(elbow);palm.getWorldPosition(end);
    steer(lower,elbow,end,target);
  }};
}

export function sparringPose(model,root){
  const right=armSolver(model,'r'),left=armSolver(model,'l'),chest=model.getObjectByName('chest');
  if(!right||!left||!chest)return null;
  const bones=[chest,right.upper,right.lower,left.upper,left.lower].map(bone=>({bone,base:new T.Quaternion()}));
  const grip=new T.Group(),inverse=new T.Quaternion(),rotation=new T.Quaternion(),shaft=new T.Vector3();
  const target=new T.Vector3(),pole=new T.Vector3(),anchor=new T.Vector3();
  const sample=[];
  right.palm.add(grip);
  let weapon='',armed=false;
  return {
    restore(){if(armed)for(const {bone,base} of bones)bone.quaternion.copy(base);armed=false;},
    paint(action){
      grip.visible=Boolean(action);
      if(!action){delete root.userData.weaponPose;return;}
      const {elapsed,windup,recovery,step=0}=action;
      const [x,y,z,sweep,elevation,twist,lean,bank]=weaponMotion(action.weapon,elapsed,windup,recovery,sample,step);
      if(weapon!==action.weapon){weapon=action.weapon;grip.clear();grip.add(fieldItem(weapon));}
      for(const {bone,base} of bones)base.copy(bone.quaternion);
      armed=true;
      const duck=action.evading?Math.sin(action.evade*Math.PI):0;
      chest.rotateX(lean+.33*duck);chest.rotateY(twist);chest.rotateZ(bank);
      const pitch=elevation*radians,yaw=root.rotation.y+sweep*radians;
      shaft.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
      right.aim(root.localToWorld(target.set(x,y-.14*duck,z-.09*duck)),root.localToWorld(pole.set(-.87,.73,.01)));
      right.palm.getWorldPosition(anchor);
      const span=gripSpacing[weapon];
      if(span){
        left.aim(target.copy(anchor).addScaledVector(shaft,-span),root.localToWorld(pole.set(.87,.77,-.07)));
        // If the free hand runs out of reach, turn the shaft through both
        // actual grips instead of leaving that hand floating off the handle.
        left.palm.getWorldPosition(target);
        shaft.subVectors(anchor,target).normalize();
      }
      rotation.setFromUnitVectors(up,shaft);
      right.palm.getWorldQuaternion(inverse).invert();
      grip.quaternion.copy(inverse.multiply(rotation));
      const slice=elapsed<windup?Math.round(elapsed/windup*6):6+Math.round((elapsed-windup)/(recovery-windup)*8);
      root.userData.weaponPose={weapon,step,frame:slice,duck:Math.round(duck*4)};
    }
  };
}
