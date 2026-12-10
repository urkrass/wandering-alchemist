import {alchemyStops} from './alchemy-field.js';
import {sites as chapterSites} from '../shared/chapter.js';
import {pathTo} from './navigation.js';
import {baseChart,chartBox,chartX,chartY,landmarks,line,playerPin,shift} from './village-map.js';
import './atlas.css';

export function drawAtlas(body,player,travel,tracked,hasAlchemy=false){
  const sites=hasAlchemy?[...chapterSites,...alchemyStops]:chapterSites;
  const marks={...landmarks,...Object.fromEntries(alchemyStops.map(site=>[site.id,site]))};
  const routes=new Map(),selectedId=tracked?.id||tracked;
  for(const site of sites){
    const points=[player,...pathTo(player.x,player.z,site.x,site.z)];
    const metres=points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-points[i].x,p.z-points[i].z),0);
    routes.set(site.id,{points,metres:Math.round(metres)});
  }
  function pin(site){
    const mark=marks[site.id],x=chartX(site.x),y=chartY(site.z);
    return `<g class="map-point" data-place="${site.id}" transform="translate(${x} ${y})" role="button" tabindex="0" aria-label="Walk to ${mark.name}">
      <title>${mark.name}</title><circle class="chart-hit" r="12"/><circle class="chart-dot" r="6.3"/>
      <text class="chart-site-label" y=".15" aria-hidden="true">${mark.number}</text></g>`;
  }
  function row(site){
    const mark=marks[site.id],{metres}=routes.get(site.id);
    return `<button type="button" data-place="${site.id}" aria-label="Walk to ${mark.name}, ${metres} metres">
      <span class="atlas-number" aria-hidden="true">${mark.number}</span>
      <span class="atlas-landmark">${mark.name}</span><span class="atlas-metre">${metres} m</span></button>`;
  }
  body.innerHTML=`<div class="atlas-content"><div class="atlas-map-column">
    <div class="atlas-map map-wrap"><svg class="village-chart" viewBox="${chartBox}" role="group" aria-label="Village map, north at top. Choose a numbered landmark to walk there.">
      ${baseChart()}<path class="chart-itinerary route-underlay"/><path class="chart-itinerary route-overlay"/>${sites.map(pin).join('')}
      <g transform="${shift(player.x,player.z)} rotate(${180-(player.facing||0)*180/Math.PI})"><title>Your location</title>${playerPin}</g>
    </svg>
    <span class="chart-north" aria-label="North is up">N <span aria-hidden="true">↑</span></span><span class="chart-scale">5 m</span></div>
    <div class="atlas-preview"><span class="atlas-user-key"><i aria-hidden="true"></i>You</span><span class="atlas-route-summary"></span></div>
    </div><section class="atlas-index" aria-label="Destinations">
      <h3>Destinations</h3><div class="map-list">${sites.map(row).join('')}</div>
    </section></div>`;
  const summary=body.querySelector('.atlas-route-summary');
  let shown='';
  function preview(id){
    if(id===shown)return;
    const route=routes.get(id);
    if(!route)return;
    shown=id;
    for(const p of body.querySelectorAll('.chart-itinerary'))p.setAttribute('d',line(route.points));
    for(const el of body.querySelectorAll('[data-place]'))el.classList.toggle('route-selected',el.dataset.place===id);
    summary.textContent=marks[id].name+' · '+route.metres+' m';
  }
  for(const el of body.querySelectorAll('[data-place]')){
    const id=el.dataset.place;
    el.onfocus=()=>preview(id);el.onpointerenter=e=>{if(e.pointerType==='mouse')preview(id);};
    el.onclick=()=>travel(sites.find(s=>s.id===id));
    if(el.tagName.toLowerCase()==='g')el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.onclick();}};
  }
  preview(routes.has(selectedId)?selectedId:'perfumer');
}
