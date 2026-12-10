import * as T from 'three';
import {riverLevel} from './river.js';
import {makeRiverGeometry,riverBedHeight as height} from './river-field.js';
import {createRiverMaterial} from './river-material.js';
const bound=38;
export function landscape(scene,renderer,{withGround=true,compact=false,plateLighting=false}={}){
  let ground=null,groundMap=null,ready=Promise.resolve();
  if(withGround){
    const geom=new T.PlaneGeometry(bound*2,bound*2,122,122);geom.rotateX(-Math.PI/2);
    const p=geom.attributes.position, uv=geom.attributes.uv;
    for(let k=0;k<p.count;k++){const x=p.getX(k),z=p.getZ(k);p.setY(k,height(x,z)-.011);uv.setXY(k,(x+bound)/(bound*2),(z+bound)/(bound*2));}
    geom.computeVertexNormals();
    const groundMaterial=new T.MeshStandardMaterial({color:0x92bc9d,roughness:1});
    ready=new Promise((resolve,reject)=>{
    groundMap=new T.TextureLoader().load(new URL('./materials/village-ground.webp',import.meta.url).href,texture=>{
      groundMaterial.color.set(0xffffff);groundMaterial.map=texture;groundMaterial.needsUpdate=true;resolve();
    },undefined,reject);
    });
    groundMap.colorSpace=T.SRGBColorSpace;groundMap.flipY=false;groundMap.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    ground=new T.Mesh(geom,groundMaterial);ground.receiveShadow=true;scene.add(ground);
  }
  const waterMat=createRiverMaterial({compact,plateLighting});
  const water=new T.Mesh(makeRiverGeometry({compact}),waterMat);
  water.name='River surface';
  water.position.y=riverLevel;water.receiveShadow=true;scene.add(water);
  return {ground,groundMap,water,waterMat,height,ready};
}
