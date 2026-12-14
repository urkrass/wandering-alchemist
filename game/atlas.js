import {alchemyStops} from './alchemy-field.js';
import {sites as chapterSites} from '../shared/chapter.js';
import {pathTo} from './navigation.js';
import {baseChart,chartBox,chartWidth,chartX,chartY,landmarks,line,playerPin,shift} from './village-map.js';
import './atlas.css';

export function drawAtlas(body,player,travel,tracked,hasAlchemy=false){
  const sites=hasAlchemy?[...chapterSites,...alchemyStops]:chapterSites;
  const village=sites.filter(site=>site.page!=='gather');
  const field=sites.filter(site=>site.page==='gather');
  const regions=[
    {name:'Northmill Mine',direction:'NW',x:-19,z:-25,stops:field.filter(s=>s.z<0)},
    {name:'Hazelwood &amp; Meadow',direction:'SE',x:18.5,z:25.6,stops:field.filter(s=>s.z>=0)}
  ];
  const marks={...landmarks,...Object.fromEntries(alchemyStops.map(site=>[site.id,site]))};
  // Index distances are direct. Search the walkable grid only for a route
  // the traveller previews, and reuse it if they hover the same pin again.
  const distance=site=>Math.hypot(site.x-player.x,site.z-player.z);
  const routes=new Map(),selectedId=tracked?.id||tracked;
  function routeFor(site){
    if(routes.has(site.id))return routes.get(site.id);
    const points=[player,...pathTo(player.x,player.z,site.x,site.z)];
    const metres=points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-points[i].x,p.z-points[i].z),0);
    const route={points,metres:Math.round(metres)};
    routes.set(site.id,route);
    return route;
  }
  function pin(site){
    const mark=marks[site.id],x=chartX(site.x),y=chartY(site.z);
    return `<g class="map-point${site.page==='gather'?' field-point':''}" data-place="${site.id}" transform="translate(${x} ${y})" role="button" tabindex="0" aria-label="Walk to ${mark.name}">
      <title>${mark.name}</title><circle class="chart-hit" r="17"/><circle class="chart-dot" r="9.1"/>
      <text class="chart-site-label" y=".15" aria-hidden="true">${mark.number}</text></g>`;
  }
  function row(site){
    const mark=marks[site.id],metres=Math.round(distance(site));
    return `<button type="button" data-place="${site.id}" aria-label="Walk to ${mark.name}, about ${metres} metres away">
      <span class="atlas-number" aria-hidden="true">${mark.number}</span>
      <span class="atlas-landmark">${mark.name}</span><span class="atlas-metre" title="Direct distance">≈${metres} m</span></button>`;
  }
  const labels=field.length?regions.map(r=>`<text class="atlas-region" transform="${shift(r.x,r.z)}">${r.name}</text>`).join(''):'';
  const index=field.length?`<div class="frame-tabs" role="group" aria-label="Show destinations">
        <button type="button" data-view="village">Village</button>
        <button type="button" data-view="field">Gather</button>
      </div>`:'<h3>Destinations</h3>';
  body.innerHTML=`<div class="atlas-content"><div class="atlas-map-column">
    <div class="atlas-map map-wrap"><svg class="village-chart" viewBox="${chartBox}" role="group" aria-label="Village map, north at top. Choose a landmark to walk there.">
      ${baseChart()}${labels}<path class="chart-itinerary route-underlay"/><path class="chart-itinerary route-overlay"/>${sites.map(pin).join('')}
      <g transform="${shift(player.x,player.z)} rotate(${180-(player.facing||0)*180/Math.PI}) scale(1.45)" pointer-events="none"><title>Your location</title>${playerPin}</g>
    </svg>
    <span class="chart-north" aria-label="North is up">N <span aria-hidden="true">↑</span></span><span class="chart-scale" style="width:${100*(chartX(5)-chartX(0))/chartWidth}%">5 m</span></div>
    <div class="atlas-preview"><span class="atlas-user-key"><i aria-hidden="true"></i>You</span><span class="atlas-route-summary"></span></div>
    </div><section class="atlas-index" aria-label="Destinations">
      ${index}
      <div class="map-list" data-list="village">${village.map(row).join('')}</div>
      <div class="map-list" data-list="field" hidden>${regions.map(r=>
        `<h3><span>${r.direction}</span>${r.name}</h3>${r.stops.map(row).join('')}`
      ).join('')}</div>
    </section></div>`;
  const summary=body.querySelector('.atlas-route-summary');
  let shown='';
  function preview(id){
    if(id===shown)return;
    const route=routeFor(sites.find(s=>s.id===id));
    shown=id;
    for(const p of body.querySelectorAll('.chart-itinerary'))p.setAttribute('d',line(route.points));
    for(const el of body.querySelectorAll('[data-place]'))el.classList.toggle('route-selected',el.dataset.place===id);
    const entry=body.querySelector('.map-list .route-selected');
    if(entry){
      const metres=entry.querySelector('.atlas-metre');
      metres.textContent=route.metres+' m';
      metres.title='Walking distance';
      entry.setAttribute('aria-label',`Walk to ${marks[id].name}, ${route.metres} metres`);
    }
    summary.textContent=marks[id].name+' · '+route.metres+' m walk';
  }
  for(const el of body.querySelectorAll('[data-place]')){
    const id=el.dataset.place;
    el.onfocus=()=>preview(id);el.onpointerenter=e=>{if(e.pointerType==='mouse')preview(id);};
    el.onclick=()=>travel(sites.find(s=>s.id===id));
    if(el.tagName.toLowerCase()==='g')el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.onclick();}};
  }
  const buttons=body.querySelectorAll('[data-view]');
  function showList(view){
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.view===view));
    for(const list of body.querySelectorAll('[data-list]'))list.hidden=list.dataset.list!==view;
  }
  for(const button of buttons)button.onclick=()=>{
    const view=button.dataset.view;
    const group=view==='field'?field:village;
    showList(view);
    if(!group.some(s=>s.id===shown)){
      const nearest=group.reduce((a,b)=>distance(a)<=distance(b)?a:b);
      preview(group.find(s=>s.id===selectedId)?.id||nearest.id);
    }
  };
  showList(field.some(s=>s.id===selectedId)?'field':'village');
  preview(sites.some(s=>s.id===selectedId)?selectedId:'perfumer');
}
