import {ALCHEMY_SITES} from './alchemy-sites.js';

// Survey coordinates for the mine cart and the centreline of its track.
// The two outcrops are one step behind their respective sampling positions.
const centre=({x,propZ})=>({x,z:propZ});
export const track={...centre(ALCHEMY_SITES.iron),yaw:.36};
export const chalkFace=centre(ALCHEMY_SITES.chalk);
export const saltFace=centre(ALCHEMY_SITES.salt);

const cs=Math.cos(track.yaw),sn=Math.sin(track.yaw);
export function mineBlocked(x,z){
  if(x> -10||z> -12)return false;
  const u=(x-track.x)*cs-(z-track.z)*sn,v=(x-track.x)*sn+(z-track.z)*cs;
  // Cliff, timber portal and rail cart. The sleepers themselves are walkable.
  if(z< -24.7||x< -25.5||v< -1.18||Math.abs(u)<.79&&Math.abs(v)<.77)return true;
  if(Math.abs(u)>1.22&&Math.abs(u)<3.83&&v<.21)return true;
  if((u+2.19)**2+(v-.43)**2<.84**2)return true; // winding drum
  if((u-2.33)**2+(v-.65)**2<.94**2)return true; // spoils
  if(x< -23.05&&z< -18.1)return true;
  if((x-chalkFace.x)**2/1.65**2+(z-chalkFace.z+.22)**2/1.02**2<1)return true;
  if((x-saltFace.x)**2/1.24**2+(z-saltFace.z+.12)**2/.91**2<1)return true;
  return (x+16)**2+(z+23)**2<.60**2;
}
