// A small orthographic character rasterizer for browsers without a GPU. It
// reads the same posed skin, UVs and wardrobe meshes as the WebGL renderer.
// Reuse the sprite between animation samples; landscape rendering is separate.
import * as T from 'three';
const texels=new WeakMap(),frameCache=new WeakMap();
const vertex=new T.Vector3(),matrix=new T.Matrix4(),inverse=new T.Matrix4();
const toByte=x=>Math.max(0, Math.min(255,Math.round(x*255)));
function readTexture(texture){
  if(!texture?.image)return null;
  if(texels.has(texture))return texels.get(texture);
  const image=texture.image,c=document.createElement('canvas');c.width=image.width;c.height=image.height;
  const cx=c.getContext('2d',{willReadFrequently:true});cx.drawImage(image,0,0);
  const map={data:cx.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height};
  texels.set(texture,map);return map;
}
function collect(root){
  const records=[];
  root.traverseVisible(mesh=>{
    if(!mesh.isMesh)return;
    const g=mesh.geometry,attr=g.attributes.position,uv=g.attributes.uv;
    if(!attr||!mesh.material)return;
    const types=Array.isArray(mesh.material)?mesh.material:[mesh.material];
    const materials=types.map(m=>{
      const c=m.color.clone().convertLinearToSRGB();
      return {r:c.r,g:c.g,b:c.b,map:readTexture(m.map),double:m.side===T.DoubleSide};
    });
    let colors=null;
    if(g.attributes.color && types.some(material=>material.vertexColors)){
      colors=new Uint8Array(attr.count*3);
      const shade=new T.Color();
      for(let i=0;i<attr.count;i++){
        shade.fromBufferAttribute(g.attributes.color,i).convertLinearToSRGB();
        colors.set([toByte(shade.r),toByte(shade.g),toByte(shade.b)],i*3);
      }
    }
    const groups=g.groups?.length&&Array.isArray(mesh.material)?g.groups:[{start:0,count:g.index?.count||attr.count,materialIndex:0}];
    let uvs=null;if(uv){uvs=new Float32Array(attr.count*2);for(let i=0;i<attr.count;i++){uvs[i*2]=uv.getX(i);uvs[i*2+1]=uv.getY(i);}}
    records.push({mesh,attr,colors,uvs,idx:g.index?.array,groups,materials,xy:new Float32Array(attr.count*3)});
  });
  return records;
}
const install=()=>({canvas:document.createElement('canvas'),records:null,lastKey:null,depth:null,pixels:null});
export function characterFrame(root,{size=100,angle=0,pitch=.875,span=2.4,center=.98,key=''}={}){
  let data=frameCache.get(root);
  if(!data){data=install();frameCache.set(root,data);}
  const equipment=root.userData.weaponPose?.weapon??root.userData.fieldTool?.id;
  if(equipment!==data.equipment){data.equipment=equipment;data.records=null;data.lastKey=null;}
  if(key&&key===data.lastKey)return data.canvas;
  const canvas=data.canvas,ctx=canvas.getContext('2d');
  if(!data.depth||canvas.width!==size){canvas.width=canvas.height=size;data.depth=new Float32Array(size*size);data.pixels=ctx.createImageData(size,size);}
  if(!data.records)data.records=collect(root);
  const output=data.pixels.data,depth=data.depth;output.fill(0);depth.fill(-Infinity);
  // updateMatrixWorld runs SkinnedMesh’s attached-bind update, matching the WebGL render pass.
  root.updateMatrixWorld(true);inverse.copy(root.matrixWorld).invert();
  const cs=Math.cos(angle),sn=Math.sin(angle),sp=Math.sin(pitch),cp=Math.cos(pitch),scale=size/span;
  // Directional studio light remains fixed to the camera for turntable previews.
  const sunX=-.50,sunY=.57,sunZ=.65;
  for(const record of data.records){
    const {mesh,attr,idx,xy,uvs}=record;matrix.multiplyMatrices(inverse,mesh.matrixWorld);
    for(let i=0;i<attr.count;i++){
      vertex.fromBufferAttribute(attr,i);if(mesh.isSkinnedMesh)mesh.applyBoneTransform(i,vertex);vertex.applyMatrix4(matrix);
      const horizontal=vertex.x*cs-vertex.z*sn,away=vertex.x*sn+vertex.z*cs;
      xy[i*3]=size*.5+horizontal*scale;xy[i*3+1]=size*.5-((vertex.y-center)*cp-away*sp)*scale;
      xy[i*3+2]=away*cp+(vertex.y-center)*sp;
    }
    for(const group of record.groups){
      const m=record.materials[group.materialIndex||0],map=m.map;
      for(let j=group.start;j<group.start+group.count;j+=3){
        const i0=idx?idx[j]:j,i1=idx?idx[j+1]:j+1,i2=idx?idx[j+2]:j+2;
        const a=3*i0,b=3*i1,c=3*i2,ax=xy[a],ay=xy[a+1],az=xy[a+2],bx=xy[b],by=xy[b+1],bz=xy[b+2],cx=xy[c],cy=xy[c+1],cz=xy[c+2];
        const ex=bx-ax,ey=by-ay,fx=cx-ax,fy=cy-ay,area=ex*fy-ey*fx;
        if(Math.abs(area)<.02||(!m.double&&area>0))continue;
        const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(size-1,Math.ceil(Math.max(ax,bx,cx)));
        const y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(size-1,Math.ceil(Math.max(ay,by,cy)));
        if(x1<x0||y1<y0)continue;
        const ez=(bz-az)*scale,fz=(cz-az)*scale;
        const nx=-ey*fz+ez*fy,ny=ez*fx-ex*fz,nz=-area;
        const dot=(nx*sunX+ny*sunY+nz*sunZ)/Math.max(.001,Math.hypot(nx,ny,nz))*(area<0?1:-1);
        const light=.79+.32*Math.max(-.30,dot),lr=m.r*light*1.045,lg=m.g*light*1.016,lb=m.b*light*.98;
        const color=record.colors;
        const rr=toByte(color?lr*color[a]/255:lr),gg=toByte(color?lg*color[a+1]/255:lg),bb=toByte(color?lb*color[a+2]/255:lb),invArea=1/area;
        const uv0=2*i0,uv1=2*i1,uv2=2*i2;
        const u0=uvs?.[uv0]||0,v0=uvs?.[uv0+1]||0,du1=(uvs?.[uv1]||0)-u0,dv1=(uvs?.[uv1+1]||0)-v0,du2=(uvs?.[uv2]||0)-u0,dv2=(uvs?.[uv2+1]||0)-v0;
        for(let y=y0;y<=y1;y++){
          const dy=y+.5-ay;
          for(let x=x0;x<=x1;x++){
            const dx=x+.5-ax,wb=(dx*fy-dy*fx)*invArea,wc=(dy*ex-dx*ey)*invArea;
            if(wb<-.0001||wc<-.0001||wb+wc>1.0001)continue;
            const z=az+(bz-az)*wb+(cz-az)*wc,cell=y*size+x;
            if(z<depth[cell])continue;
            const px=cell*4;
            if(map){
              const u=u0+du1*wb+du2*wc,v=v0+dv1*wb+dv2*wc;
              const tx=Math.min(map.w-1,Math.max(0,Math.floor(u*map.w))),ty=Math.min(map.h-1,Math.max(0,Math.floor(v*map.h))),p=(ty*map.w+tx)*4;
              if(map.data[p+3]<90)continue;
              output[px]=map.data[p]*lr;output[px+1]=map.data[p+1]*lg;output[px+2]=map.data[p+2]*lb;
            }else{output[px]=rr;output[px+1]=gg;output[px+2]=bb;}
            output[px+3]=255;depth[cell]=z;
          }
        }
      }
    }
  }
  ctx.putImageData(data.pixels,0,0);data.lastKey=key;return canvas;
}
