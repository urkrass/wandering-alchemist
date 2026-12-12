import {canWalk} from '../shared/terrain.js';

const step=.55, limit=Math.ceil(26/step), scale=limit*2+1;
const index=(i,j)=>(j+limit)*scale+i+limit;
const decode=key=>({x:((key%scale)-limit)*step,z:(Math.floor(key/scale)-limit)*step});
const directions=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
// Grid edges sample static terrain. Cache each direction separately so its
// samples and endpoint keep the same checks as the original search.
const openEdge=1,blockedEdge=2;
const gridEdges=new Uint8Array(scale*scale*directions.length);

export function clearSegment(x,z,xx,zz,spacing=.17) {
  const samples=Math.max(1,Math.ceil(Math.hypot(xx-x,zz-z)/spacing));
  for(let i=1;i<=samples;i++){
    if(!canWalk(x+(xx-x)*i/samples,z+(zz-z)*i/samples))return false;
  }
  return true;
}
// A route may be replayed in different-sized steps by the renderer and the
// room. Test a narrow corridor around its centreline when shortening grid paths
// so a long shortcut cannot just graze the corner of a bench between samples.
function clearRouteSegment(x,z,xx,zz) {
  const dx=xx-x,dz=zz-z,length=Math.hypot(dx,dz);
  if(length===0)return canWalk(xx,zz);
  const samples=Math.ceil(length/.075),sideX=-dz*.05/length,sideZ=dx*.05/length;
  for(let n=1;n<=samples;n++){
    const t=n/samples,cx=x+dx*t,cz=z+dz*t;
    if(!canWalk(cx,cz))return false;
    if(n<samples&&(!canWalk(cx+sideX,cz+sideZ)||!canWalk(cx-sideX,cz-sideZ)))return false;
  }
  return true;
}
function edgeOpen(i,j,direction){
  const edge=index(i,j)*directions.length+direction;
  if(!gridEdges[edge]){
    const [di,dj]=directions[direction];
    gridEdges[edge]=clearRouteSegment(i*step,j*step,(i+di)*step,(j+dj)*step)?openEdge:blockedEdge;
  }
  return gridEdges[edge]===openEdge;
}
function nearestGrid(x,z,from) {
  const ix=Math.round(x/step), iz=Math.round(z/step);
  let best=null, distance=Infinity;
  for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){
    const i=ix+dx,j=iz+dz,xx=i*step,zz=j*step;
    if(Math.abs(i)>limit||Math.abs(j)>limit||!canWalk(xx,zz))continue;
    const d=Math.hypot(xx-x,zz-z);
    if(d>=distance||from&&!clearRouteSegment(x,z,xx,zz))continue;
    // A grid point between two walls can be walkable yet have no way out.
    if(!directions.some((_,dir)=>edgeOpen(i,j,dir)))continue;
    best=index(i,j);distance=d;
  }
  return best;
}
// A player can walk into alleys narrower than a grid cell. Only in those
// alleys, try one short turn to reach a usable cell. Test this first leg at
// 1 cm intervals because the usual 5 cm extra margin may not fit by a wall.
function gridAccess(x,z) {
  if(!canWalk(x,z))return {grid:null};
  const grid=nearestGrid(x,z,true);
  if(grid!==null)return {grid};
  for(let radius=step/2;radius<=step*4;radius+=step/2){
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12,px=x+Math.cos(a)*radius,pz=z+Math.sin(a)*radius;
      if(!clearSegment(x,z,px,pz,.01))continue;
      const candidate=nearestGrid(px,pz,true);
      if(candidate!==null)return {grid:candidate,corner:{x:px,z:pz}};
    }
  }
  return {grid:null};
}
export function pathTo(x,z,xx,zz) {
  if(![x,z,xx,zz].every(Number.isFinite))return [];
  if(clearRouteSegment(x,z,xx,zz))return [{x:xx,z:zz}];
  const {grid:start,corner:first}=gridAccess(x,z);
  const {grid:goal,corner:last}=gridAccess(xx,zz);
  const end=goal??nearestGrid(xx,zz,false);
  if(start===null||end===null)return [];
  const queue=[start],prev=new Map([[start,null]]);
  for(let head=0;head<queue.length && !prev.has(end);head++){
    const at=queue[head],i=at%scale-limit,j=Math.floor(at/scale)-limit;
    for(let direction=0;direction<directions.length;direction++){
      const [di,dj]=directions[direction];
      const ni=i+di,nj=j+dj,key=index(ni,nj);
      if(Math.abs(ni)>limit||Math.abs(nj)>limit||prev.has(key))continue;
      if(!edgeOpen(i,j,direction))continue;
      prev.set(key,at);queue.push(key);
    }
  }
  if(!prev.has(end))return [];
  const route=[];for(let key=end;key!==null;key=prev.get(key))route.unshift(decode(key));
  if(first)route.unshift(first);
  if(last)route.push(last);
  if(goal!==null)route.push({x:xx,z:zz});
  const smooth=[];let anchor={x,z};
  for(let i=0;i<route.length;){
    let next=i;
    while(next+1<route.length&&clearRouteSegment(anchor.x,anchor.z,route[next+1].x,route[next+1].z))next++;
    anchor=route[next];smooth.push(anchor);i=next+1;
  }
  return smooth;
}
