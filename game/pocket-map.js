import {Vector3} from 'three';
import {alchemyStop} from './alchemy-field.js';
import {sites} from '../shared/chapter.js';
import {baseChart,chartBox,chartWidth,glyph,landmarks,line,playerPin,shift} from './village-map.js';
import {bearingFilter,questStops,routeGuide,specimenForSite} from './quest-directions.js';
import './atlas.css';
import './pocket-map.css';

const preference='first-ferry:pocket-map:v1';
function readFolded(){
  try{const value=localStorage.getItem(preference);if(value!==null)return value==='folded';}catch{}
  return matchMedia('(max-width:550px),(max-height:460px)').matches;
}
function dots(group,items){
  while(group.childElementCount>items.length)group.lastElementChild.remove();
  items.forEach((p,i)=>{
    let dot=group.children[i];
    if(!dot){dot=document.createElementNS('http://www.w3.org/2000/svg','circle');group.append(dot);}
    dot.setAttribute('transform',shift(p.x,p.z));
  });
}
export function createPocketMap({hud,onFullMap}){
  const panel=document.createElement('section');panel.className='pocket-plan';panel.setAttribute('aria-label','Pocket map');
  panel.innerHTML='<div class="pocket-bar"><button type="button" class="pocket-fold" aria-controls="pocket-paper">'+glyph('map')+'<span>Pocket map</span>'+glyph('chevron',16)+'</button><button type="button" class="pocket-expand" title="Open full village map" aria-label="Open full village map">'+glyph('expand',18)+'</button></div>'+
    '<div id="pocket-paper"><svg class="pocket-chart" viewBox="'+chartBox+'" aria-label="North-up map of your position, companions and route" role="img">'+baseChart()+
    '<path class="chart-itinerary route-underlay"/><path class="pocket-route chart-itinerary route-overlay"/><g class="pocket-other-goals"></g><g class="pocket-friends"></g>'+
    '<g class="pocket-dest"><circle r="13"/><circle r="4.3"/></g><g class="pocket-you"><g transform="scale(2.65)">'+playerPin+'</g></g><g class="pocket-north" transform="translate('+(chartWidth-40)+' 36) scale(1.44)"><path d="m0-12 8 17-8-4-8 4z"/><title>North</title></g></svg>'+
    '<div class="pocket-bearing"><span class="pocket-track-label" aria-live="polite"></span><span class="pocket-range"></span><button aria-label="Track next ingredient" type="button" class="pocket-next">'+glyph('cycle',18)+'</button></div></div>';
  const arrow=document.createElement('div');arrow.className='quest-compass';arrow.hidden=true;arrow.setAttribute('aria-hidden','true');
  arrow.innerHTML='<svg viewBox="0 0 24 24"><path class="compass-halo" d="m8 5 8 7-8 7"/><path class="compass-head" d="m8 5 8 7-8 7"/></svg>';
  hud.append(panel,arrow);
  const q=s=>panel.querySelector(s),paper=q('#pocket-paper'),fold=q('.pocket-fold'),turn=q('.pocket-next');
  const bar=q('.pocket-bar'),bearing=q('.pocket-bearing');
  const routes=panel.querySelectorAll('.chart-itinerary'),goal=q('.pocket-dest'),you=q('.pocket-you');
  const label=q('.pocket-track-label'),range=q('.pocket-range'),friends=q('.pocket-friends'),other=q('.pocket-other-goals');
  const guide=routeGuide(),filter=bearingFilter(),position=new Vector3(),aim=new Vector3();
  const media=matchMedia('(prefers-reduced-motion:reduce)');
  let folded=readFolded(),options=[],selected='',manual=null,target=null,blocked=true;
  let signature='',width=0,height=0,linger=0;
  function showFold(){
    paper.hidden=folded;panel.classList.toggle('pocket-folded',folded);
    fold.setAttribute('aria-expanded',String(!folded));fold.title=folded?'Unfold pocket map':'Fold pocket map';
  }
  const heading=hud.querySelector('#heading'),toolbar=hud.querySelector('.hud-tools'),caption=hud.querySelector('#caption'),partyLabel=hud.querySelector('#party');
  const spans=(a,b)=>a.width>0&&b.width>0&&a.right>b.left&&a.left<b.right;
  const gap=8;
  function layout(){
    if(panel.hidden)return;
    const bounds=hud.getBoundingClientRect(),map=panel.getBoundingClientRect();
    width=bounds.width;height=bounds.height;
    const text=caption.getBoundingClientRect(),head=heading.getBoundingClientRect(),tools=toolbar.getBoundingClientRect();
    hud.style.setProperty('--hud-objective-bottom',head.bottom-bounds.top+8+'px');
    const mapCrossesCaption=spans(text,map);
    const top=Math.max(bounds.top,spans(head,map)?head.bottom:0,spans(tools,map)?tools.bottom:0)+gap;
    const captionRoom=mapCrossesCaption?text.height+gap:0;
    panel.style.setProperty('--chart-room',Math.max(0,map.bottom-top-bar.offsetHeight-bearing.offsetHeight-captionRoom)+'px');
    const party=partyLabel.getBoundingClientRect();
    const captionTop=Math.min(mapCrossesCaption?panel.getBoundingClientRect().top:Infinity,spans(text,party)?party.top:Infinity);
    if(Number.isFinite(captionTop))hud.style.setProperty('--pocket-caption-floor',(bounds.bottom-captionTop+gap)+'px');
    else hud.style.removeProperty('--pocket-caption-floor');
  }
  showFold();
  const observer=new ResizeObserver(layout);
  for(const item of [hud,heading,toolbar,caption,partyLabel,bearing])observer.observe(item);
  let stick;
  function watchStick(){
    const next=hud.querySelector('.touch-joystick');
    if(stick!==next){
      if(stick)observer.unobserve(stick);
      if(next)observer.observe(next);
      stick=next;
    }
    layout();
  }
  const controlsObserver=new MutationObserver(watchStick);
  controlsObserver.observe(hud,{attributes:true,attributeFilter:['data-joystick-side'],childList:true});
  watchStick();
  fold.onclick=()=>{folded=!folded;showFold();layout();try{localStorage.setItem(preference,folded?'folded':'open');}catch{}};
  q('.pocket-expand').onclick=onFullMap;
  function track(siteId){
    const current=options.find(o=>o.id===siteId),site=sites.find(s=>s.id===siteId)||alchemyStop(siteId);
    selected=current?.key||specimenForSite[siteId]||siteId;
    manual=current||!site?null:{...site,key:site.id,label:landmarks[site.id]?.name||site.name};
    target=current||manual||target;
  }
  const questTarget=()=>options.find(o=>o.key===selected)||options[0]||null;
  turn.onclick=()=>{
    if(manual){manual=null;selected='';}
    else if(options.length>1){const i=options.findIndex(o=>o.key===selected);selected=options[(i+1)%options.length].key;}
    target=questTarget();
  };
  function update({chapter,player,party,playerId,now,blocked:isBlocked}){
    const wasHidden=panel.hidden;
    blocked=isBlocked;panel.hidden=blocked;
    options=questStops(chapter,playerId,party,now);
    const nextSignature=options.map(o=>o.key+'/'+o.id).join('.');
    if(nextSignature!==signature){if(!manual?.site)manual=null;signature=nextSignature;}
    target=manual||questTarget();
    selected=target?.key||'';
    if(blocked){
      if(!wasHidden)hud.style.removeProperty('--pocket-caption-floor');
      arrow.hidden=true;linger=0;return;
    }
    if(wasHidden)layout();
    const text=target?.label||'Journey complete';
    if(label.textContent!==text)label.textContent=text;
    turn.hidden=!(manual&&options.length)&&options.length<2;
    const action=manual?'Resume quest guidance':'Track next ingredient';
    turn.title=action;turn.setAttribute('aria-label',action);
    if(folded)return;
    if(target){goal.style.display='';goal.setAttribute('transform',shift(target.x,target.z));}else goal.style.display='none';
    dots(other,options.filter(o=>o.id!==target?.id));dots(friends,party.filter(p=>p.id!==playerId));
  }
  function frame(player,camera,dt){
    if(blocked)return;
    const {near,points,aim:next,length}=guide(player,target);
    const measured=target?(near?'Here':points.length?Math.max(1,Math.round(length))+' m':'No path'):'';
    if(range.textContent!==measured)range.textContent=measured;
    if(!folded){
      const path=target&&!near?line([player,...points]):'';
      for(const r of routes)if(r.getAttribute('d')!==path)r.setAttribute('d',path);
      you.setAttribute('transform',shift(player.x,player.z)+' rotate('+(180-(player.facing||0)*180/Math.PI).toFixed(2)+')');
    }
    if(!next||near||!width||!height){
      arrow.hidden=true;linger=0;return;
    }
    const moving=player.animation==='walk'||player.animation==='run';
    const reduced=media.matches;
    linger=moving ? .35 : reduced ? 0 : Math.max(0,linger-dt);
    position.set(player.x,.14,player.z).project(camera);aim.set(next.x,.14,next.z).project(camera);
    const dx=(aim.x-position.x)*width,dy=(position.y-aim.y)*height;
    if(Math.hypot(dx,dy)<.01){arrow.hidden=true;return;}
    const angle=filter(Math.atan2(dy,dx),dt,reduced);
    if(!linger){arrow.hidden=true;return;}
    arrow.style.opacity=String(moving?1:linger/.35);
    const crown=aim.set(player.x,1.86,player.z).project(camera);
    const figureHeight=Math.max(1,(crown.y-position.y)*height/2);
    const pivotX=(1+position.x+(crown.x-position.x)*.49)*width/2;
    const pivotY=(1-position.y)*height/2-figureHeight*.49;
    // Intersect the heading with an ellipse just outside the traveller.
    // Rotating around the projected torso keeps the tip pointed away.
    const rx=Math.max(28,figureHeight*.49+12),ry=Math.max(30,figureHeight*.55+13);
    const radius=1/Math.hypot(Math.cos(angle)/rx,Math.sin(angle)/ry);
    arrow.style.setProperty('--pivot-x',pivotX.toFixed(2)+'px');
    arrow.style.setProperty('--pivot-y',pivotY.toFixed(2)+'px');
    arrow.style.transform=`translate3d(var(--pivot-x),var(--pivot-y),0) translate(-50%,-50%) rotate(${angle.toFixed(5)}rad) translateX(${radius.toFixed(2)}px)`;
    arrow.hidden=false;
  }
  return {update,frame,track,questTarget,current:()=>target,dispose(){
    observer.disconnect();controlsObserver.disconnect();hud.style.removeProperty('--pocket-caption-floor');hud.style.removeProperty('--hud-objective-bottom');panel.remove();arrow.remove();
  }};
}
