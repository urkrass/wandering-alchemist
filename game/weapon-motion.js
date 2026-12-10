// Hand position in traveller space, shaft yaw and elevation in degrees,
// followed by torso twist, lean and bank in radians. Time zero is contact.
const poses={
  staff:[
    [-1,   -.24,.98,.40,  -38,30,  .00,.02,.00],
    [-.38, -.46,1.00,.26,-104,10, -.48,-.07,-.07],
    [0,    -.16,1.02,.53,    0, 8,  .15,.14,.00],
    [.30,   .24,.97,.46,    83,12,  .56,.08,.10],
    [1,    -.24,.98,.40,   -38,30,  .00,.02,.00]
  ],
  blade:[
    [-1,   -.35,.88,.25, -24, 39, .00,.02,.00],
    [-.42, -.48,1.17,.31, -57, 70,-.29,-.06,-.10],
    [0,    -.20,1.00,.50,   0,-14, .21,.22,.03],
    [.27,   .13,.80,.39,  60,-37, .39,.15,.12],
    [1,    -.35,.88,.25, -24, 39, .00,.02,.00]
  ],
  maul:[
    [-1,   -.22,.95,.29, -25,55, .00,.08,.00],
    [-.60, -.32,1.39,.32, -29,80,-.13,-.17,-.04],
    [-.24, -.24,1.58,.22,   0,83,-.05,-.20,.00],
    [0,    -.14,.88,.51,    0,-23, .00,.35,.00],
    [.19,  -.13,.73,.45,    0,-31, .04,.43,.01],
    [.57,  -.25,.83,.32,  -12,22, .05,.20,-.02],
    [1,    -.22,.95,.29,  -25,55, .00,.08,.00]
  ]
};
export const gripSpacing=Object.freeze({staff:.37,blade:0,maul:.27});

export function weaponMotion(kind,elapsed,windup,recovery,out=[]){
  const track=poses[kind];
  const time=Math.max(-1,Math.min(1,elapsed<=windup?(elapsed-windup)/windup:(elapsed-windup)/(recovery-windup)));
  let index=1;
  while(index<track.length-1&&time>track[index][0])index++;
  const from=track[index-1],to=track[index],t=(time-from[0])/(to[0]-from[0]);
  const weight=t*t*(3-2*t);
  const entering=to[0]===0,leaving=from[0]===0;
  for(let i=1;i<to.length;i++)out[i-1]=t===1?to[i]:from[i]+(to[i]-from[i])*weight;
  if(entering||leaving){
    const impact=entering?index:index-1;
    const before=track[impact-1],hit=track[impact],after=track[impact+1];
    const tangent=entering?t*t*(t-1):t*(t-1)*(t-1);
    const span=(to[0]-from[0])*(entering?windup:recovery-windup);
    // Carry momentum through contact while settling at the other key poses.
    for(let i=1;i<to.length;i++){
      const approach=(hit[i]-before[i])/(-before[0]*windup);
      const follow=(after[i]-hit[i])/(after[0]*(recovery-windup));
      const speed=approach*follow>0?Math.sign(approach)*Math.min(Math.abs(approach),Math.abs(follow)):0;
      out[i-1]+=speed*tangent*span;
    }
  }
  return out;
}
