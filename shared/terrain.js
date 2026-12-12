import {mineBlocked} from './mine-footprint.js';
import {forestBlocked} from './forest-footprint.js';
import {bridges} from './ground.js';
// Shared village plan in metres. Buildings face local +Z. No renderer dependency.
import {villageFurnitureAt} from './alchemy-sites.js';
export const HOUSES = [
  {id:'perfumery',x:-9.2,z:-1.8,w:6.9,d:4.0,h:3.55,r:0.07,palette:'rose'},
  {id:'dyer',x:8.6,z:1.0,w:4.8,d:4.8,h:3.85,r:-.13,palette:'lichen'},
  {id:'baker',x:0.9,z:-7.6,w:4.45,d:3.9,h:3.55,r:.07,palette:'ochre'},
  {id:'arcade',x:-10,z:11.1,w:4.1,d:3.9,h:3.2,r:-.38,palette:'ochre'},
  {id:'lodging',x:12.8,z:12.6,w:5.0,d:4.1,h:3.75,r:-.58,palette:'rose'},
  {id:'lookout',x:15.4,z:-15,w:4.3,d:4.0,h:4.4,r:-.27,palette:'ivory'},
  {id:'northmill',x:-16,z:-16.45,w:4.3,d:3.6,h:3.75,r:.26,palette:'rose'},
  {id:'cottage',x:-19.9,z:-1.9,w:4.8,d:4.7,h:3.3,r:.29,palette:'ivory'},
  {id:'inn',x:5.98,z:20.4,w:4.9,d:4.3,h:3.3,r:-.34,palette:'lichen'},
  {id:'stable',x:21.3,z:2.2,w:5.1,d:4.4,h:3.15,r:-.13,palette:'ochre'},
  {id:'southmill',x:-5.6,z:22.45,w:4.7,d:4.2,h:4,r:.1,palette:'rose'},
  {id:'woodland',x:4.3,z:-20,w:3.8,d:3.6,h:3,r:.08,palette:'lichen'}
];
export const RIVER = [[-40,-10],[-27,-7],[-22,-7.8],[-18,-8.8],[-14,-9.9],[-11,-10.4],[-8.7,-11.0],[-7.35,-13.4],[-7.46,-16.2],[-6.57,-19.9],[-4.3,-23.5],[-3,-30],[2,-39]];
export const TREES = [
  [-4.65,-13.75,1.45,'cedar'],[-2.41,3.45,1.07,'plane'],[5.35,12.57,.87,'plane'],
  [-14,5.7,1.04,'plane'],[11.33,-6.68,.95,'olive'],[6.3,-10.65,.83,'cypress'],
  [5.5,-14.55,.63,'cypress'],[14.8,-6.2,.94,'cypress'],[12,-3.45,.8,'olive'],
  [-5.7,-7.10,.84,'willow'],[-13.17,-5.12,.8,'willow'],[-15.5,12.8,.95,'olive'],
  [-16.4,10.68,.99,'cypress'],[-14,18.6,.87,'plane'],[3.6,14.55,.8,'olive'],
  [8.4,17.22,1.13,'cypress'],[17.1,8.2,1.05,'olive'],[16.48,2.6,1.1,'cypress'],
  [6.8,-16,1.08,'olive'],[-2.1,-17.74,.8,'cypress'],[-13.8,-18.9,.86,'cypress']
];
export function riverAt(x,z){
  let result=Infinity;
  for(let i=1;i<RIVER.length;i++){
    const a=RIVER[i-1],b=RIVER[i],dx=b[0]-a[0],dz=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
    result=Math.min(result,Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz));
  }
  return result;
}
export function nearBridge(x,z){
  return (Math.abs(x+15.1)<1.0 && z< -6.6 && z> -12.4) || (Math.abs(z+16)<.9 && x< -4.6 && x> -10.4);
}
const riverWalkClearance=1.86;
const riverWalkSegments=RIVER.slice(1).map(([endX,endZ],i)=>{
  const [x,z]=RIVER[i],dx=endX-x,dz=endZ-z;
  const margin=riverWalkClearance+1e-9;
  return {x,z,dx,dz,lengthSquared:dx*dx+dz*dz,
    minX:Math.min(x,endX)-margin,maxX:Math.max(x,endX)+margin,
    minZ:Math.min(z,endZ)-margin,maxZ:Math.max(z,endZ)+margin};
});
function insideRiverWalkClearance(x,z){
  // The padding only rejects distant segments. The river distance test still
  // decides walkability at the edge, including between bends.
  for(const segment of riverWalkSegments){
    if(x<segment.minX||x>segment.maxX||z<segment.minZ||z>segment.maxZ)continue;
    const offsetX=x-segment.x,offsetZ=z-segment.z;
    const {dx,dz,lengthSquared}=segment;
    const t=Math.max(0,Math.min(1,(offsetX*dx+offsetZ*dz)/lengthSquared));
    if(Math.hypot(offsetX-t*dx,offsetZ-t*dz)<riverWalkClearance)return true;
  }
  return false;
}
// Half-width and half-depth include the actor's clearance. Dock planks and both bridges are traversable.
export const gatePosts=[[-1.8,13.1],[2.1,12.62],[7.15,8.2]];
export const streetLamps=[[-4.45,5.1],[4.26,-3.63]];
export const shopBoards=[[-5.45,.44,.25],[9.85,4.47,-.18]];
// Keep each run continuous in the drawing and the route planner. Gaps between
// runs remain open. The adjoining flower beds are deliberately walkable.
export const gardenWalls=[
  [-10.68,8.43,-9.48,7.91],[-7.19,7.12,-6.68,9.05],
  [2.30,9.47,3.60,11.90],[3.60,11.90,2.96,12.85],
  [14.2,-10.03,16.30,-9.90],[14.2,-10.03,15.19,-8.65],
  [-11.88,-4.46,-8.66,-4.89]
];
export const laundryPost={x:8.8335,z:9.19765,r:-.42};
const newStreetFixtures=[
  ...[...gatePosts,...streetLamps].map(([x,z])=>[x,z,.30,.30,0]),
  ...shopBoards.map(([x,z,r])=>[x,z-.10,.44,.37,r]),
  [laundryPost.x,laundryPost.z,.25,.25,laundryPost.r],
  ...gardenWalls.map(([ax,az,bx,bz])=>[
    (ax+bx)/2,(az+bz)/2,.46,Math.hypot(bx-ax,bz-az)/2+.20,Math.atan2(bx-ax,bz-az)
  ]),
  ...bridges.flatMap(({x,z,r,span})=>[-.94,.94].map(u=>[
    x+Math.cos(r)*u,z-Math.sin(r)*u,.25,span*.47+.22,r
  ]))
];
const FIXTURES=[
  [7.05,4.36,1.62,.59,-.22],[-8.44,1.06,1.08,.49,.07],[-10.84,1.43,.81,.46,.07],
  [9.15,-9.12,2.12,1.04,-.19],[-3.82,-13,.86,.20,.28],
  [2.50,-2.16,.79,.29,-1.12],[-4.94,1.26,.79,.29,.33],[10.98,-5.26,.79,.29,-1.25],
  [-7.68,8.7,.54,.65,-.80]
];
// Cache static transforms for route searches. Old saves can check their own
// village layout against the very same river, boundaries and collision rules.
export function walkabilityFor(houses,trees,extraFixtures=[]){
  const fixtures=[...FIXTURES,...extraFixtures].map(([x,z,w,d,r])=>({x,z,w,d,cs:Math.cos(r),sn:Math.sin(r)}));
  const buildings=houses.map(h=>({...h,cs:Math.cos(h.r),sn:Math.sin(h.r)}));
  const trunks=trees.map(([x,z,scale])=>({x,z,r2:(.29*scale+.19)**2}));
  return (x,z)=>walkable(x,z,fixtures,buildings,trunks);
}
export const canWalk=walkabilityFor(HOUSES,TREES,newStreetFixtures);
function walkable(x,z,fixtures,buildings,trunks){
  if(!Number.isFinite(x)||!Number.isFinite(z))return false;
  const village=Math.abs(x)<=18&&Math.abs(z)<=18;
  const mine=x>=-26&&x<=-10&&z>=-26&&z<=-10;
  const meadow=x>=10&&x<=26&&z>=10&&z<=26;
  if(!village&&!mine&&!meadow)return false;
  if((mine&&mineBlocked(x,z))||(meadow&&forestBlocked(x,z)))return false;
  if(!nearBridge(x,z)&&insideRiverWalkClearance(x,z)) return false;
  if((x-1.1)**2+(z+1.57)**2 < 1.19**2)return false;
  if(villageFurnitureAt(x,z))return false;
  for(const f of fixtures){
    const {cs,sn,w,d}=f,dx=x-f.x,dz=z-f.z;
    if(Math.abs(dx*cs-dz*sn)<w&&Math.abs(dx*sn+dz*cs)<d)return false;
  }
  for(const h of buildings){
    const {cs,sn}=h,dx=x-h.x,dz=z-h.z;
    const lx=dx*cs-dz*sn,lz=dx*sn+dz*cs;
    if(Math.abs(lx)<h.w*.5+.2&&Math.abs(lz)<h.d*.5+.2){
      if(h.id!=='perfumery')return false;
      // Front doorway opens onto the shaded veranda. Stocked cabinets line the back wall.
      if(Math.abs(lx)>h.w*.5-.29||lz< -h.d*.5+.57)return false;
      if(lz>h.d*.5-.22&&Math.abs(lx-.52)>.65)return false;
    }
  }
  for(const t of trunks)if((x-t.x)**2+(z-t.z)**2<t.r2) return false;
  return true;
}
