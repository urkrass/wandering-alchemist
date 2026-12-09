// The same illustrated plates travel in the Pages and single-file editions.
const art = import.meta.glob('./art/quest/*.webp', {query:'?url',import:'default',eager:true});
export const images = {
  orange:'A curl of orange rind and cut fruit',
  lavender:'A flowering sprig tied with violet thread',
  vanilla:'Vanilla pods bound in paper',
  chest:'The ferryman’s parcel chest',
  sluice:'The iron sluice wheel and its rope',
  flask:'The glass flacon for First Ferry'
};
export function plate(id,cls='') {
  const src=art['./art/quest/'+id+'.webp'];
  return src ? `<img src="${src}" alt="${images[id]}" class="wa-art ${cls}" draggable="false">` : '';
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
export function collection(c,selected='') {
  return `<div class="wa-collection"><div class="wa-subhead"><h3>Elise’s specimens</h3><span>${c.items.length} / 3 in the case</span></div><div class="wa-triptych">${Object.entries(specimens).map(([id,s])=>{
    const has=c.items.includes(id);
    return `<button type="button" class="wa-specimen-button ${id===selected?'is-selected':''}" data-kind="inspect-sample" data-value="${id}" aria-pressed="${id===selected}" aria-label="Inspect ${s.title} at the ${s.where}"><span class="wa-mount" style="--thread:${s.tone}">${plate(id)}${has?'<i class="wa-taken" aria-label="Collected">✓</i>':''}</span><strong>${s.title}</strong><small>${s.where}</small></button>`;
  }).join('')}</div></div>`;
}
export function specimenSheet(id,caption,body='',action=''){
  const s=specimens[id];
  const figure=id==='lavender'?`<button type="button" class="wa-rub-flower" aria-label="Rub the illustrated lavender sprig" data-kind="tab" data-value="rub">${plate(id)}<span aria-hidden="true">✧</span></button>`:plate(id);
  return `<div class="wa-spread"><figure class="wa-figure">${figure}<figcaption><em>${s.title}</em><span>${stitching(id)}</span><i class="wa-artist-sign" aria-label="Signed by Elise">Elise</i></figcaption></figure><div class="wa-annotation"><h3>${caption}</h3>${body}${action}</div></div>`;
}
export function mechanism(left,right,active,labels,control) {
  // Mantle and deck are connected through the same rope or air pipe.
  const icon=id=>id==='treadle'?`<svg viewBox="0 0 150 94" role="img" aria-label="The foot treadle and brass nozzle"><g stroke="#3f4a3a" stroke-width="2" stroke-linejoin="round"><path fill="#b89963" d="m18 69 16-7 92 3-16 8z"/><path fill="#725643" d="m23 61 5-16 74 9 11 13z"/><path fill="#9f7353" d="m26 46 51-23 35 27-10 8z"/><path fill="#d6ae6b" d="m103 52 34-15 5 3-32 19z"/><path d="m35 49 65 9m-67-5 66 8m-67-4 71 8m-35-43 7 14 11-1z" fill="none"/></g></svg>`:plate(id);
  function instrument(id){
    if(control?.id!==id)return icon(id);
    return `<button type="button" class="wa-instrument" data-kind="action" data-type="${control.type}" data-target="${control.target}" aria-label="${control.label}">${icon(id)}</button>`;
  }
  return `<div class="wa-mechanism ${active?'is-working':''}"><figure>${instrument(left)}<figcaption><b>${labels[0]}</b><small>${labels[1]}</small></figcaption></figure><span class="wa-linkage" aria-hidden="true"><i></i>→</span><figure>${instrument(right)}<figcaption><b>${labels[2]}</b><small>${labels[3]}</small></figcaption></figure></div>`;
}
export function crossSection(pressed){
  const parts=[['flesh','Flesh','Press the flesh'],['pith','Pith','Press the pith'],['rind','Rind','Flex the coloured rind']];
  return `<div class="wa-cross-section"><svg viewBox="0 0 184 115" aria-hidden="true"><g transform="translate(55,56)" class="wa-fruit-regions"><circle data-kind="tab" data-value="rind" r="43" fill="#bb642f" stroke="#78492e"/><circle data-kind="tab" data-value="pith" r="39" fill="#f5daa4"/><circle data-kind="tab" data-value="flesh" r="32" fill="#e49647"/>${Array.from({length:10},(_,i)=>`<g pointer-events="none" transform="rotate(${i*36})"><path d="M0 2 1 32 M4 7 14 24 M6 14 15 27" fill="none" stroke="#f5d192" stroke-width="1.3"/><path d="M0 5 9 25" stroke="#ba622e" stroke-width=".6"/></g>`).join('')}<circle pointer-events="none" r="3" fill="#f4d294"/>${pressed==='flesh'?'<ellipse class="wa-press-mark" cx="-10" cy="-7" rx="13" ry="8" transform="rotate(-28)" fill="#b6612c" opacity=".65"/>':pressed==='pith'?'<path class="wa-press-mark" d="M31 18Q25 32 15 33" stroke="#998977" stroke-width="5" fill="none"/>':''}</g><g pointer-events="none" fill="none" stroke="#7d714e" stroke-width=".9"><path d="M62 51 112 24 138 24 M86 76 108 56 138 56 M96 67 112 89 138 89"/></g></svg><div>${parts.map(([id,label,aria])=>`<button type="button" aria-label="${aria}" aria-pressed="${pressed===id}" data-kind="tab" data-value="${id}">${label}</button>`).join('')}</div></div>`;
}
const cedarLines={
  rain:['The rain','Begin with what the rain could not wash away.'],
  paper:['The paper','Lay the three papers out from dawn to dusk.'],
  spark:['The spark','Finish with the spark that vanishes first.']
};
export function rubbings(c) {
  return `<div class="wa-rubbings">${Object.entries(cedarLines).map(([id,[name,words]])=>c.inscriptions.includes(id)?`<div class="wa-rub revealed"><span>${name}</span><em>${words}</em></div>`:`<button type="button" class="wa-rub latent" aria-label="Rub the carving · ${name}" data-kind="action" data-type="rubbing" data-target="cedar" data-value="${id}"><span>${name}</span><i aria-hidden="true"></i><em>Rub the carving <span class="wa-arrow-drawn" aria-hidden="true"></span></em></button>`).join('')}</div>`;
}
export function routeButton(id,label){return `<button class="wa-route" data-kind="track" data-value="${id}" type="button">${label} <span class="wa-arrow-drawn" aria-hidden="true"></span></button>`;}
