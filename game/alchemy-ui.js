import {mountSamples} from './field-samples.js';
import {specimens,sampleId} from '../shared/field-samples.js';
import {ACQUISITION, ALCHEMY_SITES, MANUSCRIPTS, MERCHANTS, playerRecord, rankFor} from '../shared/alchemy.js';
import {NODES} from '../shared/alchemy-content.js';
import {inspectLab} from '../shared/lab-layout.js';
import {createLabLayoutView} from './lab-layout-ui.js';
import {bindGraphPan, drawCodex, revealedNodes} from './alchemy-codex.js';
import {drawBench, encodePlan, makePlan} from './alchemy-bench.js';
import {fieldExpedition, villageShop} from './alchemy-fieldwork.js';
import {mountAssembly} from './alchemy-assembly.js';
import {drawAnalysis,readAssayAction} from './alchemy-analysis.js';
import {bindPractice} from './alchemy-practice.js';
import {esc, readable} from './alchemy-plates.js';
import {coin, icon as folioIcon} from './quest-plates.js';
import {baseChart, chartBox, shift} from './village-map.js';
import './alchemy-ui.css';
import {drawOrders, drawStock} from './alchemy-ledger.js';

const perfumeryArt = new URL('./art/chapter-village.webp', import.meta.url).href;
const perfumeArt = new URL('./art/chapter-still.webp', import.meta.url).href;
const contentsGroups = [
  {title:'Elise’s notes', art:new URL('./art/fieldwork/garden.webp',import.meta.url).href, pages:['journal','expedition','gather','codex']},
  {title:'In the village', art:new URL('./art/fieldwork/market.webp',import.meta.url).href, pages:['shop','commission','stock']},
  {title:'At the workshop', art:new URL('./art/worktable/reflux.webp',import.meta.url).href, pages:['lab','experiment','analysis']}
];
const studyOrder = ['carbon-bonding','structural-formulas','functional-groups','alcohols','carboxylic-acids','esters','esterification'];
const tools = ['stand','flask','condenser'];
const craftActions = new Set(['run','assemble','characterize','deliver','inspect','assay-report']);
const journals = {journal:'Field journal',codex:'Codex',expedition:'Fieldwork',gather:'Field samples',shop:'Trade',lab:'Laboratory',experiment:'Bench',analysis:'Assay',commission:'Orders',stock:'Stockroom'};
const nameOfSite = key => ALCHEMY_SITES[key]?.name || readable(key);

export function createAlchemyUI({host, getState, actorId, dispatch, close:onClose, exportSave, importSave,
    sound, travel, getPosition, getChapter, getMembers, isHost, isShared, gather}) {
  const dialog=document.createElement('dialog');
  dialog.className='alchemy-desk';
  dialog.setAttribute('aria-labelledby','al-folio-title');
  dialog.innerHTML=`<div class="al-shell">
    <header class="al-mast">
      <div class="al-page-heading"><div class="wa-location"><span></span></div><h2 id="al-folio-title" tabindex="-1">Alchemical journal</h2></div>
      <div class="al-folio-tools">
        <span class="al-account" title="Workshop purse">${coin}<span></span></span>
        <button class="game-button game-button--quiet al-contents" data-act="contents" aria-label="Contents" title="Contents" aria-controls="al-contents" aria-expanded="false">${folioIcon('book')}<span>Contents</span></button>
        <button class="game-button game-button--quiet game-button--icon al-close" data-act="close" aria-label="Return to village">${folioIcon('close')}</button>
      </div>
    </header>
    <main class="al-main"></main>
    <nav id="al-contents" class="al-navigation" aria-label="Journal sections" hidden>
      ${contentsGroups.map(group=>`<section><img class="al-index-picture" src="${group.art}" loading="lazy" decoding="async" alt=""><h3>${group.title}</h3><ul>${group.pages.map(id=>`<li><button data-page="${id}">${journals[id]}${folioIcon('book')}</button></li>`).join('')}</ul></section>`).join('')}
      <div class="al-index-files"></div>
    </nav>
    <div class="al-feedback" role="status" aria-live="polite" hidden></div>
    <input type="file" class="al-import-file" accept=".json,application/json" hidden></div>`;
  host.append(dialog);
  const body=dialog.querySelector('.al-main'), feedback=dialog.querySelector('.al-feedback');
  const navigation=dialog.querySelector('.al-navigation');
  const contentsButton=dialog.querySelector('[data-act=contents]');
  const title=dialog.querySelector('#al-folio-title');
  const locationLabel=dialog.querySelector('.wa-location span');
  let heading='Alchemical journal', location='Mara’s perfumery', lastNotes='';

  function showContents(open, moveFocus=false) {
    navigation.hidden=!open;
    body.inert=open;
    samples?.pause(open);
    contentsButton.setAttribute('aria-expanded',String(open));
    contentsButton.setAttribute('aria-label',open?'Return to '+heading:'Contents');
    contentsButton.title=contentsButton.getAttribute('aria-label');
    if(contentsButton.dataset.view!==(open?'index':'page')) {
      contentsButton.dataset.view=open?'index':'page';
      contentsButton.innerHTML=open?`${folioIcon('left')}<span>Back</span>`:`${folioIcon('book')}<span>Contents</span>`;
    }
    title.textContent=open?'Contents':heading;
    locationLabel.textContent=open?'Alchemical journal':location;
    if(moveFocus) {
      if(open) navigation.querySelector('[aria-current="page"]')?.focus();
      else contentsButton.focus({preventScroll:true});
    }
  }

  function setHeading() {
    const head=body.querySelector('.al-section-title');
    const pageTitle=head?.querySelector('h2'), place=head?.querySelector('small');
    heading=pageTitle?.textContent || (page==='lab'?'Your laboratory':journals[page]);
    location=place?.textContent || (page==='lab'?'The workshop plot':'Mara’s perfumery');
    // Keep section controls (such as a branch selector) beside their own content.
    if(pageTitle) {
      const wrapper=pageTitle.parentElement;
      pageTitle.remove();
      place?.remove();
      if(wrapper!==head && !wrapper.children.length)wrapper.remove();
      if(!head.children.length)head.remove();
    }
    showContents(!navigation.hidden);
  }

  let unmountAssembly=null,samples=null;
  let page='journal', site='garden', merchant='supplier', labView=null, revision=-1, lastContext='', busy=false, priorFocus=null, lastMessageTimer;
  const model={node:null,zoom:1,plan:makePlan(),benchStep:0,compound:'ethanol',quantity:{},selectedOrder:'ferry-essence'};
  const actor=()=>typeof actorId==='function'?actorId():actorId;
  const at=key=>{
    const s=ALCHEMY_SITES[key], p=getPosition?.();
    return Boolean(s && p && Math.hypot(s.x-p.x,s.z-p.z)<=2.35);
  };
  const route=(key,target,caption)=>`<button class="al-primary" data-act="travel" data-site="${key}" data-target="${target}">${esc(caption || 'Walk to '+nameOfSite(key))} ${folioIcon('route')}</button>`;
  const link=(target,title)=>`<button class="al-primary" data-page="${target}">${esc(title)} ${folioIcon('arrow')}</button>`;
  function say(message) {
    clearTimeout(lastMessageTimer);
    feedback.textContent=message || '';
    feedback.hidden=!message;
    if(message) lastMessageTimer=setTimeout(()=>{feedback.hidden=true;},6500);
  }
  function guide(s,player) {
    const end=s.commissions.includes('ferry-essence');
    if(end) return {title:'The order is delivered',text:'Mara has paid for the first essence. Your laboratory can now take on another investigation.',button:link('commission','Read guild orders')};
    if(!s.documents.includes('fragrance')) return {title:'Find Elise’s field notes',text:'Elise left her satchel on a bench in the old gardens. Look inside for her fragrance manuscript.',button:at('garden')?link('expedition','Inspect the garden satchel'):route('garden','expedition','Visit the garden')};
    const node=studyOrder.find(id=>NODES[id]&&!player.knowledge[id]);
    if(node) return {title:'Read the fragrance manuscript',text:`Begin with ${NODES[node].name.toLowerCase()}. Trace the structures Elise drew for Mara’s essence.`,button:`<button class="al-primary" data-act="node" data-node="${node}">Read ${esc(NODES[node].name)} ${folioIcon('arrow')}</button>`};
    const batch=s.batches.find(b=>b.process==='esterification');
    if(batch) {
      if(!batch.characterized) return {title:'Identify the new sample',text:'Compare its structural evidence with the product in the notebook before releasing it.',button:at('lab')?'<button class="al-primary" data-act="observe">Inspect sample</button>':route('lab','experiment','Return to the bench')};
      if(s.inspection!==s.layoutRevision) return {title:'Pass the workshop inspection',text:'An inspector checks that safety stations are reachable and the bench is ventilated before Mara accepts a batch.',button:at('lab')?'<button class="al-primary" data-act="inspect">Inspect workshop</button>':route('lab','commission','Return for inspection')};
      return {title:'Deliver the essence',text:'Mara’s order desk accepts characterized batches with the requested identity and quantity.',button:at('perfumer')?link('commission','Present the batch'):route('perfumer','commission','Visit Mara’s desk')};
    }
    const quantities=['ethanol','acetic-acid'].filter(id=>(s.stock[id]||0)<6);
    if(quantities.length) return {title:'Collect the two starting materials',text:'Ione sells the reagents by the millimole. Buy 6 mmol each of ethanol and ethanoic acid.',button:at('market')?link('shop','Open the reagent stall'):route('market','shop','Visit Ione’s stall')};
    const part=tools.find(id=>!s.stock[id]);
    if(part) return {title:'Fit out the workbench',text:'Ada’s cart supplies the stand, flask and condenser for the essence apparatus.',button:at('glass')?`<button class="al-primary" data-act="choose-merchant" data-merchant="glassblower">Browse glassware</button>`:route('glass','shop','Visit the glass cart')};
    if(!inspectLab(s.lab).capabilities.includes('ventilation')) return {title:'Ventilate the workroom',text:'Extend the floor beside the work table, then fit an extraction hood within reach.',button:at('lab')?link('lab','Open the plot'):route('lab','lab','Visit the workshop plot')};
    return {title:'Prepare Mara’s essence',text:'Choose the reagents at the bench, fit the glassware and identify the product.',button:at('lab')?link('experiment','Open the experiment bench'):route('lab','experiment','Visit the workbench')};
  }
  function updateIndexNotes(s) {
    const shared=isShared?.();
    const members=getMembers?.() || Object.keys(s.players).map(id=>({id,name:id}));
    const container=navigation.querySelector('.al-index-files');
    const markup=`<details class="al-files"><summary>${shared?'Shared laboratory & recovery':'Journal backups'}</summary>
      ${shared&&isHost?.()?`<div class="al-grants">${members.filter(m=>m.id!==actor()).map(m=>`<label><input type="checkbox" data-change="grant" value="${esc(m.id)}"${s.grants.includes(m.id)?' checked':''}> ${esc(m.name||m.id)} may spend and build</label>`).join('')||'Invite another traveller to share the laboratory.'}</div>`:''}
      ${shared?'<p>Keep a backup before leaving. After a restart the host restores the laboratory, then returning travellers restore their own passes.</p>':''}
      <div class="al-actions">${exportSave?`<button data-act="export">${shared?(isHost?.()?'Save room backup':'Save seat pass'):'Export journal'}</button>`:''}
      ${importSave?'<button data-act="import">Restore from file</button>':''}</div></details><details class="al-files"><summary>Safe work in the village</summary><p>Keep unknowns sealed and labelled. Read each compound’s hazards in the stockroom. Place ventilation, washing and waste facilities within reach, and leave access to safety equipment clear. A passed inspection applies to this virtual workshop only.</p><button data-act="open-reference">Open compound reference</button></details>`;
    if(markup===lastNotes)return;
    lastNotes=markup;
    const expanded=[...container.querySelectorAll('details')].map(row=>row.open);
    container.innerHTML=markup;
    container.querySelectorAll('details').forEach((row,i)=>{row.open=Boolean(expanded[i]);});
  }

  function journal(s,player) {
    const next=guide(s,player);
    const hasBatch=s.batches.length>0 || s.commissions.includes('ferry-essence');
    return `<section class="al-journal">
      <header class="al-section-title"><div><small>Mara’s perfumery</small><h2>The essence commission</h2></div></header>
      <div class="al-journal-spread"><figure class="al-commission-scene"><img src="${hasBatch?perfumeArt:perfumeryArt}" alt="${hasBatch?'The First Ferry flacon beside its ingredients':'Mara and the traveller outside the village perfumery'}"></figure>
      <div class="al-journal-leaf">${!s.documents.includes('fragrance')?`<blockquote class="al-mara-quote">“I kept the formula. She kept the margins.”</blockquote>`:''}<h3>${esc(next.title)}</h3><p>${esc(next.text)}</p>
      ${next.button}
      <div class="al-standing">${esc(rankFor(player.xp))} · ${player.xp} XP · Reputation ${player.reputation||0}</div>
      </div></div></section>`;
  }
  function expedition(s) { return fieldExpedition(s,site,at,route); }
  function shop(s,player) { return villageShop(s,player,merchant,model,at,route,link); }
  function render(force=false) {
    if(!dialog.open)return;
    const state=getState();
    if(!state) { body.textContent='Opening the shared journal…'; return; }
    const here=`${isHost?.()}|${(getMembers?.()||[]).map(m=>m.id).join(',')}|${Object.keys(ALCHEMY_SITES).filter(at).join(',')}`;
    if(!force && state.revision===revision && lastContext===here)return;
    revision=state.revision; lastContext=here;
    const player=playerRecord(state,actor());
    dialog.querySelector('.al-account span').textContent=state.coins+' coins';
    updateIndexNotes(state);
    dialog.dataset.page=page;
    for(const b of navigation.querySelectorAll('[data-page]')) {
      if(b.dataset.page===page)b.setAttribute('aria-current','page');
      else b.removeAttribute('aria-current');
    }
    if(samples&&page==='gather'){samples.update();return;}
    samples?.dispose();samples=null;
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
      case 'gather':
        samples=mountSamples(body,{model,getState,at,route,perform,sound,setTitle(name,where){
          heading=name;location=where;showContents(!navigation.hidden);
        }});
        body.scrollTop=0;return;
      case 'expedition': body.innerHTML=expedition(state);break;
      case 'shop': body.innerHTML=shop(state,player);break;
      case 'commission': body.innerHTML=drawOrders(model.selectedOrder,state,at,route,model.offerBatch);break;
      case 'stock': body.innerHTML=drawStock(model,state,player,getChapter?.(),at,route);break;
      case 'analysis':body.innerHTML=drawAnalysis({state,actorId:actor(),at,route,model,chapter:getChapter?.()});break;
      case 'experiment': body.innerHTML=drawBench(model,state,actor(),at('lab'),route);break;
      case 'lab': {
        if(!at('lab')) {
          const plot=ALCHEMY_SITES.lab;
          body.innerHTML=`<section class="al-plot-page"><header class="al-section-title"><div><small>The workshop plot</small><h2>Your laboratory</h2></div></header>
            <div class="al-plot-spread"><svg class="al-plot-map" viewBox="${chartBox}" role="img" aria-label="The workshop gate on the west side of the village">${baseChart()}<g transform="${shift(plot.x,plot.z)}"><circle r="8" fill="var(--ui-teal)" stroke="var(--ui-cream)" stroke-width="2"/><circle r="2.3" fill="var(--ui-cream)"/></g></svg>
            <div class="al-location"><p>Your workshop is west of the perfumery. Head inside to build, move equipment or work at the bench.</p>${route('lab','lab','Walk to the workshop')}</div></div></section>`;
          break;
        }
        body.innerHTML='<div class="al-lab-host"></div>';
        labView=createLabLayoutView({host:body.firstElementChild,getState,dispatch:perform,actorId:actor(),onExperiment:station=>{
          model.plan.station=station || 'field-bench'; changePage('experiment');
        }});
        break;
      }
    }
    for(const action of body.querySelectorAll('button.al-primary')){
      action.classList.add('game-button',craftActions.has(action.dataset.act)?'game-button--craft':'game-button--primary');
    }
    setHeading();
    body.scrollTop=page==='codex' && oldNode!==model.node ? 0 : scroll;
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
    showContents(false);
    if(!Object.hasOwn(journals,next))next='journal';
    if(context.site && Object.hasOwn(ALCHEMY_SITES,context.site)) {
      site=context.site;
      const m=Object.values(MERCHANTS).find(v=>v.site===site);if(m)merchant=m.id;
    } else if(next==='shop') {
      const local=Object.values(MERCHANTS).find(m=>at(m.site));if(local)merchant=local.id;
    } else if(next==='expedition'&&!ACQUISITION[site])site='garden';
    if(next==='gather'){
      const available=Object.keys(specimens).filter(id=>getState().stock[sampleId(id)]);
      model.sample=specimens[context.site]?context.site:context.sample||available.find(at)||available[0]||model.sample||'iron';
    }
    if(context.merchant && MERCHANTS[context.merchant])merchant=context.merchant;
    if(context.node && NODES[context.node])model.node=context.node;
    if(context.station)model.plan.station=context.station;
    if(context.step!=null)model.benchStep=context.step;
    if(next!==page){say('');labView?.dispose();labView=null;body.replaceChildren();body.scrollTop=0;}
    page=next; render(true);
  }
  function close(notify=false) {
    if(!dialog.open)return;
    showContents(false);
    samples?.dispose();samples=null;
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
      if(action.type==='prepare'){say('');render(true);return result;}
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
      if(d.page==='stock') model.stockLeaf=d.stockLeaf || 'shelves';
      if(b.hasAttribute('data-reset-design'))model.benchStep=0;
      const fromContents=navigation.contains(b);
      changePage(d.page);
      if(fromContents)title.focus({preventScroll:true});
      return;
    }
    switch(d.act) {
      case 'open-reference':model.stockLeaf='reference';changePage('stock');title.focus({preventScroll:true});break;
      case 'contents':showContents(navigation.hidden,true);break;
      case 'close':close(true);break;
      case 'travel': {
        const target=d.target||page,ctx={site:d.site};
        if(target==='gather')ctx.sample=model.sample;
        if(target==='experiment')ctx.step=model.benchStep;
        close(true);travel?.(d.site,target,ctx);break;
      }
      case 'node':model.node=d.node; changePage('codex');break;
      case 'study':await perform({type:'study',node:d.node});break;
      case 'gather':gather(model.sample);break;
      case 'discover':await perform({type:'discover',source:d.source});break;
      case 'zoom-in':case 'zoom-out':model.zoom=Math.min(1.6,Math.max(.65,model.zoom+(d.act==='zoom-in'?.15:-.15)));render(true);break;
      case 'choose-merchant':changePage('shop',{merchant:d.merchant});break;
      case 'buy':case 'sell':await perform({type:d.act,merchant,item:d.item,quantity:d.act==='sell'?1:(model.quantity[d.item]||(['ethanol','acetic-acid'].includes(d.item)?6:1))});break;
      case 'haul':await perform({type:'haul',stage:d.stage});break;
      case 'order':model.selectedOrder=d.order;render(true);body.scrollTop=0;title.focus({preventScroll:true});break;
      case 'deliver':await perform({type:'deliver',commission:d.order,batch:d.batch || body.querySelector('.commission-batch select')?.value});break;
      case 'assay':await perform(readAssayAction(b,dialog));break;
      case 'inspect':await perform({type:'inspect',station:model.plan.station});break;
      case 'transfer':await perform({type:'transfer',direction:d.direction,item:d.item,quantity:1});break;
      case 'discard':await perform({type:'discard',batch:d.batch});break;
      case 'sell-batch':await perform({type:'sell-batch',batch:d.batch});break;
      case 'stock-leaf':model.stockLeaf=d.leaf;render(true);body.scrollTop=0;break;
      case 'compound':model.compound=d.id;model.stockLeaf='reference';render(true);body.scrollTop=0;break;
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
      case 'offer-batch':model.offerBatch=input.value;return;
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
  dialog.addEventListener('cancel',e=>{
    e.preventDefault();
    if(navigation.hidden)close(true);
    else showContents(false,true);
  });
  return {open,close:()=>close(false),get isOpen(){return dialog.open;},update:()=>render(),
    dispose(){close(false);clearTimeout(lastMessageTimer);dialog.remove();}};
}
