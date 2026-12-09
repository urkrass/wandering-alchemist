import {Vector3} from 'three';
import {HOUSES,TREES,RIVER} from '../shared/terrain.js';
import {ROADS} from './art/street-plan.js';
import {questStops,routeGuide,specimenForSite} from './quest-directions.js';
import './pocket-map.css';

const NS='http://www.w3.org/2000/svg';
const preference='first-ferry:pocket-map:v1';
const px=x=>84+x*3.96;
const py=z=>76+z*3.58;
const fixed=n=>n.toFixed(1);
const pair=p=>fixed(px(p[0]))+','+fixed(py(p[1]));
const coords=points=>points.map(pair).join(' ');
const marker=(x,z)=>'translate('+fixed(px(x))+' '+fixed(py(z))+')';
const expandIcon='<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M10 3h5v5M15 3l-7 7M7 4H3v11h11v-4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
const cycleIcon='<svg viewBox="0 0 18 18" aria-hidden="true"><path d="m5 5 4 4-4 4m5-8 4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>';
function mapArt(){
  const houses=HOUSES.map(h=>'<path transform="'+marker(h.x,h.z)+' rotate('+fixed(-h.r*180/Math.PI)+')" d="M'+fixed(-h.w*1.90)+' '+fixed(-h.d*1.67)+'h'+fixed(h.w*3.80)+'v'+fixed(h.d*3.34)+'h-'+fixed(h.w*3.80)+'z"/>').join('');
  const trees=TREES.map(([x,z,s,type])=>'<g transform="'+marker(x,z)+' scale('+s+')">'+(type==='cypress'?'<path d="m0-3-1.6 4h3.2z"/>':'<circle r="2.1"/>')+'</g>').join('');
  const roads=ROADS.map(line=>'<polyline points="'+coords(line)+'"/>').join('');
  return '<svg class="pocket-chart" viewBox="0 0 168 152" aria-label="North-up village chart with your position and current route" role="img">'+
    '<defs><clipPath id="pocket-survey"><path d="M1 1h166v150H1z"/></clipPath></defs>'+
    '<g clip-path="url(#pocket-survey)"><path fill="#254e52" d="M0 0h168v152H0z"/>'+
    '<g fill="none" stroke="#50716c" stroke-width=".60"><path d="M-4 116q20 13 19 41M-6 120q17 13 16 34M124 0q27 17 46 15m-42-19q20 13 44 13M89 154q16-15 37-13t47-22m-69 37q10-9 24-10t41-12"/></g>'+
    '<polyline points="'+coords(RIVER)+'" fill="none" stroke="#84a597" stroke-width="17" stroke-linejoin="round"/>'+
    '<polyline points="'+coords(RIVER)+'" fill="none" stroke="#3b7378" stroke-width="14" stroke-linejoin="round"/>'+
    '<polyline points="'+coords(RIVER)+'" fill="none" stroke="#88a9a1" stroke-width=".7" stroke-dasharray="5 3 1 4" stroke-linejoin="round"/>'+
    '<g fill="none" stroke="#bcb08a" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" opacity=".66">'+roads+'</g>'+
    '<g fill="#ad9774" stroke="#d6c8a4" stroke-width=".6">'+houses+'</g>'+
    '<g fill="#41675d" stroke="#8fa483" stroke-width=".65">'+trees+'</g>'+
    '<g fill="#dfd4ab" class="pocket-locations" font-family="Georgia,serif" font-style="italic" font-size="6.4"><text x="20" y="30" transform="rotate(-13 20 30)">Ferry</text><text x="119" y="41">Terrace</text><text x="90" y="83">Square</text></g>'+
    '<path class="pocket-route" fill="none" stroke="#ffe19b" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2.2 2.6"/>'+
    '<g class="pocket-other-goals"></g><g class="pocket-friends"></g>'+
    '<g class="pocket-dest"><path d="m0-5.1 5.1 5.1L0 5.1-5.1 0z" fill="#eab953" stroke="#fcf0ce" stroke-width="1.25"/><circle r="1.65" fill="#833d31"/></g>'+
    '<g class="pocket-you"><path d="m0-5.6 4.55 8.6L0 1.6-4.55 3z" fill="#c95136" stroke="#fff2d4" stroke-width="1.5" stroke-linejoin="round"/></g></g>'+
    '<path d="m153 11-2.8 9 2.8-1.3 2.8 1.3z" fill="#ead4a2"/><text x="153" y="9" fill="#f5e8c5" text-anchor="middle" font-family="Georgia,serif" font-size="7.8">N</text>'+
    '<g fill="none" stroke="#c6ad75" stroke-width=".7"><path d="M3 10V3h7m148 0h7v7M3 142v7h7m148 0h7v-7"/></g></svg>';
}
function node(tag,attributes){
  const el=document.createElementNS(NS,tag);
  for(const [k,v] of Object.entries(attributes))el.setAttribute(k,String(v));
  return el;
}
function readFolded(){
  try{const saved=localStorage.getItem(preference);if(saved!==null)return saved==='folded';}catch{}
  return matchMedia('(max-width: 550px), (max-height: 460px)').matches;
}
export function createPocketMap({hud,onFullMap}){
  const panel=document.createElement('section');panel.className='pocket-plan';panel.setAttribute('aria-label','Pocket map');
  panel.innerHTML='<div class="pocket-bar"><button type="button" class="pocket-fold" aria-controls="pocket-paper"><svg viewBox="0 0 17 17" aria-hidden="true"><path d="m2 3 4-1 5 2 4-1v10l-4 1-5-2-4 1zM6 2v10m5-8v10" fill="none" stroke="currentColor" stroke-width="1.1"/></svg><span>Pocket map</span><span class="pocket-chevron" aria-hidden="true"></span></button><button type="button" class="pocket-expand" title="Open full village map" aria-label="Open full village map">'+expandIcon+'</button></div>'+
    '<div id="pocket-paper">'+mapArt()+'<div class="pocket-bearing"><span class="pocket-track-label"></span><span class="pocket-range"></span><button type="button" class="pocket-next" title="Track next ingredient" aria-label="Track next ingredient">'+cycleIcon+'</button></div></div>';
  const arrow=document.createElement('div');arrow.className='quest-compass';arrow.hidden=true;arrow.setAttribute('aria-hidden','true');
  arrow.innerHTML='<svg viewBox="0 0 40 32"><path d="m5 8 17 2 4-8 11 14-11 14-4-8-17 2 5-8z" fill="#20464c" stroke="#f7e8c4" stroke-width="2.5" stroke-linejoin="round"/><path d="m20 13 7-6 7 9-7 9-7-6 7 1v-8z" fill="#ed9a59"/><path d="M11 16h11" stroke="#efe3c4" stroke-width="1.3"/></svg>';
  hud.append(panel,arrow);
  const q=s=>panel.querySelector(s),paper=q('#pocket-paper'),fold=q('.pocket-fold'),turn=q('.pocket-next');
  const route=q('.pocket-route'),goal=q('.pocket-dest'),you=q('.pocket-you'),friends=q('.pocket-friends');
  const other=q('.pocket-other-goals'),label=q('.pocket-track-label'),range=q('.pocket-range');
  const position=new Vector3(),destination=new Vector3(),guide=routeGuide();
  let folded=readFolded(),options=[],selected='',preferred='',otherSignature='',partySignature='';
  function showFold(){
    paper.hidden=folded;panel.classList.toggle('pocket-folded',folded);
    fold.setAttribute('aria-expanded',String(!folded));fold.title=folded?'Unfold pocket map':'Fold pocket map';
  }
  showFold();
  const heading=hud.querySelector('#heading'),toolbar=hud.querySelector('.hud-tools'),caption=hud.querySelector('#caption');
  function placePanel(){
    const bounds=hud.getBoundingClientRect(),captionBounds=caption.getBoundingClientRect();
    const top=Math.max(heading.getBoundingClientRect().bottom,toolbar.getBoundingClientRect().bottom)+6;
    panel.style.top=Math.max(0,top-bounds.top)+'px';
    const intersects=captionBounds.width>0&&captionBounds.right>panel.getBoundingClientRect().left;
    const bottom=intersects?captionBounds.top:bounds.bottom;
    const buttons=q('.pocket-bar').offsetHeight+q('.pocket-bearing').offsetHeight+4;
    panel.style.setProperty('--chart-room',Math.max(0,bottom-top-buttons-5)+'px');
  }
  const observer=new ResizeObserver(placePanel);
  for(const item of [hud,heading,toolbar,caption,q('.pocket-bearing')])observer.observe(item);
  placePanel();
  fold.onclick=()=>{folded=!folded;showFold();placePanel();try{localStorage.setItem(preference,folded?'folded':'open');}catch{}};
  q('.pocket-expand').onclick=onFullMap;
  function track(id){
    preferred=specimenForSite[id]||id;selected=preferred;
  }
  turn.onclick=()=>{if(options.length>1){const i=options.findIndex(o=>o.key===selected);preferred=selected=options[(i+1)%options.length].key;}};
  function update({chapter,player,party,playerId,now,camera,blocked}){
    panel.hidden=blocked;
    if(blocked){arrow.hidden=true;return;}
    options=questStops(chapter,playerId,party,now);
    let target=options.find(o=>o.key===preferred)||options.find(o=>o.key===selected);
    if(!target)target=options.slice().sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z))[0];
    selected=target?.key||'';
    const path=guide(player,target);
    turn.hidden=options.length<2;
    const nextLabel=target?.label||'Journey complete';
    if(label.textContent!==nextLabel)label.textContent=nextLabel;
    const measured=target?(path.near?'Here':Math.max(1,Math.round(path.length||Math.hypot(target.x-player.x,target.z-player.z)))+' m'):'';
    if(range.textContent!==measured)range.textContent=measured;
    const pathLine='M'+coords([[player.x,player.z],...path.points.map(p=>[p.x,p.z])]).replaceAll(' ',' L');
    if(!folded){
      route.setAttribute('d',target&&!path.near?pathLine:'');
      goal.style.display=target?'':'none';if(target)goal.setAttribute('transform',marker(target.x,target.z));
      you.setAttribute('transform',marker(player.x,player.z)+' rotate('+fixed(180-(player.facing||0)*180/Math.PI)+')');
      const remaining=options.filter(o=>o.key!==selected),signature=remaining.map(o=>o.id).join('.');
      if(signature!==otherSignature){
        other.replaceChildren(...remaining.map(o=>node('circle',{cx:px(o.x),cy:py(o.z),r:2.3,fill:'#294d50',stroke:'#ead8a4','stroke-width':1.2})));
        otherSignature=signature;
      }
      const crew=party.filter(p=>p.id!==playerId),signature2=crew.map(p=>p.id).join('.');
      if(signature2!==partySignature){friends.replaceChildren(...crew.map(()=>node('circle',{r:2.8,fill:'#9bd2cd',stroke:'#122d31','stroke-width':1.3})));partySignature=signature2;}
      crew.forEach((p,i)=>friends.children[i].setAttribute('transform',marker(p.x,p.z)));
    }
    const next=path.points[0];
    arrow.hidden=!target||path.near||!next;
    if(arrow.hidden)return;
    position.set(player.x,.14,player.z).project(camera);destination.set(next.x,.14,next.z).project(camera);
    const w=hud.clientWidth,h=hud.clientHeight,dx=(destination.x-position.x)*w/2,dy=(position.y-destination.y)*h/2,len=Math.hypot(dx,dy);
    if(len<1){arrow.hidden=true;return;}
    const clearance=Math.min(Math.max(33,Math.min(w,h)*.077),Math.max(12,len-4));
    const ax=(position.x+1)*w/2+dx/len*clearance,ay=(1-position.y)*h/2+dy/len*clearance;
    arrow.style.left=fixed(ax)+'px';arrow.style.top=fixed(ay)+'px';
    arrow.style.setProperty('--point',Math.atan2(dy,dx)+'rad');
  }
  return {update,track,dispose(){observer.disconnect();panel.remove();arrow.remove();}};
}
