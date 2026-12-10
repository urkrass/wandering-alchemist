import {ACQUISITION, ALCHEMY_SITES, batchMarketPrice, COMMISSIONS, ITEMS, MANUSCRIPTS, MERCHANTS, playerRecord, rankFor} from '../shared/alchemy.js';
import {COMPOUNDS, NODES} from '../shared/alchemy-content.js';
import {inspectLab} from '../shared/lab-layout.js';
import {createLabLayoutView} from './lab-layout-ui.js';
import {bindGraphPan, drawCodex, revealedNodes} from './alchemy-codex.js';
import {drawBench, encodePlan, makePlan} from './alchemy-bench.js';
import {plate} from './quest-plates.js';
import {mountAssembly} from './alchemy-assembly.js';
import {drawAnalysis,readAssayAction} from './alchemy-analysis.js';
import {bindPractice} from './alchemy-practice.js';
import {esc, merchantShelf, molecule, readable} from './alchemy-plates.js';
import './alchemy-ui.css';

const folioArt = new URL('./plates/approach.webp',import.meta.url).href;
const manuscriptProps={
  garden:new URL('./wardrobe-art/items/vials.webp',import.meta.url).href,
  library:new URL('./wardrobe-art/items/folio.webp',import.meta.url).href,
  ferry:new URL('./wardrobe-art/items/roll.webp',import.meta.url).href,
  cache:new URL('./wardrobe-art/items/vials.webp',import.meta.url).href
};
function manuscriptPlate(site){
  const specimens={garden:'lavender',library:'orange',ferry:'vanilla',cache:'flask'};
  const captions={garden:'Lavandula · field specimen',library:'Citrus · peel and pith',ferry:'Vanilla · sealed cargo',cache:'Glassware · field case'};
  return `<div class="al-discovery-still" role="img" aria-label="${esc(captions[site])} mounted on the open manuscript">
    <div class="al-discovery-leaf"><span class="al-leaf-drawing">${plate(specimens[site])}</span><i>${esc(captions[site])}</i></div>
    <img class="al-prop" src="${manuscriptProps[site]}" alt=""></div>`;
}
const studyOrder = ['carbon-bonding','structural-formulas','functional-groups','alcohols','carboxylic-acids','esters','esterification'];
const tools = ['stand','flask','condenser'];
const journals = {journal:'Field journal',codex:'Codex',expedition:'Fieldwork',shop:'Trade',lab:'Laboratory',experiment:'Bench',analysis:'Assay',commission:'Orders',stock:'Stockroom'};
const label = id => ITEMS[id]?.name || NODES[id]?.name || readable(id);
const option = (value,name,selected) => `<option value="${esc(value)}"${value===selected?' selected':''}>${esc(name)}</option>`;
const nameOfSite = key => ALCHEMY_SITES[key]?.name || readable(key);

export function createAlchemyUI({host, getState, actorId, dispatch, close:onClose, exportSave, importSave,
    sound, travel, getPosition, getChapter, getMembers, isHost, isShared}) {
  const dialog=document.createElement('dialog');
  dialog.className='alchemy-desk';
  dialog.setAttribute('aria-label','Alchemical field journal');
  dialog.innerHTML=`<div class="al-shell"><header class="al-mast">
    <button class="al-home" data-page="journal"><svg class="al-flask-mark" width="22" height="25" viewBox="0 0 22 25" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M7 2h8m-6 0v8l-6 9c-1 2 .5 4 3 4h10c2.5 0 4-2 3-4l-6-9V2M6 16c4-2 6 3 11 0"/></svg><span>Alchemical journal</span></button>
    <div class="al-account"></div><button class="al-close" data-act="close" aria-label="Return to village">×</button></header>
    <nav class="al-navigation" aria-label="Journal sections">${Object.entries(journals).map(([id,title])=>`<button data-page="${id}">${title}</button>`).join('')}</nav>
    <main class="al-main"></main><div class="al-feedback" role="status" aria-live="polite" hidden></div>
    <input type="file" class="al-import-file" accept=".json,application/json" hidden></div>`;
  host.append(dialog);
  const body=dialog.querySelector('.al-main'), feedback=dialog.querySelector('.al-feedback');
  let unmountAssembly=null;
  let page='journal', site='garden', merchant='supplier', labView=null, revision=-1, lastContext='', busy=false, priorFocus=null, lastMessageTimer;
  const model={node:null,zoom:1,plan:makePlan(),benchStep:0,compound:'ethanol',quantity:{},selectedOrder:'ferry-essence'};
  const actor=()=>typeof actorId==='function'?actorId():actorId;
  const at=key=>{
    const s=ALCHEMY_SITES[key], p=getPosition?.();
    return Boolean(s && p && Math.hypot(s.x-p.x,s.z-p.z)<=2.35);
  };
  const route=(key,target,caption)=>`<button class="al-primary" data-act="travel" data-site="${key}" data-target="${target}">${esc(caption || 'Walk to '+nameOfSite(key))} <svg class="al-direction" viewBox="0 0 16 16" stroke="currentColor" stroke-width="1.6" fill="none" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg></button>`;
  const link=(target,title)=>`<button class="al-primary" data-page="${target}">${esc(title)} <span aria-hidden="true">→</span></button>`;
  function say(message) {
    clearTimeout(lastMessageTimer);
    feedback.textContent=message || '';
    feedback.hidden=!message;
    if(message) lastMessageTimer=setTimeout(()=>{feedback.hidden=true;},6500);
  }
  function guide(s,player) {
    const end=s.commissions.includes('ferry-essence');
    if(end) return {title:'The order is delivered',text:'Mara has paid for the first essence. Your laboratory can now take on another investigation.',button:link('commission','Read guild orders')};
    if(!s.documents.includes('fragrance')) return {title:'Find Elise’s field notes',text:'A botanical satchel lies at the garden. Its pages explain the chemistry behind Mara’s first order.',button:at('garden')?link('expedition','Inspect the garden satchel'):route('garden','expedition','Visit the garden')};
    const node=studyOrder.find(id=>NODES[id]&&!player.knowledge[id]);
    if(node) return {title:'Read the fragrance manuscript',text:`Begin with ${NODES[node].name.toLowerCase()}. The manuscript connects molecular structure to the essence Mara commissioned.`,button:`<button class="al-primary" data-act="node" data-node="${node}">Read ${esc(NODES[node].name)} →</button>`};
    const batch=s.batches.find(b=>b.process==='esterification');
    if(batch) {
      if(!batch.characterized) return {title:'Identify the new sample',text:'Compare its structural evidence with the product in the notebook before releasing it.',button:at('lab')?'<button class="al-primary" data-act="observe">Inspect sample →</button>':route('lab','experiment','Return to the bench')};
      if(s.inspection!==s.layoutRevision) return {title:'Pass the workshop inspection',text:'An inspector checks that safety stations are reachable and the bench is ventilated before Mara accepts a batch.',button:at('lab')?'<button class="al-primary" data-act="inspect">Inspect workshop</button>':route('lab','commission','Return for inspection')};
      return {title:'Deliver the essence',text:'Mara’s order desk accepts characterized batches with the requested identity and quantity.',button:at('perfumer')?link('commission','Present the batch'):route('perfumer','commission','Visit Mara’s desk')};
    }
    const quantities=['ethanol','acetic-acid'].filter(id=>(s.stock[id]||0)<6);
    if(quantities.length) return {title:'Collect the two starting materials',text:'Ione sells the reagents by the millimole. Six of each is enough for the first order.',button:at('market')?link('shop','Open the reagent stall'):route('market','shop','Visit Ione’s stall')};
    const part=tools.find(id=>!s.stock[id]);
    if(part) return {title:'Fit out the workbench',text:'Ada’s cart supplies the stand, flask and condenser for the essence apparatus.',button:at('glass')?`<button class="al-primary" data-act="choose-merchant" data-merchant="glassblower">Browse glassware</button>`:route('glass','shop','Visit the glass cart')};
    if(!inspectLab(s.lab).capabilities.includes('ventilation')) return {title:'Ventilate the workroom',text:'Extend the floor, then place a vent where it serves the workbench. The interior and plot share the same walls and furniture.',button:at('lab')?link('lab','Open the plot'):route('lab','lab','Visit the workshop plot')};
    return {title:'Prepare Mara’s essence',text:'At the bench, design a reversible transformation and assemble the virtual apparatus. Record the identity of the product.',button:at('lab')?link('experiment','Open the experiment bench'):route('lab','experiment','Visit the workbench')};
  }
  function journal(s,player) {
    const next=guide(s,player), shared=isShared?.();
    const members=getMembers?.() || Object.keys(s.players).map(id=>({id,name:id}));
    return `<div class="al-journal"><div class="al-title-leaf"><img src="${folioArt}" alt="Illustrated route through the village and its valley"><div><small>Mara’s perfumery</small><h2>The essence commission</h2></div></div>
      <section class="al-journal-leaf"><small>Next in your fieldbook</small><h3>${esc(next.title)}</h3><p>${esc(next.text)}</p><div class="al-actions">${next.button}</div>
      <div class="al-ledger"><div><small>Standing</small><b>${esc(rankFor(player.xp))}</b></div><div><small>Experience</small><b>${player.xp} XP</b></div><div><small>Guild reputation</small><b>${player.reputation||0}</b></div></div>
      <details class="al-files"><summary>${shared?'Shared laboratory & recovery':'Journal backups'}</summary>
      ${shared&&isHost?.()?`<div class="al-grants">${members.filter(m=>m.id!==actor()).map(m=>`<label><input type="checkbox" data-change="grant" value="${esc(m.id)}"${s.grants.includes(m.id)?' checked':''}> ${esc(m.name||m.id)} may spend and build</label>`).join('')||'Invite another traveller to share the laboratory.'}</div>`:''}
      ${shared?'<p>Keep a backup before leaving. After a restart the host restores the laboratory, then returning travellers restore their own passes.</p>':''}
      <div class="al-actions">${exportSave?`<button data-act="export">${shared?(isHost?.()?'Save room backup':'Save seat pass'):'Export journal'}</button>`:''}
      ${importSave?'<button data-act="import">Restore from file</button>':''}</div></details><details class="al-files"><summary>Safe work in the village</summary><p>Keep unknowns sealed and labelled. Read each compound’s hazards in the stockroom. Place ventilation, washing and waste facilities within reach, and leave access to safety equipment clear. A passed inspection applies to this virtual workshop only.</p><button data-page="stock">Open compound reference</button></details></section></div>`;
  }
  function expedition(s) {
    if(!ACQUISITION[site]) site='garden';
    const record=ACQUISITION[site], doc=MANUSCRIPTS[record.document], collected=s.discoveries.includes(site);
    return `<section><header class="al-section-title"><div><small>Manuscripts in the world</small><h2>Field expeditions</h2></div><label class="al-control">Destination<select data-change="site">${Object.keys(ACQUISITION).map(id=>option(id,nameOfSite(id),site)).join('')}</select></label></header>
    <div class="al-field-spread"><div class="al-field-plate">${manuscriptPlate(site)}</div>
    <article class="al-field-entry"><small>${esc(nameOfSite(site))}</small><h3>${esc(doc?.name || 'A field discovery')}</h3><p>${esc(doc?.description)}</p>${doc?.author?`<p class="al-attribution">— ${esc(doc.author)}</p>`:''}
    <p>${site==='cache'?'The sparring-yard prize chest opens after a successful bout. Other manuscripts can be found without fighting.':site==='ferry'?'The shipping crate is accessible when the ferry chest has been opened.':at(site)?'':'Examine the manuscript at its marked village location.'}</p>
    <div class="al-actions">${collected?`<button class="al-primary" data-act="node" data-node="${doc.nodes[0]}">Read the manuscript</button>`:at(site)?`<button class="al-primary" data-act="discover" data-source="${site}">Collect manuscript</button>`:route(site,'expedition')}</div></article></div></section>`;
  }
  function shop(s,player) {
    const m=MERCHANTS[merchant] || Object.values(MERCHANTS)[0], present=at(m.site);
    const rows=Object.entries(m.sells).map(([id,price])=>{
      const qty=model.quantity[id]||((id==='ethanol'||id==='acetic-acid')?6:1);
      return `<div class="al-trade-row"><div><strong>${esc(label(id))}</strong><small>${esc(ITEMS[id]?.description || ITEMS[id]?.kind)} · ${esc(ITEMS[id]?.unit || 'piece')}</small></div>
        <label class="al-qty">Qty<input aria-label="${esc(label(id))} quantity" data-act="quantity" data-change="quantity" data-item="${id}" type="number" min="1" max="48" step="1" value="${qty}"></label>
        <button data-act="buy" data-item="${id}" ${!present?'disabled':''}>Buy · ${price*qty} c</button></div>`;
    });
    let onward='';
    if(m.id==='supplier' && (s.stock.ethanol||0)>=6 && (s.stock['acetic-acid']||0)>=6 && tools.some(id=>!s.stock[id])) onward=route('glass','shop','Visit Ada for apparatus');
    if(m.id==='glassblower' && tools.every(id=>s.stock[id])) onward=route('lab','lab','Take your apparatus to the workshop');
    const sales=Object.entries(m.buys).filter(([id])=>s.stock[id]>0).map(([id,price])=>`<button data-act="sell" data-item="${id}" ${!present?'disabled':''}>Sell 1 ${esc(label(id))} · ${price} c</button>`).join('');
    return `<section><header class="al-section-title"><div><small>Village trade</small><h2>${esc(m.name)}</h2></div><label class="al-control">Merchant<select data-change="merchant">${Object.values(MERCHANTS).map(v=>option(v.id,v.name,m.id)).join('')}</select></label></header>
      <div class="al-commerce-spread"><aside class="al-shop-letter">${merchantShelf(m.id)}<small>${esc(nameOfSite(m.site))}</small><p>${esc(m.description)}</p>${present?onward:route(m.site,'shop')}
      ${m.site==='market'&&!player.haul?`<details><summary>Work for passage money</summary><p>Carry a sealed order from Ione to Mara for 10 coins.</p>${present?'<button data-act="haul" data-stage="collect">Collect parcel</button>':route('market','shop')}</details>`:''}
      ${player.haul&&m.site==='perfumer'?`<button data-act="haul" data-stage="deliver" ${!present?'disabled':''}>Deliver carried parcel</button>`:''}</aside>
      <div class="al-catalogue">${rows.length?`<h3>For sale</h3>${rows.join('')}`:`<h3>Labelled batches</h3><p>Submit a sample to a commission for the best price, or offer a characterized batch for ordinary trade.</p>${link('commission','Open commissions')}${s.batches.filter(b=>b.characterized).map(b=>`<div class="al-trade-row"><div><strong>${esc(label(b.target))}</strong><small>${b.amount} mmol · ${b.purity} mol%</small></div><button data-act="sell-batch" data-batch="${esc(b.id)}" ${!present?'disabled':''}>Sell · ${batchMarketPrice(b)} c</button></div>`).join('')}`}${m.id==='supplier'?`<div class="al-assay-invitation"><strong>Unlabelled consignment</strong><button data-page="analysis">Read Ione’s assay order</button></div>`:''}${sales?`<h3>From your stock</h3><div class="al-actions">${sales}</div>`:''}</div></div></section>`;
  }
  function orders(s) {
    const c=COMMISSIONS[model.selectedOrder] || Object.values(COMMISSIONS)[0], done=s.commissions.includes(c.id), merchant=MERCHANTS[c.merchant];
    const batches=s.batches.filter(b=>b.characterized);
    const inspection=s.inspection===s.layoutRevision;
    let action='';
    if(!done && c.requires && !s.commissions.includes(c.requires)) action=`<button data-act="order" data-order="${c.requires}">First complete ${esc(COMMISSIONS[c.requires].name)}</button>`;
    else if(!done && !batches.length)action=link('experiment','Design a batch');
    else if(!done && !inspection)action=at('lab')?'<button class="al-primary" data-act="inspect">Inspect workshop</button>':route('lab','commission','Visit the plot for inspection');
    else if(!done && !at(merchant.site))action=route(merchant.site,'commission');
    else if(!done)action=batches.map(b=>`<button class="al-primary" data-act="deliver" data-batch="${esc(b.id)}" data-order="${c.id}">Offer ${esc(label(b.target))} · ${b.amount} mmol · ${b.purity} mol%</button>`).join('');
    return `<section><header class="al-section-title"><div><small>Guild correspondence</small><h2>Merchant commissions</h2></div></header><div class="al-order-spread">
    <nav aria-label="Available orders" class="al-order-index">${Object.values(COMMISSIONS).map(v=>`<button data-act="order" data-order="${v.id}" aria-pressed="${c.id===v.id}"><strong>${esc(v.name)}</strong><small>${s.commissions.includes(v.id)?'Delivered':esc(MERCHANTS[v.merchant]?.name)}</small></button>`).join('')}<button data-page="analysis"><strong>The unlabelled consignment</strong><small>Ione, chemical supplier</small></button></nav>
    <article class="al-order"><small>${done?'Delivered':esc(merchant.name)}</small><h3>${esc(c.name)}</h3><p>${esc(c.description)}</p>
    <div class="al-order-terms"><strong>${esc(label(c.target))}</strong><span>${c.minimum} mmol minimum · ${c.price} coins</span></div>
    ${action}</article></div></section>`;
  }
  function stock(s,player) {
    const compound=COMPOUNDS[model.compound]||Object.values(COMPOUNDS)[0];
    const known=Object.entries(s.stock).filter(([,n])=>n>0);
    const samples=(getChapter?.()?.items||[]).filter(id=>['orange','lavender','vanilla'].includes(id));
    return `<section><header class="al-section-title"><div><small>Shared holdings</small><h2>Stockroom</h2></div></header>
    <div class="al-stock-spread"><div><h3>Materials & equipment</h3>${known.length?known.map(([id,n])=>`<div class="al-stock-row">${COMPOUNDS[id]?`<button class="al-link" data-act="compound" data-id="${id}">${esc(label(id))}</button>`:`<span>${esc(label(id))}</span>`}<strong>${n} ${esc(ITEMS[id]?.unit)}</strong>${at('lab')?`<button data-act="transfer" data-direction="withdraw" data-item="${id}">Carry 1</button>`:''}</div>`).join(''):'<p>Collect a manuscript or purchase materials to stock the laboratory.</p>'}
    ${Object.values(player.satchel||{}).some(Boolean)?`<h3>Your satchel</h3>${Object.entries(player.satchel).filter(([,n])=>n>0).map(([id,n])=>`<div class="al-stock-row"><span>${esc(label(id))}</span><strong>${n} ${esc(ITEMS[id]?.unit)}</strong>${at('lab')?`<button data-act="transfer" data-direction="deposit" data-item="${id}">Store 1</button>`:''}</div>`).join('')}`:''}
    ${s.batches.length?`<h3>Sealed batches</h3>${s.batches.map(b=>`<div class="al-stock-row"><span>${b.characterized?esc(label(b.target)):'Unidentified sample'} · ${b.amount} mmol</span>${b.characterized?`<button data-page="commission">Orders</button><button data-act="discard" data-batch="${esc(b.id)}">Send to waste</button>`:`<button data-act="observe">Examine</button>`}</div>`).join('')}`:''}
    ${player.journal?.length?`<details><summary>Recorded observations</summary>${player.journal.map(j=>`<p>${esc(readable(j.process))} · ${esc(label(j.target))} · ${j.amount} mmol · ${j.purity} mol%</p>`).join('')}</details>`:''}
    ${Object.values(s.waste||{}).some(Boolean)?`<details><summary>Waste ledger</summary>${Object.entries(s.waste).filter(([,n])=>n>0).map(([id,n])=>`<p>${esc(label(id))} · ${n} mmol</p>`).join('')}</details>`:''}
    ${s.documents.length?`<h3>Manuscript shelf</h3>${s.documents.map(id=>`<button class="al-doc-link" data-act="node" data-node="${esc(MANUSCRIPTS[id]?.nodes[0])}">${esc(MANUSCRIPTS[id]?.name)}</button>`).join('')}`:''}
    ${samples.length&&player.knowledge['functional-groups']?`<h3>Field specimens</h3>${samples.map(id=>`<label class="al-control">${esc(readable(id))}<select data-change="identify" data-sample="${id}"><option value="">Identify a group</option>${['alkenes','alcohols','aldehydes','ethers','phenols'].map(k=>option(k,readable(k),'')).join('')}</select></label>`).join('')}`:''}</div>
    <article class="al-compound"><label class="al-control">Compound reference<select data-change="compound">${Object.values(COMPOUNDS).map(c=>option(c.id,c.name,compound.id)).join('')}</select></label>
      ${molecule(compound)}<h3>${esc(compound.name)}</h3><p class="al-formula">${esc(compound.formula)} · ${esc(compound.classification)}</p><p>${esc(compound.property)}</p>
      <details><summary>Handling & storage</summary><p>${esc([].concat(compound.hazards||[]).join('. '))} ${esc(compound.storage)}</p></details>
      <details><summary>Structure & source records</summary><p>${esc(compound.structure)}<br>SMILES <code>${esc(compound.smiles)}</code></p>${compound.groups?.length?`<p>${esc(compound.groups.join(' · '))}</p>`:''}
      <div class="al-reference-links">${(compound.sources||[]).map(url=>{const domain=new URL(url).hostname;return `<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${domain.includes('nist.gov')?'NIST Chemistry WebBook':domain.includes('cdc.gov')?'NIOSH Pocket Guide':domain.includes('pubchem')?'PubChem':esc(domain)}</a>`;}).join('')}</div></details></article></div></section>`;
  }
  function render(force=false) {
    if(!dialog.open)return;
    const state=getState();
    if(!state) { body.textContent='Opening the shared journal…'; return; }
    const here=`${isHost?.()}|${(getMembers?.()||[]).map(m=>m.id).join(',')}|${Object.keys(ALCHEMY_SITES).filter(at).join(',')}`;
    if(!force && state.revision===revision && lastContext===here)return;
    revision=state.revision; lastContext=here;
    const player=playerRecord(state,actor());
    dialog.querySelector('.al-account').textContent=state.coins+' coins';
    dialog.dataset.page=page;
    for(const b of dialog.querySelectorAll('.al-navigation button')) b.setAttribute('aria-current',b.dataset.page===page?'page':'false');
    if(page==='lab' && labView){labView.update();return;}
    unmountAssembly?.();unmountAssembly=null;
    labView?.dispose();labView=null;
    const scroll=body.scrollTop, gv=body.querySelector('.al-graph-viewport'), graphScroll=gv&&[gv.scrollLeft,gv.scrollTop];
    const oldNode=body.querySelector('.al-node[aria-pressed=true]')?.dataset.node;
    const oldFocus=document.activeElement;
    const oldAssayValues=page==='analysis'?Object.fromEntries([...body.querySelectorAll('[data-assay], input[name=assay-identity]:checked')].map(el=>[el.dataset.assay||el.name,el.value])):{};
    const focusInfo=body.contains(oldFocus)&&oldFocus.dataset?{...oldFocus.dataset}:null;
    switch(page) {
      case 'journal': body.innerHTML=journal(state,player);break;
      case 'codex': body.innerHTML=drawCodex(model,state,player); break;
      case 'expedition': body.innerHTML=expedition(state);break;
      case 'shop': body.innerHTML=shop(state,player);break;
      case 'commission': body.innerHTML=orders(state);break;
      case 'stock': body.innerHTML=stock(state,player);break;
      case 'analysis':body.innerHTML=drawAnalysis({state,actorId:actor(),at,route,model,chapter:getChapter?.()});break;
      case 'experiment': body.innerHTML=drawBench(model,state,actor(),at('lab'),route);break;
      case 'lab': {
        if(!at('lab')) {body.innerHTML=`<div class="al-location"><small>The workshop plot</small><h2>Your laboratory</h2><p>Visit the plot to place walls and equipment, inspect the workshop or work at a bench.</p>${route('lab','lab')}</div>`;break;}
        body.innerHTML='<div class="al-lab-host"></div>';
        labView=createLabLayoutView({host:body.firstElementChild,getState,dispatch:perform,actorId:actor(),onExperiment:station=>{
          model.plan.station=station || 'field-bench'; changePage('experiment');
        }});
        break;
      }
    }
    body.scrollTop=scroll;
    if(page==='analysis'){
      for(const el of body.querySelectorAll('[data-assay], input[name=assay-identity]')){
        const value=oldAssayValues[el.dataset.assay||el.name];
        if(value===undefined)continue;
        if(el.type==='radio')el.checked=value===el.value;
        else if(el.tagName!=='SELECT'||[...el.options].some(o=>o.value===value))el.value=value;
      }
    }
    const assemblyStage=body.querySelector('.al-assembly-stage');
    if(assemblyStage)unmountAssembly=mountAssembly(assemblyStage,{
      parts:model.plan.parts, stock:state.stock, process:model.plan.process,
      sample:model.benchStep===2 && state.batches.some(b=>b.process===model.plan.process),
      running:model.benchStep===2&&Date.now()-(model.runStartedAt||0)<2500?{startedAt:model.runStartedAt}:false,
      onFit:model.benchStep===1?id=>body.querySelector(`[data-act="assemble"][data-part="${CSS.escape(id)}"]:not(:disabled)`)?.click():undefined
    });
    if(page==='codex') {
      const viewport=body.querySelector('.al-graph-viewport');bindGraphPan(viewport);
      bindPractice(body,model.node,selections=>perform({type:'practice',node:model.node,selections}));
      if(graphScroll){viewport.scrollLeft=graphScroll[0];viewport.scrollTop=graphScroll[1];}
      if(oldNode!==model.node){
        const node=viewport.querySelector('.al-node[aria-pressed=true]');
        if(node){
          const x=node.offsetLeft*model.zoom,y=node.offsetTop*model.zoom,gutter=12;
          if(x<viewport.scrollLeft||x+node.offsetWidth*model.zoom>viewport.scrollLeft+viewport.clientWidth) viewport.scrollLeft=Math.max(0,x-gutter);
          if(y<viewport.scrollTop||y+node.offsetHeight*model.zoom>viewport.scrollTop+viewport.clientHeight) viewport.scrollTop=Math.max(0,y-gutter);
        }
      }
    }
    if(focusInfo && Object.keys(focusInfo).length){
      const next=[...body.querySelectorAll('button,input,select')].find(el=>Object.entries(focusInfo).every(([k,v])=>el.dataset[k]===v));
      next?.focus({preventScroll:true});
    }
  }
  function changePage(next,context={}) {
    if(!Object.hasOwn(journals,next))next='journal';
    if(context.site && Object.hasOwn(ALCHEMY_SITES,context.site)) {
      site=context.site;
      const m=Object.values(MERCHANTS).find(v=>v.site===site);if(m)merchant=m.id;
    } else if(next==='shop') {
      const local=Object.values(MERCHANTS).find(m=>at(m.site));if(local)merchant=local.id;
    } else if(next==='expedition'&&!ACQUISITION[site])site='garden';
    if(context.merchant && MERCHANTS[context.merchant])merchant=context.merchant;
    if(context.node && NODES[context.node])model.node=context.node;
    if(context.station)model.plan.station=context.station;
    if(context.step!=null)model.benchStep=context.step;
    if(next!==page){labView?.dispose();labView=null;body.replaceChildren();body.scrollTop=0;}
    page=next; render(true);
  }
  function close(notify=false) {
    if(!dialog.open)return;
    unmountAssembly?.();unmountAssembly=null;labView?.dispose();labView=null;dialog.close();say('');
    priorFocus?.focus?.({preventScroll:true});priorFocus=null;
    if(notify)onClose?.();
  }
  function open(next='journal',context={}) {
    if(!dialog.open) {priorFocus=document.activeElement;dialog.showModal();}
    changePage(next,context);
  }
  async function perform(action) {
    if(busy)return {ok:false,reason:'Wait for the previous action to finish.'};
    busy=true;dialog.setAttribute('aria-busy','true');
    try {
      const result=await dispatch(action);
      if(result?.ok===false) {say(result.reason || result.message || 'The action could not be completed.');return result;}
      say(result?.message || 'Recorded in the journal.');
      if(action.type==='run'){
        model.benchStep=2;model.runStartedAt=Date.now();
        if(model.plan.batch){model.plan.batch=null;model.plan.inputs=[{id:'',amount:6},{id:'',amount:6}];}
      }
      if(action.type==='study') {
        // Leave the lesson open after study; show the next unlocked leaf alongside it.
        model.node=action.node;
      }
      if(action.type==='discover') {
        const doc=MANUSCRIPTS[ACQUISITION[action.source]?.document];
        if(doc){model.node=doc.nodes[0];changePage('codex');}
      }
      if(typeof sound==='function')sound(action.type);
      render(true);
      return result || {ok:true};
    } catch(error) {
      const reason=error?.message || 'The action could not be recorded.';say(reason);return {ok:false,reason};
    } finally {busy=false;dialog.removeAttribute('aria-busy');}
  }
  async function click(e) {
    const b=e.target.closest('button');
    if(!b||b.disabled||!dialog.contains(b)||b.closest('.al-lab-host, .al-practice'))return;
    const d=b.dataset;
    if(d.page) {
      if(b.hasAttribute('data-reset-design'))model.benchStep=0;
      changePage(d.page);return;
    }
    switch(d.act) {
      case 'close':close(true);break;
      case 'travel': {
        const target=d.target||page,ctx={site:d.site};
        if(target==='experiment')ctx.step=model.benchStep;
        close(true);travel?.(d.site,target,ctx);break;
      }
      case 'node':model.node=d.node; changePage('codex');break;
      case 'study':await perform({type:'study',node:d.node});break;
      case 'discover':await perform({type:'discover',source:d.source});break;
      case 'zoom-in':case 'zoom-out':model.zoom=Math.min(1.6,Math.max(.65,model.zoom+(d.act==='zoom-in'?.15:-.15)));render(true);break;
      case 'choose-merchant':changePage('shop',{merchant:d.merchant});break;
      case 'buy':case 'sell':await perform({type:d.act,merchant,item:d.item,quantity:d.act==='sell'?1:(model.quantity[d.item]||(['ethanol','acetic-acid'].includes(d.item)?6:1))});break;
      case 'haul':await perform({type:'haul',stage:d.stage});break;
      case 'order':model.selectedOrder=d.order;render(true);break;
      case 'deliver':await perform({type:'deliver',commission:d.order,batch:d.batch});break;
      case 'assay':await perform(readAssayAction(b,dialog));break;
      case 'inspect':await perform({type:'inspect',station:model.plan.station});break;
      case 'transfer':await perform({type:'transfer',direction:d.direction,item:d.item,quantity:1});break;
      case 'discard':await perform({type:'discard',batch:d.batch});break;
      case 'sell-batch':await perform({type:'sell-batch',batch:d.batch});break;
      case 'compound':model.compound=d.id;render(true);break;
      case 'observe':model.benchStep=2;changePage('experiment');break;
      case 'bench-step':model.benchStep=Number(d.step);render(true);break;
      case 'assemble':if(!model.plan.parts.includes(d.part))model.plan.parts.push(d.part);render(true);break;
      case 'unmount':model.plan.parts.pop();render(true);break;
      case 'run':await perform({type:'run',plan:encodePlan(model.plan)});break;
      case 'characterize':await perform({type:'characterize',batch:d.batch,evidence:d.evidence});break;
      case 'import':dialog.querySelector('.al-import-file').click();break;
      case 'export':{
        try {
          const raw=await exportSave(), url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
          const a=document.createElement('a');a.href=url;a.download=isShared?.()?(isHost?.()?'alchemical-workshop.json':'alchemical-seat.json'):'alchemical-journal.json';
          dialog.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);say('Backup exported.');
        }catch(error){say(error.message||'Could not export the journal.');}
        break;
      }
    }
  }
  async function change(e) {
    const input=e.target, d=input.dataset;
    if(input.classList.contains('al-import-file')){
      const file=input.files[0];input.value='';if(!file)return;
      try{
        if(file.size>2_000_000)throw new Error('Choose a journal backup smaller than 2 MB.');
        await importSave(await file.text());model.plan=makePlan();model.benchStep=0;say('Journal restored.');render(true);
      }catch(error){say(error.message||'This file could not be restored.');}
      return;
    }
    switch(d.change){
      case 'branch':{
        const own=Object.values(NODES).filter(n=>n.branch===input.value), shown=revealedNodes(getState());
        model.node=(own.find(n=>shown.has(n.id))||own[0]).id;break;
      }
      case 'site':site=input.value;break;
      case 'merchant':merchant=input.value;break;
      case 'quantity':model.quantity[d.item]=Math.min(48,Math.max(1,Math.floor(Number(input.value)||1)));break;
      case 'process':
        model.plan.process=input.value;model.plan.parts=[];model.plan.mode='';model.plan.batch=null;
        model.plan.inputs=[{id:'',amount:6},{id:'',amount:6}];break;
      case 'batch-feed':{
        const p=model.plan, batch=getState().batches.find(b=>b.id===input.value&&b.characterized);
        p.batch=batch?.id||null;
        if(batch){
          const contents={...batch.produced};
          if(batch.process!=='separation')for(const [id,n] of Object.entries(batch.residue)) contents[id]=(contents[id]||0)+n;
          p.inputs=Object.entries(contents).map(([id,amount])=>({id,amount}));
        }else p.inputs=[{id:'',amount:6},{id:'',amount:6}];
        break;
      }
      case 'input':model.plan.inputs[Number(d.slot)].id=input.value;break;
      case 'charge':model.plan.inputs[Number(d.slot)].amount=Math.min(48,Math.max(1,Math.floor(Number(input.value)||1)));break;
      case 'mode':model.plan.mode=input.value;break;
      case 'compound':model.compound=input.value;break;
      case 'grant':await perform({type:'grant',player:input.value,allow:input.checked});return;
      case 'identify':if(input.value)await perform({type:'identify',sample:d.sample,group:input.value});return;
      default:return;
    }
    render(true);
  }
  dialog.addEventListener('click',click);
  dialog.addEventListener('change',change);
  dialog.addEventListener('cancel',e=>{e.preventDefault();close(true);});
  return {open,close:()=>close(false),get isOpen(){return dialog.open;},update:()=>render(),
    dispose(){close(false);clearTimeout(lastMessageTimer);dialog.remove();}};
}
