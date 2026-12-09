import {ROADS} from './art/street-plan.js';
import {HOUSES,RIVER,TREES} from '../shared/terrain.js';

export const chartBox='0 0 410 342';
export const chartX=x=>205+x*10;
export const chartY=z=>177+z*10;
export const shift=(x,z)=>'translate('+chartX(x).toFixed(2)+' '+chartY(z).toFixed(2)+')';
export const line=points=>points.map(({x,z},i)=>(i?'L':'M')+chartX(x).toFixed(2)+' '+chartY(z).toFixed(2)).join('');
const fromPairs=pairs=>line(pairs.map(([x,z])=>({x,z})));

// Label offsets are cartographic callouts. Each pin stays on its surveyed site.
export const landmarks={
  perfumer:{name:'Mara',zone:'Perfumery',icon:'person',dx:7,dy:15},
  still:{name:'Blending bench',zone:'Perfumery',icon:'flask',dx:3,dy:-10},
  bellows:{name:'Air treadle',zone:'Perfumery',icon:'wind',dx:-10,dy:12},
  market:{name:'Orange barrow',zone:'Market square',icon:'orange',dx:10,dy:12},
  garden:{name:'Lavender terrace',zone:'East gardens',icon:'flower',dx:-8,dy:-11},
  sluice:{name:'Ferry chest',zone:'Ferry landing',icon:'chest',dx:9,dy:12},
  wheel:{name:'Sluice wheel',zone:'Ferry landing',icon:'wheel',dx:-8,dy:15},
  cedar:{name:'Old ferry board',zone:'Ferry landing',icon:'board',dx:9,dy:-4},
  fountain:{name:'Fountain',zone:'Market square',icon:'drop',dx:10,dy:9}
};
const symbols={
  person:'<circle cx="12" cy="8" r="3"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/>',
  flask:'<path d="M9 3h6m-5 0v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8"/>',
  wind:'<path d="M3 9h11c5 0 4-7 0-6M3 13h15c4 0 4 6 0 6M4 17h5"/>',
  orange:'<circle cx="12" cy="14" r="7"/><path d="M12 7c1-4 4-5 7-4-1 3-3 4-7 4z"/>',
  flower:'<path d="M6 21 16 4M10 15c-4-1-4-4-4-5 3 0 5 2 5 3m2-4c-2-2-2-4-1-6 3 1 3 4 2 6m-3 5c4 0 7-3 7-5-4 0-6 2-7 5z"/>',
  chest:'<path d="M3 10h18v10H3zM3 10l3-5h12l3 5M10 10v4h4v-4"/>',
  wheel:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 4v6m0 4v6M4 12h6m4 0h6"/>',
  board:'<path d="M4 4h16v12H4zM7 20v-4m10 4v-4M8 8h8m-8 4h5"/>',
  drop:'<path d="M12 3c-2 4-6 8-6 12a6 6 0 0 0 12 0c0-4-4-8-6-12z"/>',
  map:'<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zm6-2v15m6-12v15"/>',
  expand:'<path d="M14 4h6v6m0-6-9 9M9 5H4v15h15v-5"/>',
  cycle:'<path d="M4 8h15m-4-4 4 4-4 4m4 4H4m4-4-4 4 4 4"/>',
  chevron:'<path d="m6 14 6-6 6 6"/>',
  walk:'<circle cx="14" cy="4" r="1.5"/><path d="m7 12 4-4 4 1 2 4 3 1m-7-4-2 6-4 5m5-7 4 3 1 4"/>'
};
export const glyph=(key,size=20)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+symbols[key]+'</svg>';
export function baseChart(compact=false){
  const roads=ROADS.map(lane=>'<path d="'+fromPairs(lane)+'"/>').join('');
  const homes=HOUSES.map(h=>'<rect transform="'+shift(h.x,h.z)+' rotate('+(-h.r*180/Math.PI).toFixed(1)+')" x="'+(-h.w*5)+'" y="'+(-h.d*5)+'" width="'+h.w*10+'" height="'+h.d*10+'" rx="2"/>').join('');
  const trees=TREES.map(([x,z,s])=>'<circle cx="'+chartX(x)+'" cy="'+chartY(z)+'" r="'+(s*6)+'"/>').join('');
  const water=fromPairs(RIVER);
  return '<rect class="chart-land" width="410" height="342"/><g class="chart-green"><path d="M-8-4h135l-15 62-53 20L0 65zM239 13l49-17h70l39 57-24 53-48-6-41 16-36-28zM251 239l37-8 21 20 72 7 38 35v56H268l-20-44z"/></g>'+
    '<path class="chart-bank" d="'+water+'"/><path class="chart-water" d="'+water+'"/><g class="chart-road-line">'+roads+'</g><g class="chart-road">'+roads+'</g>'+
    '<g class="chart-buildings">'+homes+'</g><g class="chart-trees">'+trees+'</g>'+
    (compact?'<g class="chart-small-label"><text x="21" y="72" transform="rotate(-13 21 72)">Ferry</text><text x="291" y="61">Gardens</text><text x="201" y="238">Square</text></g>':'<g class="chart-district"><text x="29" y="67" transform="rotate(-13 29 67)">Ferry landing</text><text x="265" y="56">East gardens</text><text x="47" y="165">Perfumery</text><text x="216" y="267">Market square</text></g>');
}
export const playerPin='<path class="chart-player" d="m0-7 5.6 12L0 2.4-5.6 5z"/>';
