import {Atelier,mix,rng} from './atelier.js';
import {riverLevel} from './river.js';
import {riverBedHeight,riverStones} from './river-field.js';

// Each shoal is cut from the village limestone palette. The broad, dark waist
// sits at the surface and gives the foam a solid object to break around.
function limestone(atelier,stone,index){
  const random=rng(713+index*1297);
  const sides=7;
  const outline=Array.from({length:sides},(_,i)=>{
    const angle=(i+(random()-.5)*.35)*(Math.PI*2/sides);
    const radius=.89+random()*.16;
    return [Math.cos(angle)*radius,Math.sin(angle)*radius,(random()-.5)*.055];
  });
  const crest=stone.y+stone.ry;
  const wet=riverLevel+.018;
  const shoulder=wet+(crest-wet)*.61;
  const granite=[0x8c9e93,0xa7b3a1,0x859888,0xadb39e,0x8c9b9d][index%5];
  const dark=0x435e57;
  const ring=(y,r,drift=0)=>outline.map(([x,z,tilt])=>[
    (x*r+drift)*stone.rx,y+tilt,(z*r-drift*.33)*stone.rz
  ]);
  const base=Math.min(stone.y-stone.ry,riverBedHeight(stone.x,stone.z)-.04);
  const bands=[ring(base,.57),ring(wet,1),ring(shoulder,.89,.02),ring(crest-.027,.48,.09)];
  const peak=[stone.rx*.12,crest,stone.rz*-.04];

  atelier.frameAt(stone.x,0,stone.z,stone.yaw,()=>{
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides;
      const darkTint=mix(dark,granite,.24+random()*.17);
      const facet=mix(granite,0xc8c8aa,.07+random()*.21);
      for(let k=0;k<bands.length-1;k++){
        const bottom=bands[k],top=bands[k+1];
        atelier.face([bottom[i],top[i],top[j],bottom[j]],k===0?darkTint:k===1?mix(darkTint,facet,.63):facet);
      }
      atelier.face([peak,bands[3][j],bands[3][i]],mix(facet,0xd2cbb3,.15));
    }
  });
}

export function makeRiverStones(scene,materials){
  const stones=new Atelier(materials);
  riverStones.forEach((stone,i)=>limestone(stones,stone,i));
  const group=stones.bake(scene);
  group.name='River shoals';
  return group;
}
