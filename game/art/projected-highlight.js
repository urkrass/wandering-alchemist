import * as T from 'three';
import {highlightTint} from './interaction-highlight.js';

const point=new T.Vector3();
const resolution=54;

// Project the prop's real triangles into the same fixed camera that drew the
// village plate. The small mask stays aligned when the live camera pans.
export function projectedHighlight(model,plate,depthAt){
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  const width=Math.round(2*plate.halfWidth*resolution),height=Math.round(2*plate.halfHeight*resolution);
  const meshes=model.children.map(mesh=>{
    const {position}=mesh.geometry.attributes,points=new Float32Array(position.count*3);
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i).project(plate.camera);
      const p=i*3;
      points[p]=(point.x+1)*width*.5;
      points[p+1]=(1-point.y)*height*.5;
      points[p+2]=(point.z+1)*.5;
      left=Math.min(left,Math.floor(points[p]));
      top=Math.min(top,Math.floor(points[p+1]));
      right=Math.max(right,Math.ceil(points[p]));
      bottom=Math.max(bottom,Math.ceil(points[p+1]));
    }
    return {points,index:mesh.geometry.index.array};
  });
  const mask=document.createElement('canvas');
  mask.width=Math.max(1,right-left);
  mask.height=Math.max(1,bottom-top);
  const brush=mask.getContext('2d'),pixels=brush.createImageData(mask.width,mask.height);
  const {r,g,b}=new T.Color(highlightTint).convertLinearToSRGB();
  for(const {points,index} of meshes){
    for(let i=0;i<index.length;i+=3){
      const a=index[i]*3,bx=index[i+1]*3,cx=index[i+2]*3;
      const x0=points[a],y0=points[a+1],z0=points[a+2];
      const u=points[bx]-x0,v=points[bx+1]-y0,s=points[cx]-x0,t=points[cx+1]-y0;
      const det=u*t-v*s;
      if(Math.abs(det)<.01)continue;
      const xStart=Math.floor(x0+Math.min(0,u,s)),xEnd=Math.ceil(x0+Math.max(0,u,s));
      const yStart=Math.floor(y0+Math.min(0,v,t)),yEnd=Math.ceil(y0+Math.max(0,v,t));
      for(let y=yStart;y<yEnd;y++)for(let x=xStart;x<xEnd;x++){
        const dx=x+.5-x0,dy=y+.5-y0;
        const e=(dx*t-dy*s)/det,f=(dy*u-dx*v)/det;
        if(e<0||f<0||e+f>1)continue;
        const z=z0+(points[bx+2]-z0)*e+(points[cx+2]-z0)*f;
        if(depthAt(plate,(x+.5)/width,(y+.5)/height)<z-.00065)continue;
        const i=((y-top)*mask.width+x-left)*4;
        pixels.data[i]=r*255;pixels.data[i+1]=g*255;pixels.data[i+2]=b*255;pixels.data[i+3]=255;
      }
    }
  }
  brush.putImageData(pixels,0,0);
  return {mask,u:left/width,v:top/height,uw:mask.width/width,vh:mask.height/height};
}
