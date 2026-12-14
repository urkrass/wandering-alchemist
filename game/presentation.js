import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {dressTraveller,bodies} from './wardrobe-costume.js';
import {dressVillager} from './character-details.js';
import {normalizeAppearance} from '../shared/appearance.js';
import {advanceGait,gaits,gaitClipPhase,pace} from './gait.js';
import {footPlacement} from './gait-pose.js';
import {sparringPose} from './sparring-pose.js';
export {openSound} from './soundtrack.js';

const loader=new GLTFLoader(),cache=new Map();
const urls=import.meta.glob('./cast/*.glb',{query:'?url',import:'default',eager:true});
export async function newActor(role,slot=0,appearance){
  const outfit=role==='traveller'?normalizeAppearance(appearance):null;
  const source=outfit?bodies[outfit.character]:role;
  if(!cache.has(source)){const url=urls['./cast/'+source+'.glb'];cache.set(source,loader.loadAsync(url).catch(e=>{cache.delete(source);throw e;}));}
  const asset=await cache.get(source),model=clone(asset.scene),root=new T.Group(),extras=[];
  const bounds=new T.Box3().setFromObject(model,true),scale=1.72/(bounds.max.y-bounds.min.y);
  model.scale.setScalar(scale);model.position.y=-bounds.min.y*scale;
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
  if(outfit)dressTraveller(model,outfit,extras);
  else dressVillager(model,role,extras);
  root.add(model);
  const mixer=new T.AnimationMixer(model);
  const clipNames={idle:'Idle',walk:role==='perfumer'?'Walking_B':'Walking_A',run:'Running_A',interact:'Interact'};
  const actions=Object.fromEntries(Object.entries(clipNames).map(([key,name])=>[key,mixer.clipAction(T.AnimationClip.findByName(asset.animations,name))]));
  let current='idle',gait={phase:0};
  const sampleFeet=footPlacement(model,root);
  const fight=outfit?sparringPose(model,root):null;
  actions.idle.play();actions.idle.time=(slot||0)*.19;
  Object.assign(root.userData,{role,slot,appearance:outfit,animation:'idle',gaitPhase:0});
  return {root,update(dt,state,distance,phaseOverride,fightAction){
    root.userData.fieldTool?.restore();
    fight?.restore();
    const next=actions[state]?state:'idle';
    if(next!==current){
      actions[current].fadeOut(.14);
      actions[next].reset().setEffectiveTimeScale(gaits[next]?0:1).fadeIn(.14).play();
      current=next;
    }
    const action=actions[current];
    let contacts=0;
    if(gaits[current]){
      gait=phaseOverride===undefined?advanceGait(gait,current,distance??dt*pace[current]):{phase:phaseOverride,contacts:0};
      action.time=gaitClipPhase(current,gait.phase)*action.getClip().duration;
      contacts=gait.contacts;
    }
    root.userData.animation=current;
    root.userData.gaitPhase=gait.phase;
    mixer.update(dt);
    if(gaits[current])sampleFeet(current,gait.phase,action.getEffectiveWeight());
    fight?.paint(fightAction);
    return contacts;
  },dispose(){mixer.stopAllAction();mixer.uncacheRoot(model);for(const extra of extras){extra.geometry?.dispose();extra.material.dispose();}}};
}
