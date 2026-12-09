// A cycle contains two alternating footfalls. Speeds are in world units/second
// and strides are in world units, regardless of frame rate or network cadence.
export const gaits=Object.freeze({
  walk:{stride:.92,contact:.50,start:0,reach:.24},
  run:{stride:1.68,contact:.235,start:.154,reach:.23}
});
export const pace=Object.freeze({walk:2.20,run:4.30});
export const wrapPhase=phase=>((phase%1)+1)%1;

export function advanceGait(previous,mode,distance){
  const phase=previous?.phase??0;
  const gait=gaits[mode];
  if(!gait||!Number.isFinite(distance)||distance<=0)return {phase,contacts:0};
  const end=phase+distance/gait.stride;
  return {phase:wrapPhase(end),contacts:Math.floor(end*2)-Math.floor(phase*2)};
}

export function gaitClipPhase(mode,phase){
  return wrapPhase(phase+gaits[mode].start);
}

export function plantedFoot(mode,phase){
  const gait=gaits[mode];
  if(phase>=gait.contact)return null;
  const edge=Math.min(1,(gait.contact-phase)/.055,phase/.045);
  return {
    z:gait.reach-phase*gait.stride,
    weight:edge*edge*(3-2*edge)
  };
}
