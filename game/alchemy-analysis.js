import { ASSAY_RECORD, assayEquipment, freshAssay } from '../shared/alchemy-assay.js';
import { COMPOUNDS } from '../shared/alchemy-content.js';
import { esc, molecule } from './alchemy-plates.js';
import './alchemy-analysis.css';

const title={
  waiting:'Collect the ferry consignment',transit:'Quarantine the transit case',quarantined:'Record the empty carrier',
  tared:'Weigh the sealed bottle',weighed:'Sign the analytical report',identified:'Release the labelled consignment',
  released:'Return the bottle and report',delivered:'Report filed'
};
const desc={
  waiting:'A label was lost in transit. Neri kept the three-entry manifest and the analytical strip. Ione has offered 45 marks for a verified identity.',
  transit:'Leave the bottle sealed. Reserve a reagent cabinet for this closed case until the identification is signed.',
  quarantined:'The shipper supplied a mass-matched empty carrier. Record its mass on the balance first.',
  tared:'Place the matched sealed consignment on the balance. The manifest records 10.0 mmol of one pure compound.',
  weighed:'The two larger candidates have the same molar mass. Use the supplied infrared strip to settle the identity.',
  identified:'The identity is recorded. Attach the report and remove the case from quarantine.',
  released:'Ione is holding the original manifest at the reagent stall. Return the sealed consignment to her.',
  delivered:'Ione received the identified ethyl ethanoate and paid 45 marks into the workshop purse.'
};
const controls=(op,text)=>`<button class="al-primary" data-act="assay" data-op="${op}">${esc(text)}</button>`;
const station=(items,name)=>`<label class="al-control">${esc(name)}<select data-assay="fixture">${items.map(v=>`<option value="${esc(v.id)}">Column ${v.x+1} · Row ${v.y+1}</option>`).join('')}</select></label>`;

function vial(x,y,empty=false){
  return `<g transform="translate(${x},${y})">
    <path d="M-10 -53h20v12c0 5 9 8 9 15V1c0 4-3 6-8 6h-22c-5 0-8-2-8-6v-27c0-7 9-10 9-15z" fill="#ede8ce" stroke="#45655d" stroke-width="2"/>
    ${empty?'':'<path d="M-17 -17q10-3 18 0t16 0V1q0 4-6 4h-22q-6 0-6-4z" fill="#c0cdbc"/>'}
    <path d="M-11 -58h22v7h-22z" fill="#9b704c" stroke="#5c5548"/>
    <path d="M-15 -12h30v11h-30z" fill="#f8eac9"/><text x="0" y="-4" text-anchor="middle" font-size="8" fill="#3a554c">${empty?'TARE':'F-17'}</text>
  </g>`;
}
function plate(stage){
  const empty=['quarantined','tared'].includes(stage);
  if(['quarantined','tared','weighed','identified'].includes(stage))return `<svg viewBox="0 0 480 220" role="img" aria-label="Brass instrument balance with ${empty?'the matched empty carrier':'the sealed analytical bottle'}">
    <ellipse cx="229" cy="205" rx="169" ry="7" fill="#764c34" opacity=".12"/>
    <g stroke="#4a6259" stroke-linejoin="round"><path d="m141 187 123-4 26 10-5 8-153 2-9-6z" fill="#597065"/>
    <path d="m200 177 1-125 11-9 7 139" fill="#b29259"/><path d="M199 47q7-21 17-4l-2 12-8 8-9-6z" fill="#b79357"/>
    <path d="m72 65 132-17 137 15-2 7-134-11-133 14z" fill="#d1b16c"/>
    <path d="m75 70-38 92m38-92 38 92m226-94-38 94m38-94 38 94" fill="none" stroke-width="1.7"/>
    <path d="M34 161h82q-4 13-41 13t-41-13zm265 0h81q-4 13-40 13t-41-13z" fill="#bc965b"/>
    <path d="m194 180 23-1 12 8-43 1z" fill="#b29155"/></g>
    ${vial(76,153,empty)}<g fill="#97754b" stroke="#615d42"><path d="M320 157v-22h11v-3h10v3h9v22z"/><path d="M350 157v-15h7v-4h5v4h5v15z"/></g>
    <path d="m204 55 1 44 5-45" fill="#405f55"/><path d="M193 100q14 5 27-1" fill="none" stroke="#998965"/><path d="M205 101v4" stroke="#826d4d"/></svg>`;
  return `<svg viewBox="0 0 480 220" role="img" aria-label="Neri’s sealed wooden transit case tagged F-17">
    <ellipse cx="242" cy="196" rx="151" ry="9" fill="#70533f" opacity=".15"/>
    <g stroke="#675643" stroke-width="2" stroke-linejoin="round"><path d="m104 91 166-36 101 34-165 41z" fill="#c19c66"/>
    <path d="m104 91 102 39v65l-103-42z" fill="#a9855b"/><path d="m206 130 165-41-2 68-163 38z" fill="#b59362"/>
    <path d="m102 100 104 38 164-41m-164 73 164-37m-250-15 70 26" fill="none" opacity=".6"/>
    <path d="m134 83 103 38v68l12-4v-67L146 80zm85-17 101 35v66l13-3v-66L229 64z" fill="#587065"/>
    <path d="m234 137 17-4v17l-8 9-9-6z" fill="#bc9457"/></g>
    <g transform="translate(254 107) rotate(-12)"><path d="m0 0 22 4 38 0 1 27-51-2-10-14z" fill="#f3e6c4" stroke="#ab9673"/><circle cx="7" cy="11" r="2" fill="#645841"/><text x="33" y="19" font-size="15" text-anchor="middle" fill="#4c665d">F-17</text></g></svg>`;
}
// A schematic trace, intentionally sparse. Axis runs from high to low wavenumber, with
// absorption downwards for transmittance. No borrowed spectrum is displayed as measured data.
function strip(){
  return `<figure class="al-ir"><figcaption>Supplier’s IR strip <small>Schematic · transmittance</small></figcaption>
    <svg viewBox="0 0 440 120" role="img" aria-label="Schematic infrared spectrum. Strong sharp carbonyl near 1740 reciprocal centimetres, bands in the carbon–oxygen region, no broad acid OH envelope.">
      <g stroke="#c8b99a" fill="none"><path d="M18 86h398"/><path d="M18 83v7m112-7v7m113-7v7m113-7v7"/></g>
      <g font-size="10" fill="#605e53"><text x="7" y="103">4000</text><text x="119" y="103">3000</text><text x="232" y="103">2000</text><text x="345" y="103">1000</text><text x="380" y="113">1/cm</text></g>
      <path d="M18 20l32 1 33-2 35 2 11-1 2 6 2-5 4 10 3-9 20-1 27 1 16-2 25 1 27 0 11 1 3 4 2 47 3-48 3-5 18 2 11 0 4 13 4-14 6 2 4-2 4 31 4-25 4 9 2-13 4 32 3-34 5 30 5-27 7-4 4 7 7-8 21 1 23-1" fill="none" stroke="#345d52" stroke-width="2" stroke-linejoin="round"/>
    </svg><p>~1740 cm<sup>-1</sup> · strong C=O. 1250–1050 cm<sup>-1</sup> · C–O bands. The broad acid O–H envelope is absent.</p></figure>`;
}
function candidates(){
  return `<div class="al-assay-candidates">${ASSAY_RECORD.pool.map(id=>`<label><input type="radio" name="assay-identity" value="${id}"><span>${molecule(COMPOUNDS[id])}<b>${esc(COMPOUNDS[id].name)}</b><small>${ASSAY_RECORD.molarMass[id].toFixed(2)} g/mol</small></span></label>`).join('')}</div>`;
}
export function drawAnalysis({state,actorId,at,route,chapter}){
  const {stage}=state.assay||freshAssay(),needs=stage==='waiting'?'ferry':stage==='released'?'market':'lab';
  const here=at(needs),sealed=['weighed','identified','released','delivered'].includes(stage);
  let panel='';
  if(stage==='delivered')panel='<p class="al-ok">✓ Analytical commission complete</p>';
  else if(!here)panel=route(needs,'analysis');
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
      <label class="al-control">Evidence that distinguishes the two 88.11 g/mol candidates<select data-assay="feature"><option value="">Choose a finding</option><option value="carbonyl">The carbonyl absorbs strongly</option><option value="acid-envelope-absent">The broad acid O–H envelope is absent</option><option value="equal-mass">Their molar masses coincide</option></select></label>
      <fieldset><legend>Assign the manifest entry</legend>${candidates()}</fieldset>${controls('assign','Sign assay')}`;
  }else panel=stage==='identified'?controls('release','Release identified bottle'):controls('deliver','Deliver bottle & signed report');
  return `<section class="al-assay"><header class="al-section-title"><div><small>Ione’s analytical commission · Lot F-17</small><h2>The unlabelled consignment</h2></div></header>
    <div class="al-assay-spread"><div class="al-assay-visual">${plate(stage)}
    ${sealed?strip():''}${['tared','weighed','identified','released','delivered'].includes(stage)?`<dl><div><dt>Tare</dt><dd>18.620 g</dd></div><div><dt>Gross</dt><dd>${sealed?'19.501 g':'—'}</dd></div><div><dt>Manifest</dt><dd>10.0 mmol</dd></div></dl>`:''}</div>
    <div class="al-assay-action"><h3>${title[stage]}</h3><p>${desc[stage]}</p>${panel}</div></div></section>`;
}
export function readAssayAction(button,dialog){
  const op=button.dataset.op,fixture=dialog.querySelector('[data-assay=fixture]')?.value;
  return {type:'assay',op,...(op==='quarantine'?{cabinet:fixture}:{}),...(['tare','weigh'].includes(op)?{balance:fixture}:{}),
    ...(op==='assign'?{mass:Number(dialog.querySelector('[data-assay=mass]')?.value),feature:dialog.querySelector('[data-assay=feature]')?.value||'',identity:dialog.querySelector('input[name=assay-identity]:checked')?.value||''}:{})};
}
