// Match the local +Y rotations used by the plank meshes in art/props.js.
export const bridges = [
  {x:-15.1, z:-9.55, r:.02, span:4.7},
  {x:-7.48, z:-16, r:Math.PI/2, span:4.8}
];
export const ferryLanding = {x:-10.4, z:-8.12, r:.06};
export const shopFloor = {x:-9.2, z:-1.8, r:.07};

// The centre of a run of boards can be offset from the building's own
// origin. Precompute those transforms once for all actors and their shadows.
function floor({x,z,r}, u, v, width, depth, height, approach) {
  const c = Math.cos(r), s = Math.sin(r);
  return {x:x+c*u+s*v, z:z-s*u+c*v, c, s, halfW:width/2, halfD:depth/2, height, approach};
}

const floors = [
  ...bridges.map(b => floor(b, 0, 0, 1.95, b.span-.02, .09, .36)),
  // Eleven ferry boards, then the 12 by 7 tiles of the perfumery.
  floor(ferryLanding, -.07, -.36, 10*.50+.472, 1.41, .145, .46),
  floor(shopFloor, -.0125, -.09, 11*.565+.552, 6*.55+.54, .05, .23)
];

// Ease the step on the approach, outside the first and last board. The
// soles stay at the full surface height across joints and the entire deck.
// Sampling by position also works for a stopped actor, a reversal or a save.
function surfaceHeight(x,z,includeApproach) {
  for (const f of floors) {
    const dx = x-f.x, dz = z-f.z;
    const across = Math.abs(dx*f.c-dz*f.s)-f.halfW;
    const along = Math.abs(dx*f.s+dz*f.c)-f.halfD;
    if (across>=f.approach || along>=f.approach) continue;
    if (across<=0 && along<=0) return f.height;
    if (!includeApproach) continue;
    const t = Math.min(1, Math.hypot(Math.max(0,across),Math.max(0,along))/f.approach);
    return f.height*(1-t*t*(3-2*t));
  }
  return 0;
}

export const groundAt = (x,z) => surfaceHeight(x,z,true);
// Only the solid board footprint displaces shoreline plants.
export const onBoards = (x,z) => surfaceHeight(x,z,false)>0;
