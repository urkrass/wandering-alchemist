import * as T from 'three';
import {Atelier} from './atelier.js';
import {fountain,landingInteraction,market,workshopInteraction} from './props.js';
import {tideBoard} from './dressing.js';

const builders={
  still:workshopInteraction,bellows:workshopInteraction,market,
  sluice:landingInteraction,wheel:landingInteraction,cedar:tideBoard,fountain
};
const propTint=0xf9d98c;
export const highlightTint='#ffde9c';

export function createInteractionHighlight(world){
  const root=new T.Object3D();
  const light=new T.MeshBasicMaterial({
    color:propTint,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,
    depthFunc:T.EqualDepth,toneMapped:false
  });
  light.forceSinglePass=true;
  const depth=light.clone();
  depth.opacity=1;
  depth.colorWrite=false;
  depth.depthWrite=true;
  depth.depthFunc=T.LessEqualDepth;
  // The software renderer’s depth plate is quantized and sampled in larger texels.
  // A small bias keeps a highlight attached to its own surface behind nearby scenery.
  light.onBeforeCompile=depth.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n gl_Position.z-=gl_Position.w*.00115;');
  };
  const propModels=new Map();
  let active=null,actorMaterials=[];
  if(!world.compatibility)world.scene.add(root);

  function objectFor(id){
    if(!builders[id])return null;
    if(!propModels.has(id)){
      const builder=new Atelier({matte:light,metal:light,leaf:light,spray:light,crown:light});
      builders[id](builder,id);
      const prop=builder.bake(root,false);
      prop.visible=false;
      // Write the nearest part of the prop first so overlapping faces lighten
      // a pixel only once. The glow keeps its original spokes, gaps and trim.
      for(const mesh of [...prop.children]){
        mesh.renderOrder=5;
        if(!world.compatibility){
          const front=new T.Mesh(mesh.geometry,depth);
          front.renderOrder=4;
          prop.add(front);
        }
      }
      propModels.set(id,prop);
    }
    return propModels.get(id);
  }

  function clear(){
    if(!active)return;
    if(active.prop)active.prop.visible=false;
    for(const {mesh,original,lit} of actorMaterials){
      mesh.material=original;
      lit.forEach(material=>material.dispose());
    }
    actorMaterials=[];
    active=null;
    world.setInteractionHighlight?.(null);
  }

  function set(id,actor,strength){
    if(!id){clear();return;}
    if(active?.id!==id||active?.actor!==actor){
      clear();
      active={id,actor,prop:actor?null:objectFor(id)};
      if(active.prop)active.prop.visible=true;
      if(actor&&!world.compatibility)actor.traverse(mesh=>{
        if(!mesh.isMesh||!mesh.material)return;
        const original=mesh.material;
        const lit=[original].flat().map(material=>material.clone());
        mesh.material=Array.isArray(original)?lit:lit[0];
        actorMaterials.push({mesh,original,lit});
      });
    }
    light.opacity=strength;
    for(const {lit} of actorMaterials)for(const material of lit){
      if(!material.emissive)continue;
      material.emissive.setHex(propTint);
      material.emissiveIntensity=strength*.47;
    }
    if(world.compatibility)world.setInteractionHighlight(active,strength);
  }

  function dispose(){
    clear();
    root.removeFromParent();
    const geometries=new Set();
    root.traverse(node=>{if(node.geometry)geometries.add(node.geometry);});
    geometries.forEach(geometry=>geometry.dispose());
    light.dispose();
    depth.dispose();
  }
  return {set,dispose};
}
