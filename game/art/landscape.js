import * as T from 'three';
import {riverAt,RIVER} from '../../shared/terrain.js';
const bound=38;
function height(x,z){
  const d=riverAt(x,z);
  if(d<1.06)return -.59;
  if(d<2.16) return -.59*(1-(d-1.06)/1.10);
  const edge=Math.max(0,Math.max(Math.abs(x),Math.abs(z))-19);
  return edge*.115*(.7+.3*Math.sin(x*.32+z*.14));
}
export function landscape(scene,renderer,withGround=true){
  let ground=null,groundMap=null,ready=Promise.resolve();
  if(withGround){
    const geom=new T.PlaneGeometry(bound*2,bound*2,122,122);geom.rotateX(-Math.PI/2);
    const p=geom.attributes.position, uv=geom.attributes.uv;
    for(let k=0;k<p.count;k++){const x=p.getX(k),z=p.getZ(k);p.setY(k,height(x,z)-.011);uv.setXY(k,(x+bound)/(bound*2),(z+bound)/(bound*2));}
    geom.computeVertexNormals();
    const groundMaterial=new T.MeshStandardMaterial({color:0x828e71,roughness:1});
    ready=new Promise((resolve,reject)=>{
    groundMap=new T.TextureLoader().load(new URL('./materials/village-ground.webp',import.meta.url).href,texture=>{
      groundMaterial.color.set(0xffffff);groundMaterial.map=texture;groundMaterial.needsUpdate=true;resolve();
    },undefined,reject);
    });
    groundMap.colorSpace=T.SRGBColorSpace;groundMap.flipY=false;groundMap.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    ground=new T.Mesh(geom,groundMaterial);ground.receiveShadow=true;scene.add(ground);
  }
  // Water cut into the landscape with a tapered edge, moving caustics, and broken silver ripples.
  const bank=[],tri=[];
  for(let i=0;i<RIVER.length;i++){
    const [x,z]=RIVER[i],a=RIVER[Math.max(0,i-1)],b=RIVER[Math.min(RIVER.length-1,i+1)];
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),wx=-dz/len*2.35,wz=dx/len*2.35;
    bank.push(x+wx,0,z+wz,x-wx,0,z-wz);
    if(i>0){const j=i*2;tri.push(j-2,j,j-1,j-1,j,j+1);}
  }
  const waterG=new T.BufferGeometry();waterG.setAttribute('position',new T.Float32BufferAttribute(bank,3));waterG.setIndex(tri);waterG.computeVertexNormals();
  const waterMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.82,metalness:.08});
  waterMat.uniforms={uTime:{value:0},uFlow:{value:0}};
  waterMat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,waterMat.uniforms);
    shader.vertexShader='varying vec2 reach;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n reach=(modelMatrix*vec4(position,1.)).xz;');
    shader.fragmentShader='varying vec2 reach;uniform float uTime;uniform float uFlow;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=reach;float t=uTime*(.35+uFlow*.30);
      float bend=sin(p.x*.82+p.y*.45+t*.35)*.23+sin(p.y*.91-t*.36)*.16;
      float wave=sin(p.x*3.9+p.y*8.5+bend*12.-t*1.72);
      float shortwave=sin(p.x*7.1-p.y*12.4+bend*8.+t);
      float breaks=smoothstep(.48,.89,sin(p.x*2.4-p.y*2.8+sin(p.y*1.87)*.71+t*.46));
      float glint=(smoothstep(.961,.999,wave)*.72+smoothstep(.987,1.,shortwave)*.3)*breaks;
      float broad=.5+.5*sin(p.x*.77+p.y*.61+sin(p.y*.49)*1.2+t*.18);
      vec3 stream=mix(vec3(.046,.114,.104),vec3(.113,.215,.171),broad);
      diffuseColor.rgb=mix(stream,vec3(.265,.354,.273),glint*.71);`);
  };
  const water=new T.Mesh(waterG,waterMat);water.position.y=-.24;water.receiveShadow=true;scene.add(water);
  return {ground,groundMap,water,waterMat,height,ready};
}
