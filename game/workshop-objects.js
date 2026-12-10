// The source bottles share a shelf but each is made from a different mould.
const vessels = {
  orange: {
    body:'M36 27h16v15c0 9 17 12 20 28 3 17-3 32-11 34H27c-9-2-15-16-12-34 3-16 21-19 21-28z',
    stopper:22,tag:64,fluid:'#de842b',edge:'#844819',tint:'#f1c976',
    motif:'<circle cx="44" cy="73" r="6"/><path d="m44 67 0 12m-6-6 12 0m-10-4 8 8m0-8-8 8"/>',
  },
  lavender: {
    body:'M37 14h14v25l9 8 3 5v47l-5 5H30l-5-5V52l3-5 9-8z',
    stopper:9,tag:56,fluid:'#9a78ac',edge:'#65506c',tint:'#e0cfe2',
    motif:'<path d="m40 77 8-17m-4 9q-9-2-5-6 5 1 5 6zm2-5q2-7 6-5 0 5-6 5z"/>',
  },
  vanilla: {
    body:'M35 35h18v10l10 5 8 10v35l-7 9H25l-8-9V60l8-10 10-5z',
    stopper:30,tag:65,fluid:'#a57244',edge:'#6b462d',tint:'#dfc8a7',
    motif:'<path d="M36 78q4-10 13-10 4 2 4-3m-14 15q8-11 14-9"/>',
  },
  blend: {
    body:'M36 22h16v16c0 9 20 14 20 39 0 16-10 25-20 27H36c-10-2-20-11-20-27 0-25 20-30 20-39z',
    stopper:17,tag:65,fluid:'#d09239',edge:'#3f655a',tint:'#a1c4b2',
  }
};
export function shelfBottle(id,fill=.61,closed=true){
  const s=vessels[id], prefix='workshop-'+id, y=99-46*fill;
  const clip='clip-path="url(#'+prefix+'-clip)"';
  const label=id==='blend'?'':`<g fill="none" stroke="${s.edge}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">
    <path d="M24 ${s.tag}q18-4 40 0v22q-20 4-40 0z" fill="#f3e7c7" stroke="#877952" ${clip}/>
    ${s.motif}
    </g>`;
  const neck=id==='vanilla'?22:19;
  const flare=id==='blend'?'#bce2db':'#eee8d2';
  return `<svg class="wa-shop-bottle wa-flacon" viewBox="0 0 88 110" aria-hidden="true" draggable="false">
    <defs><clipPath id="${prefix}-clip"><path d="${s.body}"/></clipPath>
      <linearGradient id="${prefix}-glass"><stop stop-color="${s.edge}"/><stop offset=".13" stop-color="${s.tint}"/><stop offset=".28" stop-color="${flare}"/><stop offset=".63" stop-color="${s.tint}"/><stop offset=".94" stop-color="${s.edge}"/></linearGradient>
      <linearGradient id="${prefix}-liquid"><stop stop-color="${s.edge}"/><stop offset=".25" stop-color="${s.fluid}"/><stop offset=".75" stop-color="${s.fluid}"/><stop offset="1" stop-color="${s.edge}"/></linearGradient>
    </defs>
    <ellipse cx="44" cy="105" rx="29" ry="3.4" fill="#2c352d" opacity=".25"/>
    <path d="${s.body}" fill="url(#${prefix}-glass)" stroke="#35453b" stroke-width="1.8" stroke-linejoin="round"/>
    ${fill>0?`<g ${clip}><path d="M12 ${y}q31 5 64 0v53H12z" fill="url(#${prefix}-liquid)"/><ellipse cx="44" cy="${y}" rx="34" ry="3" fill="${s.fluid}" stroke="${s.edge}" stroke-width=".8"/></g>`:''}
    ${label}
    <path d="M24 58q5-8 11-10m-12 14v13m6 20q-4-3-4-9" fill="none" stroke="#fff7dd" opacity=".7" stroke-width="2.3" stroke-linecap="round" ${clip}/>
    <path d="M23 99q21 6 43 0" fill="none" stroke="#f3e9c5" stroke-width="1.2" ${clip}/>
    ${closed?`<path d="M${44-neck/2} ${s.stopper-3}q9-2 ${neck} 0l-1.5 8h-${neck-3}z" fill="${id==='blend'?'#bdbaa4':'#a67b4c'}" stroke="#574a35" stroke-width="1.5"/>
    <path d="M37 ${s.stopper-.7}l3 2m4-2 2 3m2-3 2 2" stroke="#d3af72" stroke-width="1"/>`:''}
    <rect x="${43-neck/2}" y="${s.stopper+4}" width="${neck+2}" height="4.6" rx="1.4" fill="${s.tint}" stroke="#536358" stroke-width="1.2"/>
    </svg>`;
}

export function inkStrips(ids,names,readings){
  const strengths=['gone','trace','faint','light','clear','strong'];
  const inks={orange:'#c36d2f',lavender:'#886c94',vanilla:'#765439'};
  return '<div class="wa-drying-board"><div class="wa-drying-strips">'+ids.map((id,i)=>{
    const strength=readings[i],color=inks[id],amount=strength?Math.min(1,.19+strength*.15):0;
    return `<div class="wa-paper-strip wa-strip-${id}" aria-label="${names[id].title}, ${strengths[strength]}"><span class="wa-strip-pin"></span>
      <svg class="wa-scent-mark" viewBox="0 0 60 48" aria-hidden="true"><g opacity="${amount}" fill="${color}">
        <path d="M6 31c-3-7 2-14 7-15 2-6 8-7 14-6 5-4 13-2 16 2 10 1 15 8 10 16-3 8-8 13-18 12-8 3-14 3-19-2-5 0-9-2-10-7z" opacity=".4"/>
        <path d="M12 29c-4-9 5-14 10-14 6-6 12-4 16-1 8 0 14 6 11 12-3 9-9 12-16 9-6 3-15 2-21-6z" opacity=".55"/>
        <path d="M20 27c-1-5 1-8 6-9 5-5 11-2 14 0 6 3 6 11-1 13-7 4-16 2-19-4z"/>
      </g>${strength===0?'<ellipse cx="30" cy="25" rx="17" ry="11" fill="none" stroke="#aa9776" stroke-dasharray="2 3"/>':''}</svg>
      <strong>${names[id].title}</strong><small>${strengths[strength]}</small></div>`;
  }).join('')+'</div></div>';
}
