// Hand position in traveller space, shaft yaw and elevation in degrees,
// followed by torso twist, lean and bank in radians. Time zero is contact.
const guards={
  staff:[-.24,.98,.40,-38,30,.00,.02,.00],
  blade:[-.35,.88,.25,-24,39,.00,.02,.00],
  maul:[-.22,.95,.29,-25,55,.00,.08,.00]
};
const moves={
  staff:[
    // Sweep across the front, reverse high, plant a thrust, then turn into the last sweep.
    [
      [-.38, -.46,1.00,.26,-104,10, -.48,-.07,-.07],
      [0,    -.16,1.02,.53,   0, 8,  .15, .14, .00],
      [.30,   .24, .97,.46,  83,12,  .56, .08, .10]
    ],[
      [-.46,  .20,1.03,.42,  84,11,  .46, .04, .12],
      [0,    -.14,1.10,.50,   0,23, -.10, .08,-.03],
      [.32,  -.47,1.17,.30, -94,30, -.50,-.09,-.13]
    ],[
      [-.37, -.30, .89,.20, -12,12, -.19,-.09,-.06],
      [0,    -.12, .94,.56,   0, 4,  .14, .30, .02],
      [.22,  -.08, .92,.56,   0, 1,  .17, .36, .03],
      [.57,  -.23, .91,.39,  -7,18,  .08, .18, .02]
    ],[
      [-.80, -.35,1.06,.29, -68, 20,-.28,-.10,-.09],
      [-.33, -.40,1.19,.33,-110,  8,-.39,-.12,-.15],
      [0,    -.10,1.08,.54,   0,  2, .19, .18, .03],
      [.23,   .26, .98,.44,  94, 12, .58, .14, .12],
      [.53,   .13, .95,.42,  41, 33, .29, .12, .06]
    ]
  ],
  blade:[
    // Cut down, cut back up, drive straight forward, then step through a sweeping cut.
    [
      [-.42, -.48,1.17,.31, -57,70, -.29,-.06,-.10],
      [0,    -.20,1.00,.50,   0,-14, .21, .22, .03],
      [.27,   .13, .80,.39,  60,-37, .39, .15, .12]
    ],[
      [-.43,  .16, .74,.41,  67,-49, .42, .19, .14],
      [0,    -.14,1.03,.52,   0, 18,-.15, .17,-.03],
      [.28,  -.44,1.22,.34, -73, 61,-.39,-.12,-.16]
    ],[
      [-.50, -.49, .84,.20,  -6,  8,-.35,-.04,-.10],
      [0,    -.15, .99,.56,   0, -5, .19, .36, .08],
      [.22,  -.06, .96,.53,   4,-15, .31, .42, .13],
      [.51,  -.29, .87,.35,  -4,  5, .14, .18, .06]
    ],[
      [-.54, -.49,1.14,.18, -86, 41,-.42,-.14,-.12],
      [-.17, -.40,1.08,.34, -41, 24,-.25, .02,-.09],
      [0,     .00, .99,.58,   0, -9, .26, .37, .04],
      [.29,   .26, .83,.44,  80,-20, .62, .36, .15],
      [.59,   .04, .85,.34,  62, 13, .37, .22, .07]
    ]
  ],
  maul:[
    // Drop the head overhead, drag it low, cross the body, then heave up through the middle.
    [
      [-.60, -.32,1.39,.32, -29,80, -.13,-.17,-.04],
      [-.24, -.24,1.58,.22,   0,83, -.05,-.20, .00],
      [0,    -.14, .88,.51,   0,-23, .00, .35, .00],
      [.19,  -.13, .73,.45,   0,-31, .04, .43, .01],
      [.57,  -.25, .83,.32, -12,22,  .05, .20,-.02]
    ],[
      [-.49, -.46, .77,.27,-101,-16,-.47, .16,-.15],
      [0,    -.10, .78,.51,   0,-10, .19, .30, .02],
      [.33,   .21, .84,.40,  83,  6, .57, .19, .15]
    ],[
      [-.64,  .16,1.15,.45,  76, 46, .45,-.05, .13],
      [-.27,  .10,1.37,.36,  43, 64, .29,-.19, .11],
      [0,    -.15, .69,.49,   0,-61, .02, .44, .03],
      [.24,  -.14, .64,.47,   0,-66, .05, .49, .04],
      [.60,  -.22, .77,.37, -12, -6, .08, .28, .02]
    ],[
      [-.59,  .12, .76,.36,  84,-52, .46, .27, .15],
      [-.22, -.03, .75,.38,  48,-34, .31, .34, .13],
      [0,    -.12, .93,.53,   0, 18,-.10, .15,-.04],
      [.31,  -.40,1.18,.35, -52, 61,-.46,-.12,-.16],
      [.58,  -.37,1.10,.30, -45, 49,-.29,-.08,-.10]
    ]
  ]
};
const poses={};
for(const [kind,tracks] of Object.entries(moves)){
  const ready=[-1,...guards[kind]],rest=[1,...guards[kind]];
  poses[kind]=tracks.map(track=>[ready,...track,rest]);
}
export const gripSpacing=Object.freeze({staff:.37,blade:0,maul:.27});

// Time, model displacement (metres), yaw (degrees), stride and foot lift (metres).
const still=[0,0,0,0,0,0,0];
const bodies={
  staff:[[-1,...still],[-.79,-.04,-.04,.01,-26,-.03,.01,0],[-.46,0,-.01,.04,-18,.00,.10,0],
    [0,.02,-.07,.12,0,.10,0,0],[.25,.05,-.053,.14,15,.12,0,0],[1,...still]],
  blade:[[-1,...still],[-.53,-.03,-.04,-.06,-33,-.04,0,0],[-.18,-.045,-.03,.095,-14,.12,.075,0],
    [0,.045,-.095,.27,0,.22,0,0],[.29,.07,-.10,.28,16,.23,0,0],[.63,.03,-.02,.13,10,.08,0,.055],[1,...still]],
  maul:[[-1,...still],[-.59,.105,-.065,-.055,46,-.11,0,.035],[-.23,.048,-.12,.08,15,.03,.07,0],
    [0,-.065,-.10,.205,0,.15,0,0],[.29,-.09,-.02,.22,-24,.17,0,0],[.62,-.05,-.03,.08,-18,.055,0,.04],[1,...still]]
};
const strikeTime=(elapsed,windup,recovery)=>Math.max(-1,Math.min(1,elapsed<=windup?(elapsed-windup)/windup:(elapsed-windup)/(recovery-windup)));
const ease=t=>t*t*(3-2*t);
function nextPose(track,time){
  let index=1;
  while(index<track.length-1&&time>track[index][0])index++;
  return index;
}

export function finisherMotion(kind,elapsed,windup,recovery,reduced,out=[]){
  const track=bodies[kind],time=strikeTime(elapsed,windup,recovery),index=nextPose(track,time);
  const from=track[index-1],to=track[index],weight=ease((time-from[0])/(to[0]-from[0]));
  for(let i=1;i<to.length;i++)out[i-1]=(from[i]+(to[i]-from[i])*weight)*(reduced?.55:1);
  // Keep the full pivot between preparation and contact. The small keyed turn
  // above gives reduced-motion players the same wind-up cue without the spin.
  if(kind==='staff'&&!reduced&&time>-.79&&time<0)out[3]=-26+386*ease((time+.79)/.79);
  return out;
}

export function weaponMotion(kind,elapsed,windup,recovery,out=[],step=0){
  const track=poses[kind][step]||poses[kind][0];
  const time=strikeTime(elapsed,windup,recovery),index=nextPose(track,time);
  const from=track[index-1],to=track[index],t=(time-from[0])/(to[0]-from[0]);
  const weight=ease(t);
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
