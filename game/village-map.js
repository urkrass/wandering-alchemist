import source from './art/village-map.webp?url';
import {chartWidth,chartHeight,chartX,chartY} from './art/chart-projection.js';

export {chartX,chartY,chartWidth};
export const chartBox=`0 0 ${chartWidth} ${chartHeight}`;
export const shift=(x,z)=>'translate('+chartX(x).toFixed(2)+' '+chartY(z).toFixed(2)+')';
export const line=points=>points.map(({x,z},i)=>(i?'L':'M')+chartX(x).toFixed(2)+' '+chartY(z).toFixed(2)).join('');

// The map and destination index share these identifiers.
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

export function baseChart(){
  return `<image class="chart-aerial" aria-hidden="true" href="${source}" width="${chartWidth}" height="${chartHeight}"/>`;
}
export const playerPin='<path class="chart-player" d="m0-7 5.6 12L0 2.4-5.6 5z"/>';
