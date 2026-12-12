import {NODES} from '../shared/alchemy-content.js';
import {MANUSCRIPTS} from '../shared/alchemy.js';
import {REFERENCE_PLATES} from '../shared/alchemy-practice.js';
import {icon} from './quest-plates.js';
import {drawPractice} from './alchemy-practice.js';
import {esc, molecule} from './alchemy-plates.js';
import './alchemy-codex.css';

export function revealedNodes(state) {
  return new Set(state.documents.flatMap(id => MANUSCRIPTS[id]?.nodes || []));
}

// A leaf shows the structure it actually discusses. Comparative entries share
// a single drawing area so both molecules can be read at the same scale.
const examples={
  'structural-formulas':['ethanol','ether'], 'skeletal-formulas':['propane'],
  'functional-groups':['vanillin'], 'homologous-series':['ethanol','propanol'],
  isomerism:['ethanol','ether'], nomenclature:['ethyl-acetate'],
  alkanes:['propane'], alkenes:['limonene'], alkynes:['propyne'], haloalkanes:['chloroethane'],
  alcohols:['linalool'], aldehydes:['vanillin'], ketones:['propanone'], 'carboxylic-acids':['acetic-acid'],
  esters:['ethyl-acetate'], amines:['ethylamine'], amides:['ethanamide'], 'structure-properties':['ethanol','linalool'],
  substitution:['chloroethane','ethanol'], oxidation:['ethanol','ethanal'], reduction:['ethanal','ethanol'],
  esterification:['ethyl-acetate'], hydrolysis:['ethyl-acetate','acetic-acid']
};
const originArt={
  fragrance:new URL('./art/fieldwork/garden.webp',import.meta.url).href,
  'field-atlas':new URL('./art/fieldwork/library.webp',import.meta.url).href,
  'reaction-ledger':new URL('./art/fieldwork/library.webp',import.meta.url).href,
  'cargo-notebook':new URL('./art/loading-ferry.webp',import.meta.url).href
};
function ethane() {
  return `<svg viewBox="0 0 224 126" role="img" aria-label="Displayed structure of ethane. Each carbon bonds to one carbon and three hydrogens.">
    <path d="M34 63h34m28 0h32m28 0h34M81 27v21m0 30v21m62-72v21m0 30v21" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
    <g fill="currentColor" font-size="22" text-anchor="middle" dominant-baseline="central" font-family="Georgia,serif">
    <text x="22" y="63">H</text><text x="81" y="63">C</text><text x="143" y="63">C</text><text x="202" y="63">H</text>
    <text x="81" y="16">H</text><text x="143" y="16">H</text><text x="81" y="111">H</text><text x="143" y="111">H</text></g></svg>`;
}
function figureFor(node) {
  if(node.id==='carbon-bonding') return `<div class="al-reading-figure"><figure>${ethane()}<figcaption>Ethane · C₂H₆</figcaption></figure></div>`;
  if(!examples[node.id]) return `<div class="al-notation al-reading-formula">${esc(node.diagram)}</div>`;
  const references=examples[node.id].map(id=>REFERENCE_PLATES[id]);
  return `<div class="al-reading-figure">${references.map(c=>`<figure>${molecule(c,c.name+' structure')}<figcaption>${esc(c.name)}</figcaption></figure>`).join('')}</div>`;
}

export function drawCodex(model, state, player) {
  const all=Object.values(NODES),revealed=revealedNodes(state);
  const first=all.find(n=>revealed.has(n.id)&&!player.knowledge[n.id]&&n.prerequisites.every(k=>player.knowledge[k]));
  const selected=NODES[model.node] || first || all[0];
  model.node=selected.id;
  const branch=selected.branch, branches=[...new Set(all.map(n=>n.branch))];
  const own=all.filter(n=>n.branch===branch);
  const stateOf=id=>player.knowledge[id] || (revealed.has(id)?'discovered':'undiscovered');
  const note=stateOf(selected.id),known=note!=='undiscovered';
  const unmet=selected.prerequisites.filter(id=>!player.knowledge[id]);
  const doc=Object.values(MANUSCRIPTS).find(m=>m.nodes.includes(selected.id));
  const next=doc?.nodes.map(id=>NODES[id]).find(n=>n&&n.id!==selected.id&&!player.knowledge[n.id]&&n.prerequisites.every(id=>player.knowledge[id]));
  // Lay out a manuscript contents tree. Positions in a branch follow its actual
  // prerequisites, including non-adjacent parents; cross-branch links live on the leaf.
  const slots=new Map(),rowHeight=44;
  for(const [index,n] of own.entries()) {
    const local=n.prerequisites.map(k=>slots.get(k)).filter(Boolean);
    const depth=local.length ? 1+Math.max(...local.map(p=>p.depth)) : 0;
    slots.set(n.id,{x:4+depth*13,y:4+index*rowHeight,depth});
  }
  const width=222,height=own.length*rowHeight+8;
  const lines=own.flatMap(n=>n.prerequisites.filter(k=>slots.has(k)).map(k=>{
    const parent=slots.get(k),child=slots.get(n.id);
    return `<path d="M${parent.x+6} ${parent.y+22}V${child.y+16}q0 6 6 6h${Math.max(0,child.x-parent.x-6)}"/>`;
  })).join('');
  const contents=own.map(n=>{
    const slot=slots.get(n.id),status=stateOf(n.id);
    return `<button class="al-node" data-act="node" data-node="${n.id}" data-level="${status}" aria-pressed="${n.id===selected.id}"
      aria-label="${esc(n.name)}, ${status}" style="left:${slot.x}px;top:${slot.y}px;width:${width-slot.x-6}px;height:${rowHeight}px"><i aria-hidden="true">${status==='mastered'?'✓':''}</i><span>${esc(n.name)}</span></button>`;
  }).join('');
  const studied=['studied','mastered'].includes(note);
  let primary='';
  if(!known) primary=doc?.id==='reaction-ledger' ? '<button class="al-primary" data-act="choose-merchant" data-merchant="bookseller">Visit the bookseller</button>' : '<button class="al-primary" data-page="expedition">Find the manuscript</button>';
  else if(!studied) primary=unmet.length ? `<button class="al-primary" data-act="node" data-node="${unmet[0]}">Read ${esc(NODES[unmet[0]].name)}</button>` : `<button class="al-primary" data-act="study" data-node="${selected.id}">Study this entry</button>`;
  return `<div class="al-codex">
    <header class="al-section-title"><div><small>${esc(doc?.name || 'The Alchemical Codex')}</small><h2>${esc(selected.name)}</h2></div></header>
    <div class="al-codex-pages">
    <article class="al-codex-leaf">
      ${known?figureFor(selected):`<img class="al-codex-source" src="${originArt[doc.id]}" alt="Source of ${esc(doc.name)}">`}
      <p>${known?esc(selected.explanation):`Find ${esc(doc.name)} to read this entry.`}</p>
      ${studied?drawPractice(selected.id,note):primary}
      ${studied?(next?`<button class="al-next-reading" data-act="node" data-node="${next.id}">Read ${esc(next.name)} ${icon('right')}</button>`:`<button class="al-next-reading" data-page="journal">Return to the commission ${icon('right')}</button>`):''}
      ${known?`<details class="al-leaf-notes"><summary>Field notes${selected.prerequisites.length?' & prerequisites':''}</summary>
        <p>${esc(selected.example)}</p>${studied?`<p>${esc(selected.application)}</p>`:''}
        ${examples[selected.id]?`<p class="al-leaf-formula">${esc(selected.diagram)}</p>`:''}
        ${selected.prerequisites.map(id=>`<button data-act="node" data-node="${id}">${esc(NODES[id].name)}</button>`).join('')}
      </details>`:''}
    </article>
    <aside class="al-codex-index" aria-label="Knowledge tree">
      <label class="al-place-select"><select aria-label="Branch" data-change="branch">${branches.map(b=>`<option value="${esc(b)}"${b===branch?' selected':''}>${esc(b)}</option>`).join('')}</select></label>
      <div class="al-graph-viewport" aria-label="Knowledge tree" tabindex="0"><div style="width:${width*model.zoom}px;height:${height*model.zoom}px">
        <div class="al-graph-sheet" style="width:${width}px;height:${height}px;transform:scale(${model.zoom})"><svg width="${width}" height="${height}" aria-hidden="true">${lines}</svg>${contents}</div>
      </div></div>
      <div class="al-codex-index-foot"><span>${Object.keys(player.knowledge).length} / ${all.length} studied</span>
      <div class="al-scale-control"><button data-act="zoom-out" aria-label="Zoom out of the knowledge tree">−</button><button data-act="zoom-in" aria-label="Zoom in on the knowledge tree">+</button></div></div>
    </aside></div></div>`;
}

export function bindGraphPan(el) {
  if (!el) return;
  let pointer;
  el.onpointerdown = e => {
    if (e.target.closest('button') || e.pointerType === 'touch') return;
    pointer = {id:e.pointerId,x:e.clientX,y:e.clientY,left:el.scrollLeft,top:el.scrollTop};
    el.setPointerCapture(e.pointerId);
  };
  el.onpointermove = e => {
    if (pointer?.id !== e.pointerId) return;
    el.scrollLeft = pointer.left + pointer.x - e.clientX;
    el.scrollTop = pointer.top + pointer.y - e.clientY;
  };
  el.onpointerup = el.onpointercancel = () => { pointer = null; };
}
