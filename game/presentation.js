import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {dressTraveller,bodies} from './wardrobe-costume.js';
import {normalizeAppearance} from '../shared/appearance.js';
export {openSound} from './soundtrack.js';

const loader=new GLTFLoader(),cache=new Map();
const urls=import.meta.glob('./cast/*.glb',{query:'?url',import:'default',eager:true});
function feltHat(crown,shade,brim=.43){
  const profile=[[.005,.30],[.25,.32],[.315,.26],[.34,.09],[.35,.045],[brim-.04,.006],[brim+.018,-.018],[.32,-.015]];
  const mesh=new T.Mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),28),
    new T.MeshStandardMaterial({color:shade,roughness:.96,side:T.DoubleSide}));
  mesh.castShadow=true;mesh.rotation.z=.055;mesh.scale.set(1, crown, .93);return mesh;
}
export async function newActor(role,slot=0,appearance){
  const outfit=role==='traveller'?normalizeAppearance(appearance):null;
  const source=outfit?bodies[outfit.character]:role;
  if(!cache.has(source)){const url=urls['./cast/'+source+'.glb'];cache.set(source,loader.loadAsync(url).catch(e=>{cache.delete(source);throw e;}));}
  const asset=await cache.get(source),model=clone(asset.scene),root=new T.Group(),extras=[];
  const bounds=new T.Box3().setFromObject(model,true),scale=1.72/(bounds.max.y-bounds.min.y);
  model.scale.setScalar(scale);model.position.y=-bounds.min.y*scale;
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
  if(outfit)dressTraveller(model,outfit,extras);
  else {
    const head=model.getObjectByName('head');
    if(head){
      const hat=feltHat(role==='ferryman'?.75:role==='perfumer'?.64:1,role==='gardener'?'#b99a55':role==='ferryman'?'#364e5a':'#88715d',role==='ferryman'?.50:role==='gardener'?.69:.54);
      hat.position.set(0,role==='perfumer'?.73:.70,.005);hat.scale.x*=1.15;hat.scale.z*=1.13;head.add(hat);extras.push(hat);
      const band=new T.Mesh(new T.CylinderGeometry(.334,.349,.063,28,1,true),new T.MeshStandardMaterial({color:'#675340',roughness:.86,side:T.DoubleSide}));
      band.position.y=.07;hat.add(band);extras.push(band);
    }
    const chest=model.getObjectByName('chest');
    if(chest){
      const shape=new T.Shape().moveTo(-.15,.18).lineTo(.14,.18).lineTo(.16,-.06).lineTo(.23,-.36).quadraticCurveTo(0,-.40,-.22,-.35).lineTo(-.16,-.08).closePath();
      const apron=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshStandardMaterial({color:role==='perfumer'?'#b99c81':role==='gardener'?'#7c6a4b':'#5c6b6c',roughness:.89,side:T.DoubleSide}));
      apron.castShadow=true;chest.add(apron);extras.push(apron);apron.position.z=.34;apron.rotation.x=-.17;
    }
  }
  root.add(model);
  const mixer=new T.AnimationMixer(model);
  const clipNames={idle:'Idle',walk:role==='perfumer'?'Walking_B':'Walking_A',run:'Running_A',interact:'Interact'};
  const actions=Object.fromEntries(Object.entries(clipNames).map(([key,name])=>[key,mixer.clipAction(T.AnimationClip.findByName(asset.animations,name))]));
  let current='idle';actions.idle.play();actions.idle.time=(slot||0)*.19;
  Object.assign(root.userData,{role,slot,appearance:outfit,animation:'idle'});
  return {root,update(dt,state){
    root.userData.animation=state;
    const next=actions[state]?state:'idle';if(next!==current){actions[current].fadeOut(.17);actions[next].reset().fadeIn(.17).play();current=next;}
    mixer.update(dt);
  },dispose(){mixer.stopAllAction();mixer.uncacheRoot(model);for(const extra of extras){extra.geometry?.dispose();extra.material.dispose();}}};
}
