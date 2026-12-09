import {sites} from '../shared/chapter.js';
import {pathTo} from './navigation.js';
import {baseChart,chartBox,chartX,chartY,glyph,landmarks,line,playerPin,shift} from './village-map.js';
import './atlas.css';

export function drawAtlas(body,player,travel,tracked){
  const routes=new Map(),selectedId=tracked?.id||tracked;
  for(const site of sites){
    const points=[player,...pathTo(player.x,player.z,site.x,site.z)];
    const metres=points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-points[i].x,p.z-points[i].z),0);
    routes.set(site.id,{points,metres:Math.round(metres)});
  }
  function pin(site){
    const spot=landmarks[site.id],x=chartX(site.x),y=chartY(site.z);
    return '<g class="map-point" data-place="'+site.id+'" role="button" tabindex="0" aria-label="Walk to '+spot.name+'"><title>'+site.name+'</title>'+
      '<circle class="chart-hit" cx="'+x+'" cy="'+y+'" r="10"/><circle class="chart-dot" cx="'+x+'" cy="'+y+'" r="4.3"/>'+
      '<text class="chart-site-label" text-anchor="'+(spot.dx>0?'start':'end')+'" x="'+(x+spot.dx)+'" y="'+(y+spot.dy)+'">'+spot.name+'</text></g>';
  }
  function row(site){
    const mark=landmarks[site.id];
    return '<button type="button" data-place="'+site.id+'" aria-label="Walk to '+mark.name+', '+routes.get(site.id).metres+' metres"><span class="atlas-symbol">'+glyph(mark.icon)+'</span><span class="atlas-landmark"><strong>'+mark.name+'</strong><small>'+mark.zone+'</small></span><span class="atlas-metre">'+routes.get(site.id).metres+' m</span></button>';
  }
  body.innerHTML='<div class="atlas-content"><div class="atlas-map-column"><div class="atlas-map map-wrap"><svg class="village-chart" viewBox="'+chartBox+'" role="group" aria-label="Village map, north at top. Choose a landmark to walk there.">'+
    baseChart()+'<path class="chart-itinerary route-underlay"/><path class="chart-itinerary route-overlay"/>'+sites.map(pin).join('')+
    '<g transform="'+shift(player.x,player.z)+' rotate('+(180-(player.facing||0)*180/Math.PI)+')"><title>Your location</title>'+playerPin+'</g></svg>'+
    '<span class="chart-north" aria-label="North is up">N <span aria-hidden="true">↑</span></span><span class="chart-scale">5 m</span></div>'+
    '<div class="atlas-preview"><span class="atlas-user-key"><i></i>You</span><span class="atlas-route-summary"></span></div></div><section class="atlas-index" aria-label="Destinations"><h3>Walk to a destination</h3><div class="map-list">'+sites.map(row).join('')+'</div></section></div>';
  const summary=body.querySelector('.atlas-route-summary');
  let shown='';
  function preview(id){
    if(id===shown)return;
    const route=routes.get(id);
    if(!route)return;
    shown=id;
    for(const p of body.querySelectorAll('.chart-itinerary'))p.setAttribute('d',line(route.points));
    for(const el of body.querySelectorAll('[data-place]'))el.classList.toggle('route-selected',el.dataset.place===id);
    summary.textContent=landmarks[id].name+' · '+route.metres+' m';
  }
  for(const el of body.querySelectorAll('[data-place]')){
    const id=el.dataset.place;
    el.onfocus=()=>preview(id);el.onpointerenter=e=>{if(e.pointerType==='mouse')preview(id);};
    el.onclick=()=>travel(sites.find(s=>s.id===id));
    if(el.tagName.toLowerCase()==='g')el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.onclick();}};
  }
  preview(routes.has(selectedId)?selectedId:'perfumer');
}
