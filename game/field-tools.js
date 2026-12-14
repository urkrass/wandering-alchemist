import * as T from 'three';
import {Atelier} from './art/atelier.js';
import {characterFrame} from './wardrobe-raster.js';
import {limbSolver} from './sparring-pose.js';

const steel=0x506774, silver=0xd6dfdc, brass=0xe4b262, teal=0x327169;
const materials={matte:new T.MeshStandardMaterial({vertexColors:true,roughness:.67,side:T.DoubleSide})};
const models=new Map(), pictures=new Map();

// Each rigid piece is a single mesh, shared between the inventory and the world.
function plate(b,points,z,thickness,colour){
  const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  const geometry=new T.ExtrudeGeometry(path,{depth:thickness,bevelThickness:.005,bevelSize:.004,bevelSegments:1});
  b.geometry(geometry,0,0,z-thickness*.5,1,1,1,new T.Quaternion(),colour);
  geometry.dispose();
}
function geologyPick(){
  const group=new T.Group(),b=new Atelier(materials);
  b.cyl(0,.215,0,.041,.051,.92,0xb46d3e,10);
  b.cyl(0,-.04,0,.053,.058,.335,teal,10);
  for(const y of [-.216,.12,.49,.645])b.cyl(0,y,0,.06,.06,.035,brass,10);
  for(let j=0;j<5;j++)b.cyl(0,-.15+j*.054,0,.058,.058,.013,0x488c80,10);
  plate(b,[[-.25,.6],[-.23,.48],[-.07,.515],[.112,.506],[.26,.464],[.404,.371],[.315,.49],[.157,.595],[.02,.625]],0,.105,steel);
  plate(b,[[-.263,.612],[-.243,.472],[-.195,.48],[-.21,.615]],0,.125,silver);
  b.box(0,.564,0,.136,.149,.15,0x40505a);
  for(const side of [-1,1]){
    b.spindle(0,.564,.076*side,.044,.044,.012,brass,1);
    b.spindle(0,.564,.085*side,.022,.022,.007,steel);
    b.beam([.081,.582,.054*side],[.223,.51,.054*side],.015,.008,0x94b1b5);
  }
  b.bake(group,false);
  return group;
}
function botanicalSnips(){
  const group=new T.Group();
  for(const side of [-1,1]){
    const b=new Atelier(materials),z=side*.016;
    const ring=new T.TorusGeometry(.064,.019,6,18);
    b.geometry(ring,-side*.069,-.158,z,.89,1.33,1,new T.Quaternion(),teal);
    ring.dispose();
    b.beam([-side*.055,-.09,z],[0,.017,z],.046,.03,brass);
    plate(b,[[0,-.038],[side*.039,.02],[side*.04,.117],[side*.02,.188],[0,.254],[0,.082]],z,.021,steel);
    plate(b,[[0,.042],[side*.011,.075],[side*.011,.176],[0,.248]],z+side*.011,.003,silver);
    b.spindle(0,0,side*.03,.037,.037,.015,brass,1);
    b.spindle(0,0,side*.044,.016,.016,.006,0x78472d);
    const half=b.bake(group,false);
    half.position.y=.135;
  }
  return group;
}
function makeTool(id){
  if(!models.has(id))models.set(id,id==='pick'?geologyPick():botanicalSnips());
  return models.get(id).clone();
}
function openSnips(tool,angle){
  tool.children[0].rotation.z=angle;
  tool.children[1].rotation.z=-angle;
}

export function toolPicture(id){
  if(!pictures.has(id)){
    const frame=new T.Group(),item=makeTool(id),pick=id==='pick';
    if(!pick)openSnips(item,.21);
    frame.add(item);
    item.rotation.z=-.64;
    item.position.x=pick?-.145:-.075;
    const canvas=characterFrame(frame,{size:244,span:pick ? 1.18 : .636,center:pick ? .132 : .094,angle:.18,pitch:.19});
    pictures.set(id,canvas.toDataURL('image/png'));
  }
  return pictures.get(id);
}

const ease=t=>t*t*(3-2*t);
const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
export function createToolView({portrait=false}={}){
  const grip=new T.Group(),target=new T.Vector3(),elbow=new T.Vector3();
  const pose={id:null,frame:-1,restore};
  let root=null,arm=null,chest=null,item=null,bones=[],posed=false;
  function restore(){
    if(!posed)return;
    for(const {bone,base} of bones)bone.quaternion.copy(base);
    posed=false;
  }
  function dispose(){
    restore();
    if(root)delete root.userData.fieldTool;
    grip.removeFromParent();
    grip.clear();
    root=arm=chest=item=pose.id=null;
    bones=[];
  }
  return {dispose,update(actor,id,progress){
    if(!actor?.root||actor.root.userData.weaponPose||(id!=='pick'&&id!=='snips')){
      if(root)dispose();
      return;
    }
    if(root!==actor.root){
      dispose();
      root=actor.root;
      arm=limbSolver(root,'r',['upperarm','lowerarm','handslot']);
      chest=root.getObjectByName('chest');
      if(!arm||!chest){dispose();return;}
      bones=[chest,arm.upper,arm.lower].map(bone=>({bone,base:new T.Quaternion()}));
      root.add(grip);
      root.userData.fieldTool=pose;
    }
    const pick=id==='pick';
    if(pose.id!==id){
      grip.clear();
      item=makeTool(id);
      // Turn the broad face of the pick toward the portrait camera.
      item.rotation.y=pick&&!portrait?-1.05:-.14;
      if(!pick)item.scale.setScalar(1.28);
      grip.add(item);
      pose.id=id;
    }
    restore();
    for(const {bone,base} of bones)base.copy(bone.quaternion);
    posed=true;
    const t=progress==null?0:T.MathUtils.clamp(progress,0,1);
    pose.frame=progress==null?-1:Math.round(t*12);
    // Lift, make contact and ease back to the carrying stance within a single beat.
    const reach=ease(Math.min(1,t/.58))*ease(Math.min(1,(1-t)/.42));
    const lift=t<.32?ease(t/.32):ease(Math.max(0,(.56-t)/.24));
    const swing=t<.32?0:t<.58?ease((t-.32)/.26):ease((1-t)/.42);
    const force=reduce.matches ? .35 : 1;
    const work=(pick?swing:reach)*force,raise=pick?lift*force:0;
    // Carry a fraction of the rig’s natural arm swing into the working grip.
    const stride=root.worldToLocal(arm.tip.getWorldPosition(target)).z*.35*(1-reach);
    chest.rotateX(.32*work-.065*raise);
    chest.rotateY(.18*work-.13*raise);
    target.set(-.45-.14*raise+.12*work,.78+.59*raise-.13*work,.17+stride+.055*raise+.32*work);
    elbow.set(-.85,.69,-.09);
    arm.aim(root.localToWorld(target),root.localToWorld(elbow));
    root.worldToLocal(arm.tip.getWorldPosition(grip.position));
    grip.rotation.set((pick ? .82 : 1.19)-.72*raise+(pick ? 1.34 : .76)*work-.48*stride,-.6+.44*work,0,'YXZ');
    if(!pick)openSnips(item,.19+.16*lift-.19*swing);
  }};
}
