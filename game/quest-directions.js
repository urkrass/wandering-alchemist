import {sites,ingredientIds,gearActive,nearestSite} from '../shared/chapter.js';
import {pathTo,clearSegment} from './navigation.js';

const place=Object.fromEntries(sites.map(s=>[s.id,s]));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const mark=(key,id,label)=>({key,id,label,x:place[id].x,z:place[id].z});

function handAt(c,key,lever,playerId,party,now){
  if(!gearActive(c,key,now))return 'free';
  const hand=c[key];
  if(hand.wedged)return 'released';
  if(hand.id===playerId)return 'hold';
  const helper=party.find(p=>p.id===hand.id);
  return helper&&distance(helper,place[lever])<=2.1?'released':'waiting';
}

export function questStops(c,playerId,party,now){
  if(c.complete)return [];
  if(!c.started)return [mark('mara','perfumer','Mara')];
  if(c.bottled)return [mark('fountain','fountain','The fountain')];
  if(c.items.length<3){
    return ingredientIds.filter(id=>!c.items.includes(id)).map(id=>{
      if(id==='orange')return mark(id,'market','Orange barrow');
      if(id==='lavender')return mark(id,'garden','Lavender terrace');
      if(c.tide==='open')return mark(id,'sluice','Ferry chest');
      const hand=handAt(c,'wheel','wheel',playerId,party,now);
      if(hand==='released')return mark(id,'sluice','Lift the latch');
      if(hand==='waiting')return mark(id,'sluice','Wait by the chest');
      return mark(id,'wheel',hand==='hold'?'Hold the wheel':'Sluice wheel');
    });
  }
  if(!c.cedar)return [mark('cedar','cedar','Old ferry board')];
  if(c.observed.length<3||c.blend.length<6)return [mark('bench','still','Blending bench')];
  const hand=handAt(c,'air','bellows',playerId,party,now);
  if(hand==='released')return [mark('bottle','still','Stopper the bottle')];
  if(hand==='waiting')return [mark('bottle','still','Wait by the bench')];
  return [mark('bottle','bellows',hand==='hold'?'Hold the treadle':'Air treadle')];
}
export const specimenForSite={market:'orange',garden:'lavender',sluice:'vanilla',wheel:'vanilla',perfumer:'mara',cedar:'cedar',fountain:'fountain'};

function segmentDistance(p,a,b){
  const dx=b.x-a.x,dz=b.z-a.z,n=dx*dx+dz*dz;
  if(!n)return distance(p,a);
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/n));
  return Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t);
}
// Follow the first unobstructed segment; keep the route while the player is on it.
export function routeGuide(){
  let destination='',waypoints=[],anchor=null,lastCheck=null;
  return (player,target)=>{
    if(!target){destination='';return {points:[],length:0,near:false};}
    const near=nearestSite(player)?.id===target.id&&distance(player,target)<=2.35;
    const switched=destination!==target.id;
    let recalc=switched||!lastCheck;
    if(!recalc&&distance(player,lastCheck)>.95){
      lastCheck={x:player.x,z:player.z};
      const next=waypoints[0];
      recalc=!next||!clearSegment(player.x,player.z,next.x,next.z)||segmentDistance(player,anchor,next)>1.55;
    }
    if(recalc){
      destination=target.id;anchor={x:player.x,z:player.z};lastCheck=anchor;
      waypoints=pathTo(player.x,player.z,target.x,target.z);
    }
    while(waypoints.length>1&&distance(player,waypoints[0])<.65)anchor=waypoints.shift();
    let length=0,previous=player;
    for(const point of waypoints){length+=distance(previous,point);previous=point;}
    return {near,points:waypoints,length};
  };
}
