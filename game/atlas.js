import {sites} from '../shared/chapter.js';
import {HOUSES,RIVER,TREES} from '../shared/terrain.js';

const names={perfumer:'Mara',still:'Bench',bellows:'Treadle',market:'Barrow',garden:'Terrace',sluice:'Chest',wheel:'Wheel',cedar:'Ferry board',fountain:'Fountain'};
const x=n=>200+n*9,z=n=>173+n*8;
export function drawAtlas(body,player,travel) {
  const marker=(p,i)=>'<g class="map-point" data-place="'+p.id+'" tabindex="0" role="button" aria-label="'+p.name+'"><title>'+p.name+'</title><circle cx="'+x(p.x)+'" cy="'+z(p.z)+'" r="8" fill="#f6ebcf" stroke="#804437"/><text x="'+x(p.x)+'" y="'+(z(p.z)+3.5)+'" font-family="Georgia,serif" font-size="10" text-anchor="middle" fill="#652e23">'+(i+1)+'</text></g>';
  body.innerHTML='<div class="map-wrap"><svg aria-label="Village plan, north at top" viewBox="25 15 350 315"><defs><clipPath id="bound"><rect x="25" y="15" width="350" height="315"/></clipPath></defs><g clip-path="url(#bound)"><path d="M0 0h400v340H0z" fill="#e8dfc6"/>'+
    '<polyline points="'+RIVER.map(p=>x(p[0])+','+z(p[1])).join(' ')+'" fill="none" stroke="#789596" stroke-width="29" stroke-linejoin="round"/>'+
    '<g fill="#c7b58c" stroke="#988259" stroke-width=".8">'+HOUSES.map(h=>'<rect transform="translate('+x(h.x)+' '+z(h.z)+') rotate('+(-h.r*180/Math.PI)+')" x="'+(-h.w*4.5)+'" y="'+(-h.d*4)+'" width="'+(h.w*9)+'" height="'+(h.d*8)+'"/>').join('')+'</g>'+
    '<g fill="#96a17d" stroke="#708061" stroke-width=".6">'+TREES.map(t=>'<circle cx="'+x(t[0])+'" cy="'+z(t[1])+'" r="'+(4.8*t[2])+'"/>').join('')+'</g>'+
    '<g fill="#605844" font-family="Georgia" font-size="11" font-style="italic"><text x="87" y="45" transform="rotate(-23 87 45)">Ferry water</text><text x="245" y="240">Market square</text></g>'+
    sites.map(marker).join('')+'<path transform="translate('+x(player.x)+' '+z(player.z)+')" d="m0-6 5 11-5-2-5 2z" fill="#343b31" stroke="white"/><text x="350" y="45" fill="#66563d" font-size="12">N ↑</text></g></svg></div>'+
    '<p class="map-key">Choose a destination to walk there</p><div class="map-list">'+sites.map((s,i)=>'<button data-place="'+s.id+'">'+(i+1)+' · '+names[s.id]+'</button>').join('')+'</div>';
  body.querySelectorAll('[data-place]').forEach(el=>{
    el.onclick=()=>travel(sites.find(s=>s.id===el.dataset.place));
    if(el.tagName.toLowerCase()==='g') el.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();el.onclick();}};
  });
}
