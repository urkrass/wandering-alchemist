import { ASSAY_RECORD, assayEquipment, freshAssay } from '../shared/alchemy-assay.js';
import { COMPOUNDS } from '../shared/alchemy-content.js';
import { esc, molecule } from './alchemy-plates.js';
import ferryView from './art/loading-ferry.webp';
import emptyCarrier from './art/worktable/tare.webp';
import sealedCarrier from './art/worktable/weighed.webp';
import './alchemy-analysis.css';

const title={
  waiting:'Collect the sealed case',transit:'Quarantine the transit case',quarantined:'Record the empty carrier',
  tared:'Weigh the sealed bottle',weighed:'Sign the analytical report',identified:'Release the labelled consignment',
  released:'Return the bottle and report',delivered:'Report filed'
};
const desc={
  waiting:'A bottle lost its label on the crossing. Neri still has the manifest with three possible names and the analytical strip. Ione needs you to identify the contents.',
  transit:'Leave the bottle sealed. Reserve a reagent cabinet for this closed case until the identification is signed.',
  quarantined:'The shipper supplied a mass-matched empty carrier. Record its mass on the balance first.',
  tared:'Place the matched sealed consignment on the balance. The manifest records 10.0 mmol of one pure compound.',
  weighed:'Two candidates share a molar mass. Use the IR strip to tell them apart.',
  identified:'The identity is recorded. Attach the report and remove the case from quarantine.',
  released:'Ione is holding the original manifest at the reagent stall. Return the sealed consignment to her.',
  delivered:'Ione received the ethyl ethanoate and your signed report.'
};
const controls=(op,text)=>`<button class="al-primary" data-act="assay" data-op="${op}">${esc(text)}</button>`;
const station=(items,name)=>`<label class="al-control">${esc(name)}<select data-assay="fixture">${items.map(v=>`<option value="${esc(v.id)}">Column ${v.x+1} · Row ${v.y+1}</option>`).join('')}</select></label>`;

function plate(stage){
  const atBalance=['quarantined','tared','weighed','identified'].includes(stage);
  const showEmpty=stage==='quarantined';
  const src=atBalance?(showEmpty?emptyCarrier:sealedCarrier):ferryView;
  const caption=atBalance?(showEmpty?'Matched empty carrier':'Sealed consignment'):'Neri’s ferry landing';
  return `<figure class="al-assay-plate"><img src="${src}" alt="${atBalance?caption+' on the workshop balance':'The ferry dock where the transit case came ashore'}" draggable="false"></figure>`;
}
// A schematic trace, intentionally sparse. Axis runs from high to low wavenumber, with
// absorption downwards for transmittance. No borrowed spectrum is displayed as measured data.
function strip(){
  return `<figure class="al-ir"><figcaption>Supplier’s IR strip <small>Schematic · transmittance</small></figcaption>
    <svg viewBox="0 0 440 120" role="img" aria-label="Schematic infrared spectrum. Strong sharp carbonyl near 1740 reciprocal centimetres, bands in the carbon–oxygen region, no broad acid OH envelope.">
      <g stroke="#c8b99a" fill="none"><path d="M18 86h398"/><path d="M18 83v7m112-7v7m113-7v7m113-7v7"/></g>
      <g font-size="14" fill="#605e53"><text x="4" y="106">4000</text><text x="114" y="106">3000</text><text x="227" y="106">2000</text><text x="340" y="106">1000</text><text x="387" y="106">1/cm</text></g>
      <path d="M18 20l32 1 33-2 35 2 11-1 2 6 2-5 4 10 3-9 20-1 27 1 16-2 25 1 27 0 11 1 3 4 2 47 3-48 3-5 18 2 11 0 4 13 4-14 6 2 4-2 4 31 4-25 4 9 2-13 4 32 3-34 5 30 5-27 7-4 4 7 7-8 21 1 23-1" fill="none" stroke="#345d52" stroke-width="2" stroke-linejoin="round"/>
    </svg><p>Strong C=O near 1740 cm⁻¹ and C–O bands at 1250–1050 cm⁻¹. No broad acid O–H envelope.</p></figure>`;
}
function candidates(){
  return `<div class="al-assay-candidates">${ASSAY_RECORD.pool.map(id=>`<label><input type="radio" name="assay-identity" value="${id}"><span>${molecule(COMPOUNDS[id])}<b>${esc(COMPOUNDS[id].name)}</b><small>${ASSAY_RECORD.molarMass[id].toFixed(2)} g/mol</small></span></label>`).join('')}</div>`;
}
export function drawAnalysis({state,actorId,at,route,chapter}){
  const {stage}=state.assay||freshAssay(),needs=stage==='waiting'?'ferry':stage==='released'?'market':'lab';
  const here=at(needs),sealed=['weighed','identified','released','delivered'].includes(stage);
  const reporting=stage==='weighed'&&here;
  let panel='';
  if(!here&&stage!=='delivered')panel=route(needs,'analysis');
  else if(stage==='waiting')panel=(chapter&&chapter.tide!=='open')?'<p>Open the original ferry chest with the sluice wheel to release this shipment.</p>':controls('receive','Collect sealed case');
  else if(stage==='transit'){
    const cabinets=assayEquipment(state.lab,'cabinet');
    panel=cabinets.length?station(cabinets,'Quarantine cabinet')+controls('quarantine','Register sealed case'):'<p>Place a reagent cabinet in the workroom and keep its front accessible.</p><button class="al-primary" data-page="lab">Place cabinet</button>';
  }else if(stage==='quarantined'||stage==='tared'){
    const desks=assayEquipment(state.lab,'balance').filter(d=>stage!=='tared'||d.id===state.assay.balance);
    panel=desks.length?station(desks,'Balance desk')+controls(stage==='tared'?'weigh':'tare',stage==='tared'?'Weigh sealed consignment':'Weigh empty carrier'):'<p>Install a balance desk within reach of the entrance.</p><button class="al-primary" data-page="lab">Place balance</button>';
  }else if(stage==='weighed'){
    const missing=['functional-groups','esters','carboxylic-acids'].find(id=>!state.players[actorId]?.knowledge[id]);
    panel=missing?`<p>Read the relevant leaf before interpreting this consignment.</p><button class="al-primary" data-act="node" data-node="${missing}">Study ${esc(missing.replaceAll('-',' '))}</button>`:`<label class="al-control">Molar mass · g/mol<input data-assay="mass" type="number" min="1" max="500" step="0.1" inputmode="decimal" placeholder="(gross − tare) ÷ amount"></label>
      <label class="al-control">Which IR finding separates the 88.11 g/mol pair?<select data-assay="feature"><option value="">Choose a finding</option><option value="carbonyl">The carbonyl absorbs strongly</option><option value="acid-envelope-absent">The broad acid O–H envelope is absent</option><option value="equal-mass">Their molar masses coincide</option></select></label>
      <fieldset><legend>Assign the manifest entry</legend>${candidates()}</fieldset>${controls('assign','Sign assay')}`;
  }else if(stage==='identified')panel=controls('release','Release identified bottle');
  else if(stage==='released')panel=controls('deliver','Deliver bottle & signed report');
  return `<section class="al-assay" data-assay-stage="${stage}"><header class="al-section-title"><div><small>Ione · Lot ${ASSAY_RECORD.lot}</small><h2>${reporting?title[stage]:stage==='delivered'?'Commission complete':'Unlabelled consignment'}</h2></div></header>
    <div class="al-assay-spread"><div class="al-assay-visual" data-results="${sealed}">${stage==='weighed'?'':plate(stage)}
    ${sealed?strip():''}${['tared','weighed','identified','released','delivered'].includes(stage)?`<dl><div><dt>Tare</dt><dd>18.620 g</dd></div><div><dt>Gross</dt><dd>${sealed?'19.501 g':'—'}</dd></div><div><dt>Manifest</dt><dd>10.0 mmol</dd></div></dl>`:''}</div>
    <div class="al-assay-action">${reporting?'':`<h3>${title[stage]}</h3><p>${desc[stage]}</p>`}
      ${['waiting','delivered'].includes(stage)?`<div class="al-assay-fee"><span>${stage==='waiting'?'Payment on delivery':'Payment received'}</span><strong>${ASSAY_RECORD.price} coins</strong></div>`:''}
      ${panel}</div></div></section>`;
}
export function readAssayAction(button,dialog){
  const op=button.dataset.op,fixture=dialog.querySelector('[data-assay=fixture]')?.value;
  return {type:'assay',op,...(op==='quarantine'?{cabinet:fixture}:{}),...(['tare','weigh'].includes(op)?{balance:fixture}:{}),
    ...(op==='assign'?{mass:Number(dialog.querySelector('[data-assay=mass]')?.value),feature:dialog.querySelector('[data-assay=feature]')?.value||'',identity:dialog.querySelector('input[name=assay-identity]:checked')?.value||''}:{})};
}
