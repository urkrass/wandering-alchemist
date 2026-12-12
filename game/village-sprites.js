// Two time samples per row keep the atlas below 2048 px in both dimensions.
// Each sample contains all eight world headings, starting along +Z.
export const tile=86,span=3,center=1.05;
export const clips={
  walk:{row:0,count:8},
  work:{row:8,count:7,period:2.52},
  talk:{row:15,count:7,period:1.48},
  idle:{row:22,count:5,period:1.48},
  listen:{row:27,count:5,period:1.42}
};
export function cell(row,face){
  return {sx:tile*(8*(row%2)+face),sy:tile*Math.floor(row/2)};
}

const atlases=import.meta.glob('./art/residents/*.webp',{query:'?url',import:'default',eager:true});
export async function villageSprite(person){
  const image=new Image();
  image.src=atlases['./art/residents/'+person.job+'.webp'];
  await image.decode();
  const shift=(person.slot??0)*.193;
  return {image,span,center,tile,frame(action,heading,time,phase=0){
    const clip=clips[action]??clips.idle;
    const cycle=action==='walk'?phase:(time+shift)/clip.period;
    const frame=Math.floor((cycle-Math.floor(cycle))*clip.count);
    const face=(Math.round(heading*4/Math.PI)%8+8)%8;
    return cell(clip.row+frame,face);
  }};
}
