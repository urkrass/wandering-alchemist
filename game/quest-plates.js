// SVG object diagrams share the same URLs in the web and single-file builds.
const art = import.meta.glob('./art/quest/*.svg', {query:'?url',import:'default',eager:true});
export const images = {
  orange:'A curl of orange rind and cut fruit',
  lavender:'A flowering sprig tied with violet thread',
  vanilla:'Two cured vanilla pods tied with a single thread',
  chest:'The ferryman’s parcel chest',
  sluice:'The sluice wheel and threaded spindle',
  flask:'The glass flacon for First Ferry',
  treadle:'The foot-operated bellows and air nozzle'
};
export function plate(id,cls='') {
  const src=art['./art/quest/'+id+'.svg'];
  return src ? `<img src="${src}" alt="${images[id]}" class="wa-art ${cls}" draggable="false">` : '';
}

const iconPaths={
  location:'<path d="M19 10c0 4.8-7 11-7 11S5 14.8 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/>',
  book:'<path d="M3 5c3.2-1 6.2-.4 9 1.4C14.8 4.6 17.8 4 21 5v13c-3.2-1-6.2-.4-9 1.4C9.2 17.6 6.2 17 3 18zM12 6.4v13"/>',
  check:'<path d="m5 12 4.5 4.5L19 7"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11.5v5M12 7.8v.1"/>',
  route:'<path d="m4 10 16-6-6 16-2.4-7.6z"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  left:'<path d="m15 5-7 7 7 7"/>',
  right:'<path d="m9 5 7 7-7 7"/>',
  touch:'<path d="M10.5 13V6a1.5 1.5 0 1 1 3 0v5l1-.7c.8-.4 1.6-.2 2.1.4l1-.1c1.5-.1 2.7 1.1 2.4 2.7l-.7 3.6c-.3 1.8-1.8 3.1-3.7 3.1h-2.2c-1.4 0-2.4-.6-3.2-1.6l-3.8-4.5c-.5-.6-.3-1.6.4-2 1.3-.6 2.7 1 3.7 2.1"/>'
};
export function icon(name) {
  return `<svg class="wa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]}</svg>`;
}

export const specimens={
  orange:{title:'Orange peel',where:'Market barrow',site:'market',who:'Market square',hint:'Flex the coloured rind until a bead of oil marks the wrapping.',tone:'#b06037',stitches:3},
  lavender:{title:'Lavender',where:'Garden terrace',site:'garden',who:'Inès, the gardener',hint:'Find the flower head that Inès tied with violet thread.',tone:'#755a79',stitches:2},
  vanilla:{title:'Vanilla pod',where:'Ferry chest',site:'sluice',who:'Neri, the ferryman',hint:'Work the sluice wheel to free Neri’s sealed parcel.',tone:'#71503b',stitches:1}
};
export function stitching(id){
  const s=specimens[id];
  return `<span class="wa-stitches" style="--thread:${s.tone}" aria-label="${s.stitches} ${s.stitches===1?'stitch':'stitches'}">${'<i aria-hidden="true"></i>'.repeat(s.stitches)}</span>`;
}
export function collection(c,selected='',{summary=true,lead=''}={}) {
  const heading=summary?`<div class="wa-subhead"><h3>Elise’s specimens</h3><span>${c.items.length} of 3 collected</span></div>`:'';
  return `<div class="wa-collection">${heading}<div class="wa-triptych">${Object.entries(specimens).map(([id,s])=>{
    const has=c.items.includes(id);
    const isNext=id===lead&&!has;
    const badge=has?`<span class="wa-taken">${icon('check')}</span>`:isNext?`<span class="wa-specimen-next">${icon('route')}</span>`:'';
    const status=has?' aria-description="Collected"':isNext?' aria-description="Next specimen"':'';
    return `<button type="button" class="wa-specimen-button${id===selected?' is-selected':''}${isNext?' is-next':''}" data-kind="inspect-sample" data-value="${id}" aria-pressed="${id===selected}" aria-label="Inspect ${s.title} at the ${s.where}"${status}><span class="wa-mount">${plate(id)}${badge}</span><strong>${s.title}</strong><small>${s.where}</small></button>`;
  }).join('')}</div></div>`;
}
export function mechanism(left,right,active,labels,control) {
  function instrument(id){
    if(control?.id!==id)return plate(id);
    return `<button type="button" class="wa-instrument" data-kind="action" data-type="${control.type}" data-target="${control.target}" aria-label="${control.label}">${plate(id)}<span class="wa-touch-tip">${icon('touch')}</span></button>`;
  }
  return `<div class="wa-mechanism ${active?'is-working':''}"><figure class="${control?.id===left?'is-local':''}">${instrument(left)}<figcaption><b>${labels[0]}</b><small>${labels[1]}</small></figcaption></figure><span class="wa-linkage" aria-hidden="true">${icon('arrow')}</span><figure class="${control?.id===right?'is-local':''}">${instrument(right)}<figcaption><b>${labels[2]}</b><small>${labels[3]}</small></figcaption></figure></div>`;
}
const orangeParts=[
  {id:'flesh',label:'Flesh',action:'Press the flesh',x:104,y:32,color:'#efa34b'},
  {id:'pith',label:'Pith',action:'Press the pith',x:131,y:72,color:'#fff2c5'},
  {id:'rind',label:'Rind',action:'Flex the coloured rind',x:125,y:112,color:'#d77938'},
];
const fleshSegments=Array.from({length:9},(_,index)=>`<g transform="rotate(${index*40})">
  <path d="M0-4C-5-13-11-30-15-44Q-1-51 15-44C12-31 6-14 0-4Z" fill="${['#efa34b','#f4ac52','#ef9c46'][index%3]}"/>
  <path d="M0-13Q-2-28-5-42M3-18L3-37M7-26l4-13M-5-26l-5-11M-1-20l1-11" fill="none" stroke="#fbd891" stroke-width=".85" stroke-linecap="round"/>
</g>`).join('');
const rindPores=Array.from({length:44},(_,index)=>{
  const turn=index*360/44+(index%4-1.5)*.9;
  return `<circle cy="${-(63+index%4*.73)}" r="${.44+index%3*.2}" transform="rotate(${turn})"/>`;
}).join('');

export function crossSection(pressed){
  const guides=orangeParts.map(({id,x,y,color})=>`<g data-layer="${id}"><path d="M${x} ${y}H161"/><circle cx="${x}" cy="${y}" r="2.6" fill="${color}"/></g>`).join('');
  const labels=orangeParts.map(({id,label,action,y,color})=>`<button type="button" aria-label="${action}" aria-pressed="${pressed===id}" data-kind="tab" data-value="${id}" style="--fruit-label-y:${y/144*100}%;--fruit-swatch:${color}">${label}</button>`).join('');
  const pressMark=pressed==='flesh'
    ?'<ellipse cx="-13" cy="-7" rx="16" ry="9" transform="rotate(-28)" fill="#b46531" opacity=".48"/>'
    :pressed==='pith'?'<path d="M-52 21Q-47 34-34 46" stroke="#9a8664" stroke-width="4" stroke-linecap="round" fill="none" opacity=".55"/>':'';

  return `<div class="wa-cross-section">
    <svg viewBox="0 0 216 144" aria-hidden="true">
      <g transform="translate(74 72)" class="wa-fruit-regions">
        <circle data-kind="tab" data-value="rind" r="67" fill="#d77938" stroke="#854628" stroke-width="1.15"/>
        <g pointer-events="none" fill="#7c3f29" opacity=".5">${rindPores}</g>
        <circle data-kind="tab" data-value="pith" r="60" fill="#fff2c5" stroke="#a96739" stroke-width=".7"/>
        <circle data-kind="tab" data-value="flesh" r="52" fill="#ffde98" stroke="#d69650" stroke-width=".65"/>
        <g pointer-events="none">${fleshSegments}<circle r="3.5" fill="#fff2c5"/>${pressMark}</g>
      </g>
      <g class="wa-fruit-guides" pointer-events="none" fill="none" stroke="#696b4b" stroke-width=".95" stroke-linecap="round">${guides}</g>
    </svg>
    <div class="wa-fruit-labels" role="group" aria-label="Layers of the orange">${labels}</div>
  </div>`;
}
const cedarLines={
  rain:['The rain','Begin with what the rain could not wash away.','<path d="M12 2C10 5.5 8.6 6.9 8.6 9a3.4 3.4 0 0 0 6.8 0C15.4 6.9 14 5.5 12 2ZM5.8 8l-2 4.6m15.6-4.7-2 4.6M9 16.9c1.2-.9 4.7-.9 6 0m5.7 1.5a8.7 2.8 0 1 1-17.4 0 8.7 2.8 0 0 1 17.4 0Z"/>'],
  paper:['The paper','Lay the three papers out from dawn to dusk.','<path d="M5.2 5.1 16 3.3l3.3 3.3 1 12.8-12.9 2L5.2 5.1ZM16 3.3l.7 4.2 2.6-.9M8.7 10.9l7.5-1.1m-7 4.5 7.5-1.1M6 19.5l-3.1-.3 1-15.7L14.7 2"/>'],
  spark:['The spark','Finish with the spark that vanishes first.','<path d="M12.3 21.5c-3.6.3-6.9-2-6.8-5.5.1-2.3 1.8-3.9 3-5.4.1 2 1 2.9 2 3.2-1-4.4 2.1-6.1 3.1-9.4 2.6 2.8 5.1 6.4 4.7 10.7-.2 3.3-2.7 6.1-6 6.4Zm-.4-.4c-1.7-.5-2.4-1.7-2.1-3.2.2-1.1 1-1.7 1.7-2.9.8 1 2.8 2.1 2.7 3.6-.1 1.3-1 2.1-2.3 2.5ZM7 4v3M5.5 5.5h3M18.5 3l1.2-1.1"/>']
};
export function rubbings(c,lead='') {
  return `<div class="wa-rubbings">${Object.entries(cedarLines).map(([id,[name,words,shape]])=>{
    const symbol=`<span class="wa-rub-symbol"><svg class="wa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shape}</svg></span>`;
    if(c.inscriptions.includes(id))return `<div class="wa-rub revealed">${symbol}<span class="wa-rub-caption"><strong>${name}</strong><span class="wa-rub-words">${words}</span></span><span class="wa-rub-mark">${icon('check')}</span></div>`;
    return `<button type="button" class="wa-rub latent${id===lead?' is-next':''}" aria-label="Rub the carving · ${name}" data-kind="action" data-type="rubbing" data-target="cedar" data-value="${id}">${symbol}<span class="wa-rub-caption"><strong>${name}</strong></span></button>`;
  }).join('')}</div>`;
}
export function routeButton(id,label){return `<button class="wa-route game-button game-button--secondary" data-kind="track" data-value="${id}" type="button">${icon('route')}${label}</button>`;}
