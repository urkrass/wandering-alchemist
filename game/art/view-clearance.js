import {HOUSES} from '../../shared/terrain.js';

const shop=HOUSES.find(h=>h.id==='perfumery');
const c=Math.cos(shop.r),s=Math.sin(shop.r);

// The interior is reachable through one gap in the front wall. A loaded
// indoor save has no previous position, so classify the floor itself too.
export function inPerfumery(x,z,wasInside=false){
  const dx=x-shop.x,dz=z-shop.z;
  const u=dx*c-dz*s,v=dx*s+dz*c,front=shop.d/2;
  if(Math.abs(u)>shop.w/2-.29 || v< -front+.57)return false;
  if(v<=front-.22)return true;
  return Math.abs(u-.52)<=.65 && v<front+(wasInside ? .12 : -.08);
}

// Projected metres. The clear area follows the hat and the boots, with a
// feathered edge so that nearby leaves and tiles return gradually.
export const reveal={width:1.98,above:3.45,below:1.72,inner:.36};
export const groundPlate=new URL('./plates/village-walk.webp',import.meta.url).href;

// A wider opening uphill joins the visible path behind a roof. The front
// edge stops just below the feet. Use the same silhouette on both GPUs.
export const revealShader=`
  float clearance(vec2 delta){
    float dy=delta.y/(delta.y>0. ? ${reveal.above} : ${reveal.below});
    float dx=delta.x/(${reveal.width}*(1.+.22*dy));
    return 1.-smoothstep(${reveal.inner},1.,length(vec2(dx,dy)));
  }
`;
