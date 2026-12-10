import {RIVER} from '../../shared/terrain.js';

export const riverLevel=-.24;
export const riverHalfWidth=2.35;
const bankNormals=RIVER.map((point,i)=>{
  const a=RIVER[Math.max(0,i-1)], b=RIVER[Math.min(RIVER.length-1,i+1)];
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  return {x:-dz/length,z:dx/length};
});
const segments=[];
let distance=0;
for(let i=1;i<RIVER.length;i++){
  const [x,z]=RIVER[i-1], [endX,endZ]=RIVER[i];
  const dx=endX-x,dz=endZ-z,length=Math.hypot(dx,dz);
  segments.push({x,z,dx,dz,length,start:distance,end:distance+length,
    normal:bankNormals[i-1],next:bankNormals[i]});
  distance+=length;
}
export const riverLength=distance;

// Blend the cross-stream direction into the next bend to keep bank marks continuous.
export function riverPoint(along,across,out){
  const s=segments.find(segment=>along<=segment.end)||segments.at(-1);
  const t=(along-s.start)/s.length;
  const nx=s.normal.x+(s.next.x-s.normal.x)*t;
  const nz=s.normal.z+(s.next.z-s.normal.z)*t;
  out.x=s.x+s.dx*t+nx*across;
  out.z=s.z+s.dz*t+nz*across;
  return out;
}
