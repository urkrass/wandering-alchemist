import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
export {openSound} from './soundtrack.js';

const loader=new GLTFLoader(),cache=new Map();
const urls=import.meta.glob('./cast/*.glb',{query:'?url',import:'default',eager:true});
const cloth=['#516e69','#825b49','#786582','#73784b'];
function feltHat(crown,shade,brim=.43){
  const profile=[[.005,.30],[.25,.32],[.315,.26],[.34,.09],[.35,.045],[brim-.04,.006],[brim+.018,-.018],[.32,-.015]];
  const mesh=new T.Mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),28),
    new T.MeshStandardMaterial({color:shade,roughness:.96,side:T.DoubleSide}));
  mesh.castShadow=true;mesh.rotation.z=.055;mesh.scale.set(1, crown, .93);return mesh;
}
export async function newActor(role,slot=0){
  if(!cache.has(role)){const url=urls['./cast/'+role+'.glb'];cache.set(role,loader.loadAsync(url).catch(e=>{cache.delete(role);throw e;}));}
  const asset=await cache.get(role),model=clone(asset.scene),root=new T.Group(),extras=[];
  const bounds=new T.Box3().setFromObject(model,true),scale=1.72/(bounds.max.y-bounds.min.y);
  model.scale.setScalar(scale);model.position.y=-bounds.min.y*scale;
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
  const head=model.getObjectByName('head');const tint=cloth[slot%4];
  if(head){
    const hat=feltHat(role==='ferryman'?.75:role==='perfumer'?.64:1,role==='traveller'?'#675538':role==='gardener'?'#b99a55':role==='ferryman'?'#364e5a':'#88715d',role==='ferryman'?.50:role==='gardener'?.69:role==='perfumer'?.54:.66);
    hat.position.set(0,role==='ferryman'?.94:role==='perfumer'?.88:.84,.005);hat.scale.x*=1.15;hat.scale.z*=1.13;head.add(hat);extras.push(hat);
    const band=new T.Mesh(new T.CylinderGeometry(.334,.349,.063,28,1,true),new T.MeshStandardMaterial({color:role==='traveller'?tint:'#675340',roughness:.86,side:T.DoubleSide}));
    band.position.y=.07;hat.add(band);extras.push(band);
  }
  const chest=model.getObjectByName('chest');
  if(chest){
    const mesh=(geo,color,parent=chest)=>{
      const art=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.89,side:T.DoubleSide}));art.castShadow=true;parent.add(art);extras.push(art);return art;
    };
    if(role==='traveller'){
      const curve=new T.CatmullRomCurve3([new T.Vector3(.25,.25,.12),new T.Vector3(.14,.13,.25),new T.Vector3(-.02,.01,.28),new T.Vector3(-.30,-.20,.18)]);
      mesh(new T.TubeGeometry(curve,10,.032,5,false),'#70492f');
      const bagShape=new T.Shape().moveTo(-.14,.09).quadraticCurveTo(-.18,.03,-.14,-.13).quadraticCurveTo(0,-.19,.15,-.11).lineTo(.15,.09).quadraticCurveTo(0,.13,-.14,.09);
      const bag=mesh(new T.ExtrudeGeometry(bagShape,{depth:.11,bevelEnabled:true,bevelSize:.018,bevelThickness:.012,bevelSegments:1}),'#805c3a');
      bag.position.set(-.27,-.22,.16);bag.rotation.z=-.12;
      for(let i=0;i<3;i++){
        const points=[[.002,.13],[.023,.13],[.024,.085],[.04,.06],[.040,-.06],[.018,-.078]].map(([x,y])=>new T.Vector2(x,y));
        const vial=mesh(new T.LatheGeometry(points,8),['#af8652','#897ba0','#b47e53'][i],bag);vial.position.set((i-1)*.087,.025,.132);
      }
    }else{
      const shape=new T.Shape().moveTo(-.15,.18).lineTo(.14,.18).lineTo(.16,-.06).lineTo(.23,-.36).quadraticCurveTo(0,-.40,-.22,-.35).lineTo(-.16,-.08).closePath();
      const apron=mesh(new T.ShapeGeometry(shape),role==='perfumer'?'#b99c81':role==='gardener'?'#7c6a4b':'#5c6b6c');
      apron.position.z=.25;apron.rotation.x=-.12;
    }
  }
  if(role==='traveller'){
    const cape=model.getObjectByName('Rogue_Cape');if(cape){cape.material=cape.material.clone();cape.material.color.set(tint);extras.push({material:cape.material});}
  }
  root.add(model);
  const mixer=new T.AnimationMixer(model);
  const clipNames={idle:'Idle',walk:role==='perfumer'?'Walking_B':'Walking_A',run:'Running_A',interact:'Interact'};
  const actions=Object.fromEntries(Object.entries(clipNames).map(([key,name])=>[key,mixer.clipAction(T.AnimationClip.findByName(asset.animations,name))]));
  let current='idle';actions.idle.play();actions.idle.time=(slot||0)*.19;
  return {root,update(dt,state){
    const next=actions[state]?state:'idle';if(next!==current){actions[current].fadeOut(.17);actions[next].reset().fadeIn(.17).play();current=next;}
    mixer.update(dt);
  },dispose(){mixer.stopAllAction();mixer.uncacheRoot(model);for(const extra of extras){extra.geometry?.dispose();extra.material.dispose();}}};
}
