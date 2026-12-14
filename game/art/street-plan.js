// Survey in world metres. Round each bend inside its two adjacent segments.
// The renderer and the placement checks use exactly the same polylines.
import {HOUSES} from '../../shared/terrain.js';

export const ROADS=[];
export const radii=[];
export const curb=.12;
function lane(radius,...points){
  const line=[points[0]];
  for(let i=1;i<points.length-1;i++){
    const [x,z]=points[i],point=p=>{
      const dx=p[0]-x,dz=p[1]-z,t=Math.min(.43,1.24/Math.hypot(dx,dz));
      return [dx*t,dz*t];
    };
    const [ax,az]=point(points[i-1]),[bx,bz]=point(points[i+1]);
    for(let j=0;j<=6;j++){
      const u=(1-j/6)**2,v=(j/6)**2;
      line.push([x+ax*u+bx*v,z+az*u+bz*v]);
    }
  }
  line.push(points.at(-1));
  ROADS.push(line);radii.push(radius);
}

// The broad approach leads to the fountain, with a fork around the flower
// island and a shallow shopping crescent in front of the three counters.
lane(1.26,[.9,39],[.9,22],[.25,16],[-.1,9],[.05,5.5],[.6,2.3],[1,.1]);
lane(.95,[-.1,8],[2.4,7.95],[4.3,7.66],[6.95,6.79],[9.5,6.36],[13.4,6.15],[17.3,6.35],[24,7.6],[39,8.3]);
lane(.39,[1,.5],[2.7,2.03],[4,3.39],[4.87,4.87],[5.42,5.49],[5.48,7.22]);

// West bank. The perfumery opens onto a small court. The workshop's
// visitor side stays open on the south and the arcade has its own lane.
lane(.84,[-39,2.4],[-23,2.45],[-19,3.52],[-15.1,3.6],[-11,3.63],[-7.7,3.6],[-5.6,3.57],[-3.04,1.89],[-1,-.1]);
lane(.74,[-15.1,3.6],[-15.2,-1.5],[-15.1,-6.9],[-15.1,-12.58],[-12.20,-13.4],[-11.83,-16],[-4.65,-16],[-.15,-16.2]);
lane(.62,[-39,16.8],[-24,10.8],[-19.4,9.45],[-15.7,8.76],[-12.54,7.90],[-9.7,6.15],[-7.5,4.93],[-6.85,3.57]);
lane(.66,[-15.1,3.6],[-16.13,5.7],[-15.7,8.76]);
lane(.7,[-15.1,-6.59],[-11.6,-6.43],[-8.68,-6.36],[-5.12,-5.33],[-3.21,-3.43],[-3.12,1.85]);

// Cross the perfumer’s garden to Mara and turn out to the order desk.
lane(.53,[-.1,5.9],[-2.11,4.74],[-3.25,5.53],[-4.39,6.21],[-6.67,4.81],[-7.06,3.75]);
lane(.47,[.08,10.67],[-1.04,10.51],[-2.66,10.16]);

// The northern approach passes west of the bakery, then turns east of
// the reading stand. The lavender beds are on a terrace between two lanes.
lane(.9,[-1.04,-2.5],[-2.77,-4.97],[-3.17,-8.35],[-2.99,-10.47],[-1.53,-11.72],[.23,-13.57],[0,-16.31],[0,-20.12],[2.17,-25.4],[7.6,-39]);
lane(.73,[-1.53,-11.72],[2.97,-12.14],[5.9,-12.32],[10,-12.3],[12.6,-11.26]);
lane(.9,[4.28,-1.41],[5.1,-2.57],[6.96,-4],[8.45,-6.41],[9.45,-6.63]);
lane(.76,[12.85,6.1],[15.12,4.61],[14.57,.18],[13.82,-3.28],[12.81,-6.55],[12.58,-9.45],[12.6,-11.26],[10.03,-14.24],[9.38,-20.8],[10,-39]);
lane(.71,[7.32,-4.68],[5.29,-7.54],[4.33,-10.14],[4.7,-12.28]);

// A narrow lane skirts the lodging and meets the existing woodland trail.
lane(.78,[2.4,7.95],[6.62,9.77],[7.17,13.19],[9.88,16.46],[13.7,20.45]);

// Footpaths begin at the outer edge of the stone doorstep. Their origins
// rotate with the front of the house, like the door in architecture.js.
function path(id,...points){
  const {x,z,r,w,d}=HOUSES.find(h=>h.id===id);
  const c=Math.cos(r),s=Math.sin(r),u=.08*w,v=.5*d+1.02;
  lane(.42,[x+u*c+v*s,z-u*s+v*c],...points);
}
path('cottage',[-18.7,3.57]);
path('arcade',[-12,14.86],[-13.91,12.91],[-14.04,8.16]);
path('northmill',[-15.1,-12.58]);
path('southmill',[-4.51,27.32],[-1.81,27.45],[.9,25.11]);
path('inn',[4.12,24.97],[.9,23.56]);
path('stable',[20.27,6.97]);
path('lookout',[14.11,-11.11],[12.6,-11.26]);
path('woodland',[3.07,-16.17],[-.15,-16.2]);
path('lodging',[10.28,15.89],[9.88,16.46]);

// Signed distance outside the painted verge, for planting and street props.
export function streetClearance(x,z){
  let distance=Math.hypot(x-1.1,z+1.57)-3.42;
  for(const [i,line] of ROADS.entries()){
    for(let j=1;j<line.length;j++){
      const [ax,az]=line[j-1],dx=line[j][0]-ax,dz=line[j][1]-az;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
      distance=Math.min(distance,Math.hypot(x-ax-t*dx,z-az-t*dz)-radii[i]-curb);
    }
  }
  return distance;
}
