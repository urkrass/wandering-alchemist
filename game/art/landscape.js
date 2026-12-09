import * as T from 'three';
import {riverAt,RIVER} from '../../shared/terrain.js';
import {riverHalfWidth,riverLevel} from './river.js';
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
    const groundMaterial=new T.MeshStandardMaterial({color:0x92bc9d,roughness:1});
    ready=new Promise((resolve,reject)=>{
    groundMap=new T.TextureLoader().load(new URL('./materials/village-ground.webp',import.meta.url).href,texture=>{
      groundMaterial.color.set(0xffffff);groundMaterial.map=texture;groundMaterial.needsUpdate=true;resolve();
    },undefined,reject);
    });
    groundMap.colorSpace=T.SRGBColorSpace;groundMap.flipY=false;groundMap.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    ground=new T.Mesh(geom,groundMaterial);ground.receiveShadow=true;scene.add(ground);
  }
  // World-distance UVs carry the surface flow around the bends.
  const bank=[],flow=[],tri=[];
  let along=0;
  for(let i=0;i<RIVER.length;i++){
    const [x,z]=RIVER[i],a=RIVER[Math.max(0,i-1)],b=RIVER[Math.min(RIVER.length-1,i+1)];
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    const wx=-dz/len*riverHalfWidth,wz=dx/len*riverHalfWidth;
    if(i>0)along+=Math.hypot(x-a[0],z-a[1]);
    bank.push(x+wx,0,z+wz,x-wx,0,z-wz);
    flow.push(along,riverHalfWidth,along,-riverHalfWidth);
    if(i>0){const j=i*2;tri.push(j-2,j,j-1,j-1,j,j+1);}
  }
  const waterG=new T.BufferGeometry();
  waterG.setAttribute('position',new T.Float32BufferAttribute(bank,3));
  waterG.setAttribute('uv',new T.Float32BufferAttribute(flow,2));
  waterG.setIndex(tri);waterG.computeVertexNormals();
  const waterMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.46,metalness:.05});
  waterMat.uniforms={uCurrent:{value:0}};
  waterMat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,waterMat.uniforms);
    shader.vertexShader='varying vec2 reach;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n reach=uv;');
    shader.fragmentShader='varying vec2 reach;uniform float uCurrent;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float side=reach.y;
      float bankDistance=abs(side);
      float shallows=smoothstep(.95,1.71,bankDistance);
      float drift=reach.x+uCurrent*mix(1.,.49,shallows);
      float meander=.15*sin(drift*1.40+side*2.6)+.08*sin(drift*4.9-side*5.3);
      float ribbon=sin((side+meander)*11.4+sin(drift*.82)*1.2);
      float reflection=sin(drift*1.82+side*10.+sin(drift*.67)*2.);
      float glint=smoothstep(.85,1.,ribbon)*smoothstep(.49,.94,reflection);
      float bed=smoothstep(.15,.85,.5+.5*sin(reach.x*2.1-side*12.+sin(reach.x*1.3)*1.4));
      vec3 deep=mix(vec3(.018,.197,.212),vec3(.029,.265,.273),.5+.29*ribbon);
      vec3 shallow=mix(vec3(.088,.297,.279),vec3(.162,.369,.303),bed*.58);
      vec3 stream=mix(deep,shallow,shallows);
      float foamLine=1.-smoothstep(.011,.042,abs(bankDistance-1.58-.055*sin(drift*2.7)));
      float breaks=smoothstep(.47,.92,sin(drift*3.7+side*13.+sin(drift*2.2)*.68));
      diffuseColor.rgb=mix(stream,vec3(.55,.77,.67),glint*(.27+shallows*.12)+foamLine*breaks*.29);`);
  };
  const water=new T.Mesh(waterG,waterMat);water.position.y=riverLevel;water.receiveShadow=true;scene.add(water);
  return {ground,groundMap,water,waterMat,height,ready};
}
