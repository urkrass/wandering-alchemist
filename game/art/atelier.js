// Tiny mesh workshop. Each architectural assembly becomes one draw call per surface.
import * as T from 'three';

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

function grainTexture(renderer) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx=canvas.getContext('2d'), img=ctx.createImageData(128,128), rand=rng(1835);
  for(let y=0;y<128;y++) for(let x=0;x<128;x++){
    let k=(y*128+x)*4, v=228 + rand()*22 + Math.sin(x*.098+Math.sin(y*.049)*3)*4+Math.cos(y*.147+x*.098)*2;
    img.data[k]=v;img.data[k+1]=v;img.data[k+2]=v;img.data[k+3]=255;
  }
  ctx.putImageData(img,0,0);
  const tex = new T.CanvasTexture(canvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return tex;
}

export function surfaceMaterials(renderer) {
  const grain=grainTexture(renderer);
  const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide,map:grain});
  const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.38,roughness:.43,side:T.DoubleSide,map:grain});
  const leaf=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide});
  const leafTime={value:0};
  leaf.onBeforeCompile=s=>{
    s.uniforms.leafTime=leafTime;
    s.vertexShader='uniform float leafTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float sway = sin(position.x*1.37+position.z*1.66+leafTime*1.35)*.022+sin(position.z*.53+leafTime*.87)*.025;
      transformed.x += sway; transformed.z += sway*.3;`);
  };
  // Hand-painted twig stamp: multiple sprays, a tapered rachis, and two-tone blade faces.
  const paper=document.createElement('canvas');paper.width=paper.height=96;
  const ink=paper.getContext('2d'),rand=rng(9307);
  ink.fillStyle='#000';ink.fillRect(0,0,96,96);
  for(let j=0;j<5;j++){
    const bx=44+rand()*10,by=80+rand()*11,tx=8+rand()*82,ty=4+rand()*43;
    ink.lineWidth=1.5;ink.strokeStyle='#969788';ink.beginPath();ink.moveTo(bx,by);ink.quadraticCurveTo((bx+tx)/2-3,(by+ty)/2,tx,ty);ink.stroke();
    for(let k=0;k<7;k++){
      const t=.1+k/8,xx=bx+(tx-bx)*t,yy=by+(ty-by)*t,dir=k%2?-1:1;
      const lx=xx+dir*(8+rand()*11),ly=yy-5-rand()*8,mx=(xx+lx)/2,my=(yy+ly)/2,g=155+Math.round(rand()*85);
      ink.fillStyle='rgb('+g+','+g+','+g+')';
      ink.beginPath();ink.moveTo(xx,yy);ink.quadraticCurveTo(mx-dir*2,my-8,lx,ly);
      ink.quadraticCurveTo(mx+dir*2,my+7,xx,yy);ink.fill();
      ink.strokeStyle='#e0e0d8';ink.lineWidth=.55;ink.beginPath();ink.moveTo(xx,yy);ink.lineTo(lx,ly);ink.stroke();
    }
  }
  const stamp=new T.CanvasTexture(paper);stamp.colorSpace=T.NoColorSpace;
  stamp.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const spray=new T.MeshStandardMaterial({vertexColors:true,alphaMap:stamp,alphaTest:.38,alphaToCoverage:true,roughness:.98,side:T.DoubleSide});
  spray.onBeforeCompile=leaf.onBeforeCompile;
  const tile=document.createElement('canvas');tile.width=tile.height=192;
  const brush=tile.getContext('2d'),brushRand=rng(1409);
  brush.fillStyle='#a5aa96';brush.fillRect(0,0,192,192);
  // Seamless grouped brush marks, painted as pairs of leaves on short stems.
  for(let j=0;j<205;j++){
    const ox=brushRand()*192,oy=brushRand()*192,a=brushRand()*Math.PI*2,light=brushRand();
    for(let k=0;k<5;k++){
      const turn=a+(k%2?-.68:.79),len=5+brushRand()*8;
      const x=ox+Math.cos(a)*k*2.5,y=oy+Math.sin(a)*k*2.5;
      const gray=Math.round(141+light*78+brushRand()*24);
      for(const sx of [-192,0,192])for(const sy of [-192,0,192]){
        const X=x+sx,Y=y+sy;if(X<-16||X>207||Y<-16||Y>207)continue;
        brush.save();brush.translate(X,Y);brush.rotate(turn);
        brush.fillStyle='rgb('+gray+','+gray+','+(gray-5)+')';
        brush.beginPath();brush.moveTo(0,0);brush.quadraticCurveTo(len*.41,-len*.36,len,0);
        brush.quadraticCurveTo(len*.54,len*.28,0,0);brush.fill();
        brush.restore();
      }
    }
  }
  const crownMap=new T.CanvasTexture(tile);crownMap.wrapS=crownMap.wrapT=T.RepeatWrapping;crownMap.colorSpace=T.SRGBColorSpace;
  crownMap.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const crown=new T.MeshLambertMaterial({vertexColors:true,map:crownMap,side:T.DoubleSide});crown.onBeforeCompile=leaf.onBeforeCompile;
  // A narrow, feathered cutaway along the view ray keeps the traveller readable behind architecture.
  const heroCenter={value:new T.Vector3(0,1,0)};
  for(const material of [matte,metal,leaf,crown,spray]){
    const wind=material.onBeforeCompile.bind(material);
    material.onBeforeCompile=(shader,renderer)=>{
      wind(shader,renderer);shader.uniforms.heroCenter=heroCenter;
      shader.vertexShader='varying vec3 sceneP;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n sceneP=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader='varying vec3 sceneP; uniform vec3 heroCenter;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
        vec3 viewRay=normalize(vec3(10.8,22.8,15.9));
        vec3 sep=sceneP-heroCenter;float front=dot(sep,viewRay);
        float span=length(sep-viewRay*front);
        if(front>.48 && span<.94){
          float mask=smoothstep(.58,.94,span);
          float pattern=fract(dot(mod(floor(gl_FragCoord.xy),vec2(4.)),vec2(.5,.3125)));
          if(mask<pattern+.03125)discard;
        }`);
    };
    material.customProgramCacheKey=()=>material.type+'-traveller-v2-'+(material===leaf||material===crown||material===spray?'wind':'fixed');
  }
  return {matte,metal,leaf,spray,crown,grain,leafTime,heroCenter};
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
      const mesh=new T.IcosahedronGeometry(1,1),p=mesh.attributes.position;
      for(let i=0;i<p.count;i++){
        const vx=p.getX(i),vy=p.getY(i),vz=p.getZ(i);
        const bump=1+.12*Math.sin(vx*4.5+vy*3.7+variant)*Math.cos(vz*4.1-vx*1.8)+.06*Math.cos(vy*7.5+variant*2);
        p.setXYZ(i,vx*bump,vy*bump,vz*bump);
      }
      // Preserve broad shading across uneven lobes while the printed leaf texture supplies fine detail.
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
