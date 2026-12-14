import {RIVER,nearBridge} from '../../shared/terrain.js';
import {onBoards} from '../../shared/ground.js';
import {rng,mix} from './atelier.js';
import {tufts} from './foliage.js';

export const riverbankSeed=1468;

// Keep the existing shoreline composition and RNG sequence. The same traversal
// supplies the visible stones and their positions to the water-field bake.
export function dressRiverbank(builder,random,onStone){
  // Test each finished blade, including its leaning tip. Discard only blades
  // that cross the boards so nearby reeds and the random sequence stay intact.
  const reeds={face(points,...args){
    if(!points.some(([x,,z])=>onBoards(x,z)))builder.face(points,...args);
  }};
  let along=0;
  for(let i=1;i<RIVER.length;i++){
    const [x,z]=RIVER[i-1],[nextX,nextZ]=RIVER[i];
    const dx=nextX-x,dz=nextZ-z,length=Math.hypot(dx,dz);
    for(let item=0;item<length*3.5;item++){
      const t=random(),side=random()<.5?-1:1,across=side*(1.22+random()*.89);
      const bankX=x+dx*t-dz/length*across,bankZ=z+dz*t+dx/length*across;
      if(nearBridge(bankX,bankZ))continue;
      if(random()<.39){
        const size=.12+random()*.30,y=-.12+Math.max(0,Math.abs(across)-1.4)*.19;
        const rx=size*1.52,ry=size*.63,rz=size;
        const color=mix(0x99aba1,0xc6d4bc,random()*.64),yaw=random()*6;
        builder.spindle(bankX,y,bankZ,rx,ry,rz,color,0,'matte',yaw);
        onStone?.({x:bankX,y,z:bankZ,rx,ry,rz,yaw,along:along+t*length,across});
      }else{
        for(let j=0;j<3;j++)tufts(reeds,bankX+(random()-.5)*.23,bankZ+(random()-.5)*.22,1+random(),random);
      }
    }
    along+=length;
  }
}

export function riverbankStones(){
  const stones=[];
  dressRiverbank({spindle(){},face(){}},rng(riverbankSeed),stone=>stones.push(stone));
  return stones;
}
