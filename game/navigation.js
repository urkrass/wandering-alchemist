import {canWalk} from '../shared/terrain.js';

const step=.55, limit=32, scale=limit*2+1;
const index=(i,j)=>(j+limit)*scale+i+limit;
const decode=key=>({x:((key%scale)-limit)*step,z:(Math.floor(key/scale)-limit)*step});
const directions=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];

export function clearSegment(x,z,xx,zz) {
  const samples=Math.max(1,Math.ceil(Math.hypot(xx-x,zz-z)/.17));
  for(let i=1;i<=samples;i++){
    if(!canWalk(x+(xx-x)*i/samples,z+(zz-z)*i/samples))return false;
  }
  return true;
}
function nearestGrid(x,z,from) {
  const ix=Math.round(x/step), iz=Math.round(z/step);
  let best=null, distance=Infinity;
  for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){
    const i=ix+dx,j=iz+dz,xx=i*step,zz=j*step;
    if(Math.abs(i)>limit||Math.abs(j)>limit||!canWalk(xx,zz))continue;
    const d=Math.hypot(xx-x,zz-z);
    if(d<distance && (!from||clearSegment(x,z,xx,zz))){best=index(i,j);distance=d;}
  }
  return best;
}
export function pathTo(x,z,xx,zz) {
  if(![x,z,xx,zz].every(Number.isFinite))return [];
  if(clearSegment(x,z,xx,zz))return [{x:xx,z:zz}];
  const start=nearestGrid(x,z,true),end=nearestGrid(xx,zz,false);
  if(start===null||end===null)return [];
  const queue=[start],prev=new Map([[start,null]]);
  for(let head=0;head<queue.length && !prev.has(end);head++){
    const at=queue[head],i=at%scale-limit,j=Math.floor(at/scale)-limit;
    for(const [di,dj] of directions){
      const ni=i+di,nj=j+dj,key=index(ni,nj);
      if(Math.abs(ni)>limit||Math.abs(nj)>limit||prev.has(key))continue;
      if(!clearSegment(i*step,j*step,ni*step,nj*step))continue;
      prev.set(key,at);queue.push(key);
    }
  }
  if(!prev.has(end))return [];
  const route=[];for(let key=end;key!==null;key=prev.get(key))route.unshift(decode(key));
  if(clearSegment(route.at(-1).x,route.at(-1).z,xx,zz))route.push({x:xx,z:zz});
  const smooth=[];let anchor={x,z};
  for(let i=0;i<route.length;){
    let next=i;
    while(next+1<route.length&&clearSegment(anchor.x,anchor.z,route[next+1].x,route[next+1].z))next++;
    anchor=route[next];smooth.push(anchor);i=next+1;
  }
  return smooth;
}
