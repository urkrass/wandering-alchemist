import * as T from 'three';
import {fieldItem} from './art/sparring-objects.js';
import {finisherMotion,gripSpacing,weaponMotion} from './weapon-motion.js';

const up=new T.Vector3(0,1,0);
const radians=Math.PI/180;

// Steer a limb in world space, independently of the current idle or gait clip.
export function limbSolver(model,side,parts){
  // GLTFLoader removes the dots in the authored joint names.
  const [upper,lower,tip]=parts.map(part=>model.getObjectByName(part+side));
  if(!upper||!lower||!tip)return null;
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
  return {upper,lower,tip,aim(point,pole){
    upper.getWorldPosition(shoulder);lower.getWorldPosition(elbow);tip.getWorldPosition(end);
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
    lower.getWorldPosition(elbow);tip.getWorldPosition(end);
    steer(lower,elbow,end,target);
  }};
}

export function sparringPose(model,root){
  const arms=['upperarm','lowerarm','handslot'];
  const right=limbSolver(model,'r',arms),left=limbSolver(model,'l',arms),chest=model.getObjectByName('chest');
  if(!right||!left||!chest)return null;
  const legs=['r','l'].map(side=>limbSolver(model,side,['upperleg','lowerleg','foot']));
  const boots=legs.every(Boolean)?legs.map(leg=>({leg,at:new T.Vector3(),knee:new T.Vector3(),facing:new T.Quaternion()})):[];
  const bones=[chest,right.upper,right.lower,left.upper,left.lower,
    ...boots.flatMap(({leg})=>[leg.upper,leg.lower,leg.tip])].map(bone=>({bone,base:new T.Quaternion()}));
  const grip=new T.Group(),inverse=new T.Quaternion(),rotation=new T.Quaternion(),shaft=new T.Vector3();
  const target=new T.Vector3(),pole=new T.Vector3(),anchor=new T.Vector3();
  const basePosition=new T.Vector3(),baseRotation=new T.Quaternion(),shift=new T.Vector3();
  const sample=[],bodySample=[];
  right.tip.add(grip);
  let weapon='',armed=false,moved=false,turn=0;
  function onBody(point,x,y,z){
    point.set(x,y,z);
    if(turn)point.applyAxisAngle(up,turn);
    return root.localToWorld(point.add(shift));
  }

  function moveBody(action){
    const {weapon,elapsed,windup,recovery,reduced}=action;
    const [x,y,z,yaw,stride,rightLift,leftLift]=finisherMotion(weapon,elapsed,windup,recovery,reduced,bodySample);
    basePosition.copy(model.position);baseRotation.copy(model.quaternion);moved=true;
    turn=yaw*radians;shift.set(x,y,z);
    for(const {leg,at,knee,facing} of boots){
      root.worldToLocal(leg.tip.getWorldPosition(at));
      root.worldToLocal(leg.lower.getWorldPosition(knee));
      leg.tip.getWorldQuaternion(facing);
    }
    if(boots.length&&weapon==='staff'&&!reduced&&elapsed<windup){
      // Shift the visual model around the planted left boot during the turn.
      const plant=boots[1].at;
      target.copy(plant).applyAxisAngle(up,turn);
      shift.x+=plant.x-target.x;shift.z+=plant.z-target.z;
    }
    shift.clampLength(0,.38);
    model.position.add(shift);model.rotateY(turn);
    for(const [index,{leg,at,knee,facing}] of boots.entries()){
      const leading=index===0,lift=leading?rightLift:leftLift;
      target.copy(at).applyAxisAngle(up,turn).add(shift);
      target.y=at.y+lift;target.z+=stride*(leading?.65:-1);
      leg.aim(root.localToWorld(target),onBody(pole,knee.x,knee.y,knee.z));
      rotation.setFromAxisAngle(up,turn).multiply(facing);
      leg.tip.parent.getWorldQuaternion(inverse).invert();
      leg.tip.quaternion.copy(inverse.multiply(rotation));
    }
  }

  return {
    restore(){
      if(armed)for(const {bone,base} of bones)bone.quaternion.copy(base);
      if(moved){model.position.copy(basePosition);model.quaternion.copy(baseRotation);}
      armed=false;moved=false;
    },
    paint(action){
      grip.visible=Boolean(action);
      if(!action){delete root.userData.weaponPose;return;}
      const {elapsed,windup,recovery,step=0}=action;
      const [x,y,z,sweep,elevation,twist,lean,bank]=weaponMotion(action.weapon,elapsed,windup,recovery,sample,step);
      if(weapon!==action.weapon){weapon=action.weapon;grip.clear();grip.add(fieldItem(weapon));}
      for(const {bone,base} of bones)base.copy(bone.quaternion);
      armed=true;
      const duck=action.evading?Math.sin(action.evade*Math.PI):0;
      turn=0;shift.set(0,0,0);
      if(step===3&&elapsed>0&&elapsed<recovery)moveBody(action);
      chest.rotateX(lean+.33*duck);chest.rotateY(twist);chest.rotateZ(bank);
      const pitch=elevation*radians,yaw=root.rotation.y+turn+sweep*radians;
      shaft.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
      right.aim(onBody(target,x,y-.14*duck,z-.09*duck),onBody(pole,-.87,.73,.01));
      right.tip.getWorldPosition(anchor);
      const span=gripSpacing[weapon];
      if(span){
        left.aim(target.copy(anchor).addScaledVector(shaft,-span),onBody(pole,.87,.77,-.07));
        // If the free hand runs out of reach, turn the shaft through both
        // actual grips instead of leaving that hand floating off the handle.
        left.tip.getWorldPosition(target);
        shaft.subVectors(anchor,target).normalize();
      }
      rotation.setFromUnitVectors(up,shaft);
      right.tip.getWorldQuaternion(inverse).invert();
      grip.quaternion.copy(inverse.multiply(rotation));
      const windupFrames=weapon==='staff'&&step===3&&!action.reduced?12:6;
      const slice=elapsed<windup?Math.round(elapsed/windup*windupFrames):windupFrames+Math.round((elapsed-windup)/(recovery-windup)*8);
      root.userData.weaponPose={weapon,step,frame:slice,duck:Math.round(duck*4),reduced:Boolean(action.reduced)};
    }
  };
}
