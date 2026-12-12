// Tiny mesh workshop. Each architectural assembly becomes one draw call per surface.
import * as T from 'three';
import {revealShader} from './view-clearance.js';

export function rng(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const cube = new T.BoxGeometry();
const cache = new Map();
const get = (key,fn) => { if (!cache.has(key)) cache.set(key,fn()); return cache.get(key); };
const vector = new T.Vector3();
const quaternion = new T.Quaternion();
const m = new T.Matrix4(), basis = new T.Matrix3();
const c = new T.Color();
const white = 0xffffff;

export function surfaceMaterials() {
  const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,side:T.DoubleSide});
  const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.27,roughness:.34,side:T.DoubleSide});
  const leaf=new T.MeshStandardMaterial({vertexColors:true,roughness:.80,side:T.DoubleSide});
  const leafTime={value:0};
  leaf.onBeforeCompile=s=>{
    s.uniforms.leafTime=leafTime;
    s.vertexShader='uniform float leafTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float sway = sin(position.x*1.37+position.z*1.66+leafTime*1.35)*.022+sin(position.z*.53+leafTime*.87)*.025;
      transformed.x += sway; transformed.z += sway*.3;`);
  };
  // Small herb sprigs use a clean, solid botanical silhouette. The trees are
  // fully modelled ceramic volumes and share no texture with these fine herbs.
  const card=document.createElement('canvas');card.width=card.height=80;
  const pen=card.getContext('2d');pen.fillStyle='#000';pen.fillRect(0,0,80,80);
  pen.strokeStyle='#fff';pen.fillStyle='#fff';pen.lineCap='round';pen.lineWidth=3;
  pen.beginPath();pen.moveTo(30,73);pen.quadraticCurveTo(44,44,45,12);pen.stroke();
  for(let i=0;i<6;i++){
    const y=64-i*8,x=36+i*1.5,side=i%2?1:-1;
    pen.beginPath();pen.moveTo(x,y);pen.bezierCurveTo(x+18*side,y-4,x+22*side,y-15,x+22*side,y-20);
    pen.bezierCurveTo(x+5*side,y-18,x+1*side,y-7,x,y);pen.fill();
  }
  const stamp=new T.CanvasTexture(card);stamp.colorSpace=T.NoColorSpace;
  const spray=new T.MeshStandardMaterial({vertexColors:true,alphaMap:stamp,alphaTest:.48,alphaToCoverage:true,roughness:.83,side:T.DoubleSide});
  spray.onBeforeCompile=leaf.onBeforeCompile;
  const crown=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide});
  crown.onBeforeCompile=leaf.onBeforeCompile;
  // The cutaway uses the renderer's multisampling instead of a visible pixel grid.
  const heroCenter={value:new T.Vector3(0,1,0)};
  for(const material of [matte,metal,leaf,crown,spray]){
    material.alphaToCoverage=true;
    const wind=material.onBeforeCompile.bind(material);
    material.onBeforeCompile=(shader,renderer)=>{
      wind(shader,renderer);shader.uniforms.heroCenter=heroCenter;
      shader.vertexShader='varying vec3 sceneP;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n sceneP=(modelMatrix*vec4(transformed,1.)).xyz;');
      const multisampling=renderer.getContext().getContextAttributes()?.antialias;
      shader.fragmentShader='varying vec3 sceneP; uniform vec3 heroCenter;\n'+revealShader+shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
        vec3 viewRay=normalize(vec3(10.8,22.8,15.9));
        vec3 sep=sceneP-heroCenter;float front=dot(sep,viewRay);
        vec3 rightDir=normalize(vec3(viewRay.z,0.,-viewRay.x));
        vec3 upDir=cross(viewRay,rightDir);
        float rise=dot(sep,upDir);
        float opening=clearance(vec2(dot(sep,rightDir),rise));
        float ahead=front-clamp(rise/upDir.y,-1.,1.)*viewRay.y;
        float coverage=1.-smoothstep(.36,.76,ahead)*opening;
        if(coverage<${multisampling?'.001':'.5'})discard;`)
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a *= coverage;')
        // The canvas uses premultiplied colour. Avoid a pale outline on fading leaves.
        .replace('#include <premultiplied_alpha_fragment>', '#include <premultiplied_alpha_fragment>\n gl_FragColor.rgb *= coverage;');
    };
    material.customProgramCacheKey=()=>material.type+'-traveller-v4-'+(material===leaf||material===crown||material===spray?'wind':'fixed');
  }
  return {matte,metal,leaf,spray,crown,leafTime,heroCenter};
}
export class Atelier {
  constructor(materials){ this.materials=materials; this.parts=new Map(); this.frame=new T.Matrix4(); }
  part(kind){ if(!this.parts.has(kind)) this.parts.set(kind,{p:[],n:[],u:[],c:[],i:[]}); return this.parts.get(kind); }
  frameAt(x,y,z,ry,fn){
    const prev=this.frame;
    const local=new T.Matrix4().makeRotationY(ry); local.setPosition(x,y,z);
    this.frame=prev.clone().multiply(local);
    try {fn();} finally {this.frame=prev;}
  }
  geometry(g,x,y,z,sx,sy,sz,quat,color,kind='matte'){
    const b=this.part(kind),offset=b.p.length/3;
    m.compose(new T.Vector3(x,y,z),quat,new T.Vector3(sx,sy,sz)).premultiply(this.frame);
    basis.getNormalMatrix(m);c.set(color??white);
    const points=g.attributes.position,norm=g.attributes.normal;
    for(let k=0;k<points.count;k++){
      vector.fromBufferAttribute(points,k).applyMatrix4(m); b.p.push(vector.x,vector.y,vector.z);
      const X=vector.x,Y=vector.y,Z=vector.z;
      vector.fromBufferAttribute(norm,k).applyNormalMatrix(basis);b.n.push(vector.x,vector.y,vector.z);
      const ax=Math.abs(vector.x), ay=Math.abs(vector.y), az=Math.abs(vector.z);
      if(kind==='crown') b.u.push((X+Z*.27)*.88,(Z*.71+Y*.83)*.88);
      else b.u.push((ax>az&&ax>ay?Z:X)*1.13,(ay>ax&&ay>az?Z:Y)*1.13);
      b.c.push(c.r,c.g,c.b);
    }
    const idx=g.index;for(let i=0,n=idx?idx.count:points.count;i<n;i++) b.i.push(offset+(idx?idx.getX(i):i));
  }
  box(x,y,z,w,h,d,col,rx=0,ry=0,rz=0,kind='matte'){
    quaternion.setFromEuler(new T.Euler(rx,ry,rz));this.geometry(cube,x,y,z,w,h,d,quaternion,col,kind);
  }
  cyl(x,y,z,rt,rb,h,col,n=12,kind='matte'){
    const geo=get('c'+n+'-'+rt+'-'+rb,()=>new T.CylinderGeometry(rt,rb,1,n));
    this.geometry(geo,x,y,z,1,h,1,quaternion.identity(),col,kind);
  }
  spindle(x,y,z,rx,ry,rz,col,detail=0,kind='matte',rot=0){
    const g=get('ico'+detail,()=>new T.IcosahedronGeometry(1,detail));
    quaternion.setFromAxisAngle(new T.Vector3(0,1,0),rot);
    this.geometry(g,x,y,z,rx,ry,rz,quaternion,col,kind);
  }
  thicket(x,y,z,rx,ry,rz,col,index){
    const variant=index%5;
    const g=get('crown'+variant,()=>{
      const mesh=new T.IcosahedronGeometry(1,2),p=mesh.attributes.position;
      for(let i=0;i<p.count;i++){
        const vx=p.getX(i),vy=p.getY(i),vz=p.getZ(i);
        const bump=1+.053*Math.sin(vx*4.5+vy*3.7+variant)*Math.cos(vz*4.1-vx*1.8)+.028*Math.cos(vy*7.5+variant*2);
        p.setXYZ(i,vx*bump,vy*bump,vz*bump);
      }
      // The original radial normals give each shaped lobe a soft continuous highlight.
      return mesh;
    });
    quaternion.setFromAxisAngle(new T.Vector3(0,1,0),index*.73);
    this.geometry(g,x,y,z,rx,ry,rz,quaternion,col,'crown');
  }
  beam(a,b,w,d,color,round=false,kind='matte'){
    const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),len=v.length();
    if(len<1e-5)return;
    quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
    this.geometry(round?get('pole',()=>new T.CylinderGeometry(.46,.5,1,7)):cube,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,len,d,quaternion,color,kind);
  }
  // Arbitrary surface, specified counterclockwise as seen from the outward normal.
  face(points,col,kind='matte'){
    const b=this.part(kind),offset=b.p.length/3;
    const pts=points.map(p=>new T.Vector3(...p).applyMatrix4(this.frame));
    const n=new T.Vector3().subVectors(pts[1],pts[0]).cross(new T.Vector3().subVectors(pts[2],pts[0])).normalize();
    c.set(col);
    for(const p of pts){b.p.push(p.x,p.y,p.z);b.n.push(n.x,n.y,n.z);b.c.push(c.r,c.g,c.b);b.u.push((Math.abs(n.x)>.7?p.z:p.x)*1.13,(Math.abs(n.y)>.7?p.z:p.y)*1.13);}
    for(let i=1;i<pts.length-1;i++) b.i.push(offset,offset+i,offset+i+1);
  }
  sprig(x,y,z,s,angle,lean,col){
    const dx=Math.cos(angle)*s*.5,dz=Math.sin(angle)*s*.5,lx=-Math.sin(angle)*lean*s,lz=Math.cos(angle)*lean*s;
    const coords=[[x-dx,y-.38*s,z-dz],[x+dx,y-.38*s,z+dz],[x+dx+lx,y+.42*s,z+dz+lz],[x-dx+lx,y+.42*s,z-dz+lz]];
    const b=this.part('spray'),offset=b.p.length/3,normal=new T.Vector3(-Math.sin(angle)*.63,.78,Math.cos(angle)*.63).transformDirection(this.frame);c.set(col);
    for(let j=0;j<4;j++){
      const v=new T.Vector3(...coords[j]).applyMatrix4(this.frame);b.p.push(v.x,v.y,v.z);b.n.push(normal.x,normal.y,normal.z);b.c.push(c.r,c.g,c.b);
      b.u.push(j===1||j===2?1:0,j<2?0:1);
    }
    b.i.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
  }
  bake(parent,cast=true){
    const g=new T.Group();
    for(const [kind,b] of this.parts){
      const geo=new T.BufferGeometry();
      for(const [key,arr,size] of [['position',b.p,3],['normal',b.n,3],['uv',b.u,2],['color',b.c,3]]) geo.setAttribute(key,new T.Float32BufferAttribute(arr,size));
      geo.setIndex(b.i);geo.computeBoundingSphere();
      const mesh=new T.Mesh(geo,this.materials[kind]);mesh.castShadow=cast;mesh.receiveShadow=true;g.add(mesh);
    }
    parent.add(g); return g;
  }
}
export function mix(a,b,t){return new T.Color(a).lerp(new T.Color(b),t).getHex();}
