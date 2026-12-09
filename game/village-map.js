import {ROADS} from './art/street-plan.js';
import {HOUSES,RIVER,TREES} from '../shared/terrain.js';

export const chartBox='0 0 410 342';
export const chartX=x=>205+x*10;
export const chartY=z=>177+z*10;
export const shift=(x,z)=>'translate('+chartX(x).toFixed(2)+' '+chartY(z).toFixed(2)+')';
export const line=points=>points.map(({x,z},i)=>(i?'L':'M')+chartX(x).toFixed(2)+' '+chartY(z).toFixed(2)).join('');
const fromPairs=pairs=>line(pairs.map(([x,z])=>({x,z})));

// The same numbers are printed on the plan and in its destination index.
export const landmarks={
  perfumer:{number:1,name:'Mara'},
  still:{number:2,name:'Blending bench'},
  bellows:{number:3,name:'Air treadle'},
  market:{number:4,name:'Orange barrow'},
  garden:{number:5,name:'Lavender terrace'},
  sluice:{number:6,name:'Ferry chest'},
  wheel:{number:7,name:'Sluice wheel'},
  cedar:{number:8,name:'Old ferry board'},
  fountain:{number:9,name:'Fountain'}
};
const symbols={
  map:'<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zm6-2v15m6-12v15"/>',
  expand:'<path d="M14 4h6v6m0-6-9 9M9 5H4v15h15v-5"/>',
  cycle:'<path d="M4 8h15m-4-4 4 4-4 4m4 4H4m4-4-4 4 4 4"/>',
  chevron:'<path d="m6 14 6-6 6 6"/>'
};
export const glyph=(key,size=20)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+symbols[key]+'</svg>';
function roof({x,z,w,d,r,id}){
  const halfWidth=w*5,halfDepth=d*5;
  return `<g transform="${shift(x,z)} rotate(${(-r*180/Math.PI).toFixed(1)})" class="chart-roof ${id==='perfumery'?'chart-perfumery':''}">
    <rect x="${-halfWidth}" y="${-halfDepth}" width="${2*halfWidth}" height="${2*halfDepth}"/>
    <path class="chart-roof-shade" d="M${-halfWidth} 0h${2*halfWidth}v${halfDepth}h${-2*halfWidth}Z"/>
    <path d="M${-halfWidth} 0H${halfWidth}"/></g>`;
}
function bridge(x,z,width,length,turn=0){
  const r=width/2,d=length/2;
  const boards=Array.from({length:Math.floor(length/4)},(_,i)=>`M${-r} ${-d+4*(i+1)}H${r}`).join('');
  return `<g class="chart-bridge" transform="${shift(x,z)} rotate(${turn})">
    <rect x="${-r}" y="${-d}" width="${width}" height="${length}"/>
    <path d="${boards}"/></g>`;
}
function canopy([x,z,size,species]){
  if(species==='cypress'){
    return `<g transform="${shift(x,z)} scale(${size})"><path d="M0-6 3.6 4h-7.2Z"/><path d="M0 1v5"/></g>`;
  }
  return `<g transform="${shift(x,z)} scale(${size})"><path d="M-4-2q-2-2 1-4 2-1 4 .5 4-1 5 2 2 3-1 5 0 4-4 4-2 1-4-2-4 1-4-2-1-3 3-4Z"/><path d="M0 3V0l-2-1m2 1 2-2"/></g>`;
}
function terrace(){
  return `<g class="chart-terrace" transform="${shift(9.15,-9.12)} rotate(11)">
    <rect x="-20" y="-9" width="40" height="18"/>
    <path d="M-15-5v10m6-10v10m6-10v10m6-10v10m6-10v10m6-10v10"/></g>`;
}
const roads=ROADS.map(lane=>'<path d="'+fromPairs(lane)+'"/>').join('');
const homes=HOUSES.map(roof).join('');
const trees=TREES.map(canopy).join('');
const water=fromPairs(RIVER);
const bridges=bridge(-15.1,-9.5,19.5,58,-1)+bridge(-7.48,-16,19.5,58,90);
const garden=terrace();
export function baseChart(compact=false){
  return `<g class="chart-survey" aria-hidden="true">
    <rect class="chart-land" width="410" height="342"/>
    <path class="chart-bank" d="${water}"/><path class="chart-water" d="${water}"/>
    <path class="chart-current" d="${water}"/>
    <g class="chart-road-line">${roads}</g><g class="chart-road">${roads}</g>${bridges}
    <g class="chart-buildings">${homes}</g><g class="chart-trees">${trees}</g>${garden}
    <g class="chart-fountain" transform="${shift(1.1,-1.57)}"><circle r="11"/><circle r="7.8"/><circle r="2.2"/></g>
    ${compact?'':`<g class="chart-district">
      <text x="29" y="76" transform="rotate(-12 29 76)">Ferry landing</text>
      <text x="258" y="76">East gardens</text>
      <text x="82" y="161">Perfumery</text>
      <text x="209" y="268">Market square</text>
    </g>`}
  </g>`;
}
export const playerPin='<path class="chart-player" d="m0-7 5.6 12L0 2.4-5.6 5z"/>';
