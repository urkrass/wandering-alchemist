import {COMPOUNDS, PROCESSES} from '../shared/alchemy-content.js';
import {assessExperiment} from '../shared/alchemy-science.js';
import {ITEMS, scienceContext} from '../shared/alchemy.js';
import {apparatusPlate, esc, molecule, readable} from './alchemy-plates.js';
import './alchemy-worktable.css';

const pretty = (id) => ITEMS[id]?.name || COMPOUNDS[id]?.name || readable(id);
const tools = ['stand','flask','condenser','separating-funnel','receiver'];
const rigPlates=import.meta.glob('./art/worktable/*.webp',{query:'?url',import:'default',eager:true});
function worktablePlate(parts,process,sample) {
  const states=process==='separation'
    ? [['surface',[]],['stand',['stand']],['funnel',['stand','separating-funnel']],['split',['stand','separating-funnel','receiver']]]
    : [['surface',[]],['stand',['stand']],['flask',['stand','flask']],['reflux',['stand','flask','condenser']]];
  const state=states.find(([,required])=>required.length===parts.length&&required.every(id=>parts.includes(id)));
  // A plate is recorded for each supported assembly stage. Unusual arrangements
  // still show the exact pieces on the existing annotated diagram.
  if(!state)return apparatusPlate(parts,sample);
  const key=state[0]+(sample&&state===states.at(-1)?'-sample':'');
  const src=rigPlates['./art/worktable/'+key+'.webp'];
  return `<img class="al-rig-print" src="${src}" alt="${parts.length?esc(parts.map(pretty).join(', ')+' on the workshop bench'):'The empty workshop bench'}" draggable="false">`;
}
export function makePlan(station='field-bench') {
  return {process:'esterification', station, inputs:[{id:'',amount:6},{id:'',amount:6}], parts:[], mode:'',batch:null};
}
export function encodePlan(plan) {
  return {process:plan.process,station:plan.station,batch:plan.batch||undefined,apparatus:[...plan.parts],mode:plan.mode,
    inputs: Object.fromEntries(plan.inputs.filter(row=>row.id).map(row=>[row.id,row.amount]))};
}
function measuredBatch(batch){
  const process=PROCESSES[batch.process], separated=process.kind==='separation';
  // Only 1:1 curated reactions are present. Each mmol of product accounts for one mmol of each reactant.
  const maximum=separated ? batch.amount+(batch.residue[batch.target]||0) :
    batch.amount+Math.min(...Object.keys(process.inputs).map(id=>batch.residue[id]||0));
  const percent=Math.round(100*batch.amount/maximum);
  const contents=record=>Object.entries(record).filter(([,n])=>n).map(([id,n])=>esc(pretty(id))+' '+n+' mmol').join(' · ')||'None';
  return `<div class="al-batch-result"><small>${esc(batch.id)} · ${esc(pretty(batch.target))}</small>
    <strong>${batch.amount} of ${maximum} mmol ${separated?'recovered':'possible'} · ${percent}% ${separated?'recovery':'yield'}</strong>
    <div class="al-yield-meter" style="--fraction:${percent}%" aria-hidden="true"><i></i></div>
    <p>${esc(pretty(batch.target))} makes up ${batch.purity} mol% of ${separated?'the collected fraction':'the reaction mixture'}.</p>
    <details><summary>Material account</summary><p>${separated?'Collected fraction':'Products'} · ${contents(batch.produced)}</p><p>${separated?'Other fraction':'Reactants remaining'} · ${contents(batch.residue)}</p></details></div>`;
}
export function drawBench(model, state, actorId, atLab, route) {
  const p=model.plan, proc=PROCESSES[p.process] || Object.values(PROCESSES)[0], spec=encodePlan(p);
  const names=p.inputs.map(r=>r.id).filter(Boolean);
  const duplicate = new Set(names).size!==names.length;
  const result = assessExperiment(spec, scienceContext(state,actorId,p.station,p.batch));
  const reasons = result.issues.map(issue=>issue.message);
  if(duplicate) reasons.unshift('Select two different stock materials.');
  const allCompounds=Object.values(COMPOUNDS).filter(c=>!c.referenceOnly);
  const compoundRow = side => Object.keys(side).map(id=>`<span>${molecule(COMPOUNDS[id])}<b>${esc(pretty(id))}</b></span>`).join('<i>+</i>');
  const sameMolecules = proc.kind==='separation';
  const diagram = sameMolecules
    ? `<div class="al-equation">${compoundRow(proc.inputs)}</div><div class="al-fractions"><b>Ester-rich fraction</b><span aria-label="separated into two receivers"> / </span><b>Water-rich fraction</b></div>`
    : `<div class="al-reaction"><div class="al-equation">${compoundRow(proc.inputs)}</div>
      <svg class="al-equilibrium" viewBox="0 0 36 20" role="img" aria-label="in equilibrium with"><path d="M2 7h29l-6-5M34 13H5l6 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>
      <div class="al-equation">${compoundRow(proc.outputs)}</div></div>`;
  const retained=state.batches.filter(b=>b.characterized);
  const charge = p.batch?scienceContext(state,actorId,p.station,p.batch).inventory:state.stock;
  const modes=[...new Set(Object.values(PROCESSES).map(v=>v.mode))];
  const batches=state.batches.filter(b=>!b.characterized);
  const hasSpecimens=Object.keys(state.stock).some(id=>state.stock[id]&&ITEMS[id]?.kind==='specimen');
  const compactReference=matchMedia('(max-height: 510px)').matches ||
    (matchMedia('(max-width: 760px)').matches && (matchMedia('(max-height: 639px)').matches || hasSpecimens || sameMolecules || retained.length>0));
  const visibleStep=model.benchStep;
  const activeTools=proc.kind==='separation'?['stand','separating-funnel','receiver']:['stand','flask','condenser'];
  const nextPart=activeTools.find(id=>!p.parts.includes(id));
  const needsRoom=result.issues.some(issue=>issue.code.startsWith('facility-')||['egress','ignition'].includes(issue.code));
  const toolButton=id=>{
    const mounted=p.parts.includes(id), status=mounted?'Mounted':!state.stock[id]?'At glass cart':'';
    return `<button data-act="assemble" data-part="${id}" ${status?'disabled':''}>${esc(pretty(id))}${status?`<small>${status}</small>`:''}</button>`;
  };
  return `<section class="al-bench" data-bench-step="${visibleStep}"><header class="al-section-title"><div><small>Your laboratory</small><h2>Experiment bench</h2></div>
      <div class="al-bench-tabs" role="group" aria-label="Experiment stages">${['Design','Assemble','Observe'].map((v,i)=>`<button data-act="bench-step" data-step="${i}" aria-pressed="${visibleStep===i}"><span aria-hidden="true">${['Ⅰ','Ⅱ','Ⅲ'][i]}</span>${v}</button>`).join('')}</div></header>
    ${visibleStep===0?`<div class="al-bench-spread"><div class="al-experiment-paper">
      <label class="al-control">Investigation<select data-change="process">${Object.values(PROCESSES).map(v=>`<option value="${v.id}"${v.id===proc.id?' selected':''}>${esc(v.name)}</option>`).join('')}</select></label>
      <details class="al-equation-fold"${compactReference?'':' open'}><summary>Reference structures</summary>${diagram}
      ${sameMolecules?`<p class="al-caption">${p.batch&&(charge.ethanol||charge['acetic-acid'])?'This model sets the remaining acid and alcohol aside and estimates two receivers for ester and water. In a real mixture those other compounds can change whether layers form.':'The molecules keep their structures as they partition between two fractions.'}</p>`:''}</details>
      ${hasSpecimens?'<button class="al-link" data-page="gather">Prepare field samples</button>':''}</div>
      <div class="al-method">${retained.length?`<label class="al-control">Charge source<select data-change="batch-feed"><option value="">Individual stock materials</option>${retained.map(b=>`<option value="${esc(b.id)}"${p.batch===b.id?' selected':''}>Whole ${esc(b.id)} · ${esc(pretty(b.target))}</option>`).join('')}</select></label>`:''}
      <div class="al-charges"><div class="al-charge al-charge-labels" aria-hidden="true"><span>Starting materials</span><span>mmol</span></div>
      ${p.inputs.map((r,i)=>`<div class="al-charge"><label class="al-control"><select aria-label="Stock material ${i+1}" data-change="input" data-slot="${i}" ${p.batch?'disabled':''}><option value="">Choose material</option>${allCompounds.map(c=>`<option value="${c.id}"${r.id===c.id?' selected':''}>${esc(c.name)} · ${charge[c.id]||0} mmol</option>`).join('')}</select></label>
      <label class="al-control"><input aria-label="Material ${i+1} in mmol" data-change="charge" data-slot="${i}" type="number" min="${p.batch?1:3}" max="48" step="1" value="${r.amount}" ${p.batch?'disabled':''}></label></div>`).join('')}</div>
      <label class="al-control">Process setting<select data-change="mode"><option value="">Choose a setting</option>${modes.map(m=>`<option value="${m}"${m===p.mode?' selected':''}>${esc(readable(m))}</option>`).join('')}</select></label>
      <button class="al-primary" data-act="bench-step" data-step="1">Assemble apparatus</button></div></div>`:''}
    ${visibleStep===1?`<div class="al-bench-spread al-work-surface"><div class="al-rig-stage"><div class="al-assembly-stage">${worktablePlate(p.parts,p.process,false)}</div>
      <div class="al-tool-shelf" aria-label="Glassware tray">${tools.map(toolButton).join('')}</div>
      ${p.parts.length?`<div class="al-rig-caption"><strong>${esc(p.parts.map(pretty).join(' · '))}</strong>
      <button class="al-link" data-act="unmount">Remove last piece</button></div>`:''}</div>
      <div class="al-method al-bench-directions"><h3>${nextPart?'Fit the glassware':reasons.length?'Check the setup':'Ready to run'}</h3>
      ${nextPart?`<p class="al-fit-guidance">${state.stock[nextPart]?'Fit the '+esc(pretty(nextPart).toLowerCase())+' from the tray.':'Ada sells the '+esc(pretty(nextPart).toLowerCase())+' at the glass cart.'}</p>`:''}
      ${reasons.length?`<div class="al-bench-check"><p>${esc(reasons[0])}</p>${reasons.length>1?`<details><summary>Other checks (${reasons.length-1})</summary><ul>${reasons.slice(1).map(msg=>`<li>${esc(msg)}</li>`).join('')}</ul></details>`:''}</div>`:''}
      <div class="al-actions">${atLab?`<button class="${reasons.length?'al-run-pending':'al-primary'}" data-act="run" ${reasons.length?'disabled':''}>Run experiment</button>`:route('lab','experiment')}
      <button class="${needsRoom&&atLab?'al-primary':'al-link'}" data-page="lab">Adjust laboratory</button></div></div></div>`:''}
    ${visibleStep===2?`<div class="al-bench-spread al-work-surface"><div class="al-rig-stage"><div class="al-assembly-stage">${worktablePlate(p.parts,p.process,batches.length>0 || retained.length>0)}</div><strong>${batches.length?'Sample at the bench':'Observation bench'}</strong></div>
      <div class="al-method">${batches.length?batches.map(batch=>`<article><small>Uncharacterized batch · ${esc(batch.id)}</small><h3>Identify the product</h3><p>${esc(batch.observation)}</p>
      <small>Reference structure from the assay</small><div class="al-analysis-sample">${molecule(COMPOUNDS[batch.target],'Assay reference structure: '+COMPOUNDS[batch.target].structure)}</div>
      ${atLab?`<div class="al-evidence">${batch.evidence.map(id=>`<button data-act="characterize" data-batch="${esc(batch.id)}" data-evidence="${id}">${esc(pretty(id))}</button>`).join('')}</div>`:route('lab','experiment')}</article>`).join(''):`<h3>${retained.length?'Characterization recorded':'No sample on the bench'}</h3>${retained.length?measuredBatch(retained.at(-1)):''}<p>${retained.length?'Deliver the labeled batch to a waiting customer, or use its entire mixture in a second investigation.':'Design a run and assemble the apparatus to collect a sample.'}</p><button class="al-primary" data-page="${state.batches.some(b=>b.characterized)?'commission':'experiment'}" data-reset-design> ${state.batches.some(b=>b.characterized)?'Open commissions':'Design an experiment'}</button>`}</div></div>`:''}
    </section>`;
}
