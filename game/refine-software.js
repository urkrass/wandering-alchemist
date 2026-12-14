// Orthographic fallback for the workbench. Keep the same animated meshes on
// devices without WebGL, including instanced grains and translucent vessels.
import {BackSide,FrontSide,Color,Matrix4,Vector3} from 'three';

const srgb=new Uint8Array(4097);
for(let i=0;i<srgb.length;i++){
  const v=i/4096;
  srgb[i]=Math.round(255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055));
}
const byte=v=>srgb[Math.min(4096,Math.max(0,Math.round(v*4096)))];
const backToFront=(a,b)=>a.z-b.z;

export function createSoftware(canvas){
  const ctx=canvas.getContext('2d');
  const view=new Matrix4(),instance=new Matrix4(),sun=new Vector3();
  const tint=new Color(),ink=new Color();
  let image,depth,vertices=new Float32Array(0);
  let width,height,scaleX,scaleY,originX,originY;
  const pool=[],glass=[];

  function paint(ax,ay,az,bx,by,bz,cx,cy,cz,r,g,b,alpha){
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5));
    const x1=Math.min(width-1,Math.floor(Math.max(ax,bx,cx)-.5));
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5));
    const y1=Math.min(height-1,Math.floor(Math.max(ay,by,cy)-.5));
    if(x1<x0||y1<y0)return;
    const ex=bx-ax,ey=by-ay,fx=cx-ax,fy=cy-ay,inv=1/(ex*fy-ey*fx);
    const pixels=image.data;
    for(let y=y0;y<=y1;y++){
      const dy=y+.5-ay;
      for(let x=x0;x<=x1;x++){
        const dx=x+.5-ax,wb=(dx*fy-dy*fx)*inv,wc=(ex*dy-ey*dx)*inv;
        if(wb<-.00001||wc<-.00001||wb+wc>1.00001)continue;
        const z=az+(bz-az)*wb+(cz-az)*wc,cell=y*width+x;
        if(z<depth[cell])continue;
        const i=cell*4;
        if(alpha>=1){
          depth[cell]=z;
          pixels[i]=r;pixels[i+1]=g;pixels[i+2]=b;pixels[i+3]=255;
        }else{
          // Source-over in non-premultiplied ImageData, preserving the
          // transparent gaps where the wooden tabletop shows through.
          const behind=pixels[i+3]/255*(1-alpha),total=alpha+behind;
          pixels[i]=(r*alpha+pixels[i]*behind)/total;
          pixels[i+1]=(g*alpha+pixels[i+1]*behind)/total;
          pixels[i+2]=(b*alpha+pixels[i+2]*behind)/total;
          pixels[i+3]=total*255;
        }
      }
    }
  }

  function drawFaces(geometry,material,first,end){
    if(!material?.visible||material.opacity<=0)return;
    const pane=material.transparent&&material.isShaderMaterial;
    if(!material.color&&!pane)return;
    const index=geometry.index?.array,colors=material.vertexColors&&geometry.attributes.color;
    const opacity=material.transparent?material.opacity:1;
    const p=vertices;
    if(!pane)tint.copy(material.color).multiply(ink);
    for(let i=first;i+2<end;i+=3){
      const a=3*(index?index[i]:i),b=3*(index?index[i+1]:i+1),c=3*(index?index[i+2]:i+2);
      const ax=p[a],ay=p[a+1],az=p[a+2],bx=p[b],by=p[b+1],bz=p[b+2],cx=p[c],cy=p[c+1],cz=p[c+2];
      const ex=bx-ax,ey=by-ay,fx=cx-ax,fy=cy-ay,area=ex*fy-ey*fx;
      if(Math.abs(area)<.02||(area>0?material.side===FrontSide:material.side===BackSide))continue;
      const ez=(bz-az)*scaleX,fz=(cz-az)*scaleX;
      const nx=ez*fy-ey*fz,ny=ez*fx-ex*fz,nz=-area;
      const normal=(area<0?1:-1)/Math.sqrt(nx*nx+ny*ny+nz*nz);
      const diffuse=(nx*sun.x+ny*sun.y+nz*sun.z)*normal;
      const light=material.isMeshBasicMaterial?1:.52+.76*Math.max(0,diffuse)+.14*ny*normal;
      let alpha=opacity,r,g,blue;
      if(pane){
        // Approximate the vessels' custom glass shader per facet.
        const edge=(1-normal*nz)**2;
        const shine=Math.max(0,1-Math.abs(normal*nx+.61)*7, .7-Math.abs(normal*nx-.78)*12);
        r=byte(.62-.558*edge+.38*shine);
        g=byte(.88-.67*edge+.09*shine);
        blue=byte(.92-.71*edge);
        alpha*=Math.min(.94,.14+edge*.7+shine*.52);
      }else{
        const glint=opacity<1&&material.isMeshStandardMaterial ? .24*(1-normal*nz)**3 : 0;
        r=byte(light*tint.r*(colors?colors.getX(a/3):1)+glint);
        g=byte(light*tint.g*(colors?colors.getY(a/3):1)+glint);
        blue=byte(light*tint.b*(colors?colors.getZ(a/3):1)+glint);
      }
      if(alpha>=1)paint(ax,ay,az,bx,by,bz,cx,cy,cz,r,g,blue,1);
      else{
        // Sort translucent faces independently of their parent objects.
        // The opaque pass still occludes liquid seen behind a solid rim.
        const j=glass.length,face=pool[j]??={};
        face.ax=ax;face.ay=ay;face.az=az;face.bx=bx;face.by=by;face.bz=bz;
        face.cx=cx;face.cy=cy;face.cz=cz;face.z=az+bz+cz;
        face.r=r;face.g=g;face.b=blue;face.alpha=alpha;
        glass.push(face);
      }
    }
  }

  function render(group,camera){
    width=canvas.width;height=canvas.height;
    if(!width||!height)return;
    if(!image||image.width!==width||image.height!==height){
      image=ctx.createImageData(width,height);
      depth=new Float32Array(width*height);
    }
    image.data.fill(0);depth.fill(-Infinity);glass.length=0;
    group.updateWorldMatrix(true,true);
    camera.updateWorldMatrix(true,false);
    const projection=camera.projectionMatrix.elements;
    scaleX=width*.5*projection[0];scaleY=height*.5*projection[5];
    originX=width*.5*(1+projection[12]);originY=height*.5*(1-projection[13]);
    sun.set(-3,6,4).transformDirection(camera.matrixWorldInverse);
    group.traverseVisible(mesh=>{
      if(!mesh.isMesh)return;
      const geo=mesh.geometry,pos=geo.attributes.position;
      if(!pos)return;
      const end=Math.min(geo.index?.count??pos.count,geo.drawRange.start+geo.drawRange.count);
      if(vertices.length<3*pos.count)vertices=new Float32Array(3*pos.count);
      const count=mesh.isInstancedMesh?mesh.count:1;
      for(let n=0;n<count;n++){
        view.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld);
        ink.set(0xffffff);
        if(mesh.isInstancedMesh){
          mesh.getMatrixAt(n,instance);view.multiply(instance);
          if(mesh.instanceColor)mesh.getColorAt(n,ink);
        }
        const m=view.elements;
        for(let i=0;i<pos.count;i++){
          const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
          vertices[3*i]=originX+scaleX*(m[0]*x+m[4]*y+m[8]*z+m[12]);
          vertices[3*i+1]=originY-scaleY*(m[1]*x+m[5]*y+m[9]*z+m[13]);
          vertices[3*i+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
        }
        if(Array.isArray(mesh.material)){
          for(const part of geo.groups)drawFaces(geo,mesh.material[part.materialIndex],
            Math.max(part.start,geo.drawRange.start),Math.min(end,part.start+part.count));
        }else drawFaces(geo,mesh.material,geo.drawRange.start,end);
      }
    });
    glass.sort(backToFront);
    for(const f of glass)paint(f.ax,f.ay,f.az,f.bx,f.by,f.bz,f.cx,f.cy,f.cz,f.r,f.g,f.b,f.alpha);
    ctx.putImageData(image,0,0);
  }
  return {render,dispose(){pool.length=glass.length=0;image=depth=null;vertices=new Float32Array(0);}};
}
