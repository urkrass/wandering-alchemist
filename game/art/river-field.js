import {BufferGeometry,Float32BufferAttribute} from 'three';
import {RIVER,riverAt} from '../../shared/terrain.js';
import {riverHalfWidth,riverLength,riverLevel,riverPoint} from './river.js';
import {riverbankStones} from './river-bank.js';

// Along-stream metres increase upstream, matching the original river coordinates.
// Reach values interpolate from the fast western shoal to the ferry pool, bend
// and north crossing, then ease out into the sheltered upstream fringe.
const reaches=[
  [0,.92,.11,.10], [13,1.00,.15,.12], [19,1.15,.19,.12],
  [23.4,1.36,.41,.14], [25.6,1.17,.24,.19], [29.5,.76,.10,.36],
  [34.6,1.57,.53,.20], [37.5,1.03,.22,.30], [41.7,.82,.13,.40],
  [46,1.17,.25,.20], [53,.97,.16,.24], [riverLength,.85,.10,.27]
];

export function riverBedHeight(x,z){
  const distance=riverAt(x,z);
  if(distance<1.06)return -.59;
  if(distance<2.16)return -.59*(1-(distance-1.06)/1.10);
  const edge=Math.max(0,Math.max(Math.abs(x),Math.abs(z))-19);
  return edge*.115*(.7+.3*Math.sin(x*.32+z*.14));
}

// Both groups sit in the unwalkable bed between crossings. Their render shapes
// and flow masks use these same positions and radii.
export const riverStones=[
  [22.80,.43,.51,.35,.36,.60], [23.62,-.47,.31,.22,.24,-.70],
  [33.45,-.52,.54,.39,.36,-.22], [34.48,.44,.31,.24,.25,1.10],
  [35.26,-.66,.27,.21,.23,-.50]
].map(([along,across,rx,ry,rz,yaw])=>({
  ...riverPoint(along,across,{}),y:riverLevel-ry*.39,rx,ry,rz,yaw,along,across
}));

function saturate(value){return Math.max(0,Math.min(value,1));}
function smooth(low,high,value){
  const t=saturate((value-low)/(high-low));
  return t*t*(3-2*t);
}
function mix(from,to,t){return from+(to-from)*t;}

// Binning is a one-time authoring/bake operation. The renderer samples adjacent
// river vertices, and the Canvas fallback only checks stones near a stream sample.
const inWater=stone=>stone.y+stone.ry>riverLevel+.03&&stone.y-stone.ry<riverLevel+.02&&riverAt(stone.x,stone.z)<1.78;
const obstacleBins=Array.from({length:Math.ceil(riverLength)+1},()=>[]);
for(const [group,weight] of [[riverStones,1],[riverbankStones().filter(inWater),.48]]){
  for(const stone of group){
    const maxRadius=Math.max(stone.rx,stone.rz),reach=maxRadius*6.7+1.1;
    const obstacle={...stone,weight,cos:Math.cos(stone.yaw),sin:Math.sin(stone.yaw)};
    const first=Math.max(0,Math.floor(stone.along-reach)),last=Math.min(obstacleBins.length-1,Math.floor(stone.along+reach));
    for(let bin=first;bin<=last;bin++)obstacleBins[bin].push(obstacle);
  }
}

const ahead={},behind={};
export function riverField(along,across,out={}){
  riverPoint(along,across,out);
  riverPoint(along-.37,across,ahead);riverPoint(along+.37,across,behind);
  const dx=ahead.x-behind.x,dz=ahead.z-behind.z,length=Math.hypot(dx,dz);
  const downX=dx/length,downZ=dz/length,bankX=downZ,bankZ=-downX;
  const depth=Math.max(0,riverLevel-riverBedHeight(out.x,out.z)+.011);
  const shallow=1-smooth(.012,.34,depth);
  const reachIndex=reaches.findIndex((reach,index)=>index>0&&along<=reach[0]);
  const end=reaches[reachIndex<0?reaches.length-1:reachIndex];
  const start=reaches[reachIndex<0?reaches.length-2:reachIndex-1];
  const progress=smooth(start[0],end[0],along);
  let bow=0,wake=0,deflect=0,behindStone=0,steer=0;
  const bin=Math.max(0,Math.min(obstacleBins.length-1,Math.floor(along)));
  for(const stone of obstacleBins[bin]){
    const x=out.x-stone.x,z=out.z-stone.z;
    const down=x*downX+z*downZ,side=x*bankX+z*bankZ;
    const alongRadius=Math.hypot(stone.rx*(downX*stone.cos-downZ*stone.sin),stone.rz*(downX*stone.sin+downZ*stone.cos));
    const crossRadius=Math.hypot(stone.rx*(bankX*stone.cos-bankZ*stone.sin),stone.rz*(bankX*stone.sin+bankZ*stone.cos));
    const sideRatio=side/crossRadius,edge=Math.abs(sideRatio);
    if(edge>4||down < -alongRadius*2-.3||down>alongRadius*5.2+.7)continue;

    // Keep the leading crest outside the wet stone silhouette, where it reads
    // as water bunching in front of the rock rather than a surface decal.
    const bowShape=alongRadius*(1.25-.47*sideRatio*sideRatio)+.045;
    const crest=1-smooth(.04,.25,Math.abs(down+bowShape));
    bow=Math.max(bow,crest*(1-smooth(.7,1.6,edge))*stone.weight);

    const tail=smooth(.05,alongRadius+.12,down)*(1-smooth(alongRadius*2.3,alongRadius*5.2+.7,down));
    const wing=crossRadius*.57+Math.max(0,down)*.17;
    wake=Math.max(wake,tail*(1-smooth(.06,.26,Math.abs(Math.abs(side)-wing)))*stone.weight);
    behindStone=Math.max(behindStone,tail*(1-smooth(crossRadius*.26,wing+.21,Math.abs(side)))*stone.weight);

    const split=(1-smooth(.36,1.74,edge))*(1-smooth(.23,alongRadius*2+.28,Math.abs(down)))*stone.weight;
    const outward=side/(Math.abs(side)+.11);
    deflect+=split*outward*crossRadius*.81;
    steer+=split*outward*(.42-.57*smooth(-.24,alongRadius*.72,down));
  }

  const crossing=Math.max(1-smooth(.38,1.35,Math.abs(along-25.55)),1-smooth(.38,1.35,Math.abs(along-37.45)));
  const speed=mix(start[1],end[1],progress)*(1-.49*shallow)*(1-.26*behindStone+.10*wake);
  const turnLength=Math.hypot(1,steer);
  out.directionX=(downX+bankX*steer)/turnLength;
  out.directionZ=(downZ+bankZ*steer)/turnLength;
  out.speed=Math.max(.36,speed);
  out.depth=depth;
  out.shallow=shallow;
  out.turbulence=saturate(mix(start[2],end[2],progress)+bow*.38+wake*.26);
  out.eddy=saturate(mix(start[3],end[3],progress)*(.38+shallow*.62)+behindStone*.55);
  out.bow=bow;
  out.wake=wake;
  out.deflect=Math.max(-.55,Math.min(.55,deflect));
  out.shelter=Math.max(behindStone,crossing*.58);
  return out;
}

export function makeRiverGeometry({compact=false}={}){
  const distances=[0],crosses=compact?10:20;
  let total=0;
  for(let i=1;i<RIVER.length;i++){
    const [x,z]=RIVER[i-1],[endX,endZ]=RIVER[i];
    const length=Math.hypot(endX-x,endZ-z);
    const nearShoal=riverStones.some(stone=>stone.along>=total-.85&&stone.along<=total+length+.85);
    const step=compact?(nearShoal?.43:.88):.29;
    const count=Math.ceil(length/step);
    // Sample each original segment through its exact endpoints so the outer
    // polygon agrees with the terrain cuts and the pre-rendered depth plates.
    for(let row=1;row<=count;row++)distances.push(total+row/count*length);
    total+=length;
  }
  const columns=crosses+1,count=distances.length*columns;
  const positions=new Float32Array(count*3),normals=new Float32Array(count*3),uv=new Float32Array(count*2);
  const flow=new Float32Array(count*4),obstacle=new Float32Array(count*4),direction=new Float32Array(count*2);
  const travel=new Float32Array(count),indices=[],point={};
  const zeroRow=distances.findIndex(distance=>distance>=32);
  for(const [row,along] of distances.entries()){
    for(let col=0;col<columns;col++){
      const across=(2*col/crosses-1)*riverHalfWidth,i=row*columns+col;
      riverField(along,across,point);
      positions[i*3]=point.x;positions[i*3+2]=point.z;normals[i*3+1]=1;
      uv[i*2]=along;uv[i*2+1]=across;
      flow[i*4]=point.speed;flow[i*4+1]=point.shallow;flow[i*4+2]=point.turbulence;flow[i*4+3]=point.eddy;
      obstacle[i*4]=point.bow;obstacle[i*4+1]=point.wake;obstacle[i*4+2]=point.deflect;obstacle[i*4+3]=point.shelter;
      direction[i*2]=point.directionX;direction[i*2+1]=point.directionZ;
      if(row>0){
        const previous=i-columns,interval=along-distances[row-1];
        travel[i]=travel[previous]+interval*.5*(1/flow[previous*4]+1/point.speed);
        if(col>0)indices.push(previous,i,previous-1,previous-1,i,i-1);
      }
    }
  }
  // Travel time factors out the varying speed, keeping material detail moving
  // continuously through fast and slow reaches. Zero near the gameplay bend.
  const origin=travel.slice(zeroRow*columns,(zeroRow+1)*columns);
  for(let i=0;i<count;i++)travel[i]-=origin[i%columns];
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new Float32BufferAttribute(normals,3));
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geometry.setAttribute('riverFlow',new Float32BufferAttribute(flow,4));
  geometry.setAttribute('riverObstacle',new Float32BufferAttribute(obstacle,4));
  geometry.setAttribute('riverDirection',new Float32BufferAttribute(direction,2));
  geometry.setAttribute('riverTravel',new Float32BufferAttribute(travel,1));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  // Leave room for the material's standing-wave displacement.
  geometry.boundingSphere.radius+=.12;
  return geometry;
}
