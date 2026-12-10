import * as T from 'three';
import {fieldItem} from './art/sparring-objects.js';

const up=new T.Vector3(0,1,0);
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=value=>{const t=clamp(value);return t*t*(3-2*t);};

function swingAt(progress,wind){
  const draw=wind*.62,follow=wind+(1-wind)*.34;
  if(progress<draw)return -1.05*ease(progress/draw);
  if(progress<follow)return T.MathUtils.lerp(-1.05,1.03,ease((progress-draw)/(follow-draw)));
  return 1.03*(1-ease((progress-follow)/(1-follow)));
}

// Keep the walk cycle underneath the strike. The hand owns the grip's
// position and the swing steers the blade through the facing of the action.
export function sparringPose(model,root){
  const hand=model.getObjectByName('handslot.r');
  const chest=model.getObjectByName('chest'),shoulder=model.getObjectByName('upperarm.r'),lower=model.getObjectByName('lowerarm.r');
  if(!hand||!chest||!shoulder||!lower)return null;
  const bones=[chest,shoulder,lower].map(bone=>({bone,base:new T.Quaternion()}));
  const grip=new T.Group(),inverse=new T.Quaternion(),rotation=new T.Quaternion(),heading=new T.Vector3();
  hand.add(grip);
  let weapon='',armed=false;
  return {
    restore(){if(armed)for(const {bone,base} of bones)bone.quaternion.copy(base);armed=false;},
    paint(action){
      grip.visible=Boolean(action);
      if(!action)return;
      if(weapon!==action.weapon){weapon=action.weapon;grip.clear();grip.add(fieldItem(weapon));}
      for(const {bone,base} of bones)base.copy(bone.quaternion);
      armed=true;
      let swing=0,carry=.66,tilt=.84;
      if(action.striking){
        const {progress,wind}=action;
        swing=swingAt(progress,wind);
        carry=swing;tilt=.30+.56*progress;
      }
      const roll=action.evading?Math.sin(action.evade*Math.PI):0;
      chest.rotateX(.34*roll);chest.rotateY(swing*.40);
      shoulder.rotateX(-.30-swing*.65);shoulder.rotateZ(-.078+.14*roll);
      lower.rotateX(-.29+.14*swing);
      const face=action.striking?action.facing:root.rotation.y;
      heading.set(Math.sin(face+carry),tilt-roll*.5,Math.cos(face+carry)).normalize();
      rotation.setFromUnitVectors(up,heading);
      hand.getWorldQuaternion(inverse).invert();
      grip.quaternion.copy(inverse.multiply(rotation));
    }
  };
}
