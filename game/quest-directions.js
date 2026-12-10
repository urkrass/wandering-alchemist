import {sites,ingredientIds,gearActive,nearestSite} from '../shared/chapter.js';
import {pathTo,clearSegment} from './navigation.js';

const place=Object.fromEntries(sites.map(s=>[s.id,s]));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const mark=(key,id,label,task,wait=false)=>({key,id,label,task,wait,x:place[id].x,z:place[id].z});

export function handAt(c,key,lever,playerId,party,now){
  if(!gearActive(c,key,now))return 'free';
  const hand=c[key];
  if(hand.wedged)return 'released';
  if(hand.id===playerId)return 'hold';
  const helper=party.find(p=>p.id===hand.id);
  return helper&&distance(helper,place[lever])<=2.1?'released':'waiting';
}

export function questStops(c,playerId,party,now){
  if(c.complete)return [];
  if(!c.started)return [mark('mara','perfumer','Mara','Talk to Mara')];
  if(c.bottled)return [mark('fountain','fountain','The fountain','Bring First Ferry to the fountain')];
  if(c.items.length<3){
    return ingredientIds.filter(id=>!c.items.includes(id)).map(id=>{
      if(id==='orange')return mark(id,'market','Orange barrow',c.seals.includes(id)?'Pack the orange peel':'Find orange peel');
      if(id==='lavender')return mark(id,'garden','Lavender terrace',c.seals.includes(id)?'Wrap the lavender':'Find lavender');
      if(c.tide==='open')return mark(id,'sluice','Ferry chest',c.seals.includes(id)?'Pack the vanilla pod':'Find vanilla in the chest');
      const hand=handAt(c,'wheel','wheel',playerId,party,now);
      if(hand==='released')return mark(id,'sluice','Lift the latch','Lift the chest latch');
      if(hand==='waiting')return mark(id,'sluice','Wait by the chest','Wait by the chest',true);
      if(hand==='hold')return mark(id,'wheel','Hold the wheel','Hold the wheel',true);
      return mark(id,'wheel','Sluice wheel','Wind the sluice wheel');
    });
  }
  if(!c.cedar)return [mark('cedar','cedar','Old ferry board','Rub the ferry board carvings')];
  if(c.observed.length<3)return [mark('bench','still','Blending bench','Compare the scent strips')];
  if(c.blend.length<6)return [mark('bench','still','Blending bench','Blend First Ferry')];
  const hand=handAt(c,'air','bellows',playerId,party,now);
  if(hand==='released')return [mark('bottle','still','Stopper the bottle','Fit the glass stopper')];
  if(hand==='waiting')return [mark('bottle','still','Wait by the bench','Wait by the bench',true)];
  if(hand==='hold')return [mark('bottle','bellows','Hold the treadle','Hold the treadle',true)];
  return [mark('bottle','bellows','Air treadle','Work the air treadle')];
}
export const specimenForSite={market:'orange',garden:'lavender',sluice:'vanilla',wheel:'vanilla',perfumer:'mara',cedar:'cedar',fountain:'fountain'};

function segmentDistance(p,a,b){
  const dx=b.x-a.x,dz=b.z-a.z,n=dx*dx+dz*dz;
  if(!n)return distance(p,a);
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/n));
  return Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t);
}
// The steering target can see a little way round a bend. Restrict that
// preview to clear ground, so a wall or the riverbank always wins.
function lookAhead(player,points,reach=1.7){
  let from=player,remaining=reach,visible=null;
  for(const point of points){
    const span=distance(from,point);
    if(span<.001){from=point;continue;}
    const fraction=Math.min(1,remaining/span);
    const aim={x:from.x+(point.x-from.x)*fraction,z:from.z+(point.z-from.z)*fraction};
    if(!visible||clearSegment(player.x,player.z,aim.x,aim.z))visible=aim;
    else{
      let low=0,high=fraction;
      for(let i=0;i<5;i++){
        const t=(low+high)/2,x=from.x+(point.x-from.x)*t,z=from.z+(point.z-from.z)*t;
        if(clearSegment(player.x,player.z,x,z)){visible={x,z};low=t;}else high=t;
      }
      break;
    }
    if(span>=remaining)break;
    remaining-=span;from=point;
  }
  return visible;
}
export function routeGuide(){
  let destination='',points=[],anchor=null,lastCheck=null,arrived=false;
  return (player,target)=>{
    if(!target){
      destination='';points=[];lastCheck=null;arrived=false;
      return {points:[],length:0,near:false,aim:null};
    }
    const switched=destination!==target.id;
    if(switched)arrived=false;
    const nearest=nearestSite(player);
    const near=target.site?distance(player,target)<1.8:nearest?.id===target.id;
    // Allow a small exit margin at the interaction boundary; tightly grouped
    // stops (the bench and the treadle) still have distinct arrival zones.
    arrived=near||(!nearest&&arrived&&distance(player,target)<2.55);
    let recalc=switched||!lastCheck;
    if(!recalc&&distance(player,lastCheck)>.32){
      lastCheck={x:player.x,z:player.z};
      const next=points[0];
      recalc=!next||!clearSegment(player.x,player.z,next.x,next.z)||segmentDistance(player,anchor,next)>1.1;
    }
    if(recalc){
      destination=target.id;anchor={x:player.x,z:player.z};lastCheck=anchor;
      points=pathTo(player.x,player.z,target.x,target.z);
    }
    while(points.length>1){
      const [corner,beyond]=points,dx=beyond.x-corner.x,dz=beyond.z-corner.z;
      const past=(player.x-corner.x)*dx+(player.z-corner.z)*dz>0;
      if(distance(player,corner)>(past?1.25:.52)||!clearSegment(player.x,player.z,beyond.x,beyond.z))break;
      anchor=corner;points=points.slice(1);
    }
    let length=0,previous=player;
    for(const point of points){length+=distance(previous,point);previous=point;}
    return {near:arrived,points,length,aim:lookAhead(player,points)};
  };
}

const shortestTurn=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
const eighth=Math.PI/4;
export function bearingFilter(){
  let angle=null,sector=null;
  return (desired,seconds,reduced)=>{
    if(angle===null)angle=desired;
    if(reduced){
      if(sector===null||Math.abs(shortestTurn(sector,desired))>eighth*.64){
        sector=Math.round(desired/eighth)*eighth;
      }
      angle=sector;
    }else{
      sector=null;
      const dt=Math.max(0,Math.min(.065,seconds));
      const change=shortestTurn(angle,desired)*(1-Math.exp(-dt*13));
      // A dropped frame must not make the indicator skip across its arc.
      const limit=Math.min(dt*5.2,8*Math.PI/180);
      angle+=Math.max(-limit,Math.min(limit,change));
    }
    return angle;
  };
}
