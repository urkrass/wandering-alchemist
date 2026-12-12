import {fieldTools,toolFor,checkStroke} from './gathering.js';
import {specimens,regrowthMs,ruinChance,sampleId,productId} from './field-samples.js';
// Transactions run identically in a solo save and a private RPG room. Locations,
// chapter evidence, actor identity and permissions always come from the caller's authority.
import { COMPOUNDS, NODES, PROCESSES } from './alchemy-content.js';
import { isPossibleBatch, simulateExperiment } from './alchemy-science.js';
import { evaluatePractice } from './alchemy-practice.js';
import { ASSAY_RECORD, advanceAssay, freshAssay, validAssay } from './alchemy-assay.js';
import { freshLabLayout, changeLabLayout, inspectLab, isValidLabLayout } from './lab-layout.js';
import { ALCHEMY_SITES } from './alchemy-sites.js';
import { ACQUISITION, COMMISSIONS, ITEMS, MANUSCRIPTS, MERCHANTS } from './alchemy-trade.js';
export { ALCHEMY_SITES, ACQUISITION, COMMISSIONS, ITEMS, MANUSCRIPTS, MERCHANTS };

const cap=1000000;
const has=(record,key)=>typeof key==='string' && Object.hasOwn(record,key);
const record=v=>v!==null && typeof v==='object' && !Array.isArray(v);
const count=(n,maximum=cap)=>Number.isSafeInteger(n) && n>=0 && n<=maximum;
const validActor=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id)&&!has(Object.prototype,id)&&id!=='prototype';
const ids=(array,validate,limit=150)=>Array.isArray(array)&&array.length<=limit&&new Set(array).size===array.length&&array.every(validate);
const amounts=(v,catalog)=>record(v)&&Object.entries(v).every(([id,q])=>has(catalog,id)&&count(q));
export function initialAlchemy(){
  return {version:1,revision:0,coins:90,stock:{},documents:[],discoveries:[],lab:freshLabLayout(),players:{},batches:[],
    commissions:[],grants:[],nextBatch:1,layoutRevision:0,inspection:null,stationBusy:{},waste:{},assay:freshAssay()};
}
function newPlayer(){
  return {xp:0,reputation:0,knowledge:{},awards:[],haul:null,journal:[],satchel:{}};
}
export function playerRecord(state,id){return state&&has(state.players,id)?state.players[id]:newPlayer();}
const ranks=[[0,'Novice'],[120,'Apprentice'],[320,'Journeyman'],[550,'Alchemist'],[850,'Senior Alchemist'],[1200,'Master Alchemist']];
const rankIndex=xp=>Math.max(0,ranks.filter(([threshold])=>xp>=threshold).length-1);
export const rankFor=xp=>ranks[rankIndex(xp)][1];
export const satchelSlots=xp=>4+rankIndex(xp);
function validPlayer(p){
  return record(p)&&amounts(p.satchel,ITEMS)&&Object.keys(p.satchel).every(id=>ITEMS[id].kind!=='document')&&count(p.xp)
    &&(p.tool===undefined||p.tool===null||has(fieldTools,p.tool))
    &&(p.harvests===undefined||record(p.harvests)&&Object.entries(p.harvests).every(([id,t])=>has(specimens,id)&&count(t,Number.MAX_SAFE_INTEGER)))&&count(p.reputation)&&record(p.knowledge)&&Object.entries(p.knowledge).every(([id,v])=>has(NODES,id)&&['studied','mastered'].includes(v))
    &&ids(p.awards,s=>typeof s==='string'&&/^[a-z-]+(:[a-z-]+){0,2}$/.test(s),300)&&(p.haul===null||p.haul==='market')
    &&Array.isArray(p.journal)&&p.journal.length<=12&&p.journal.every(e=>record(e)&&has(PROCESSES,e.process)&&has(COMPOUNDS,e.target)&&count(e.amount)&&count(e.purity,100));
}
function validBatch(b,next){
  return record(b)&&/^lot-[1-9][0-9]*$/.test(b.id)&&Number(b.id.slice(4))<next&&validActor(b.actor)&&has(PROCESSES,b.process)&&b.target===PROCESSES[b.process].target
    &&amounts(b.produced,COMPOUNDS)&&amounts(b.residue,COMPOUNDS)&&count(b.amount)&&b.amount>0&&b.produced[b.target]===b.amount
    &&count(b.purity,100)&&typeof b.characterized==='boolean'&&b.observation===PROCESSES[b.process].observation
    &&ids(b.evidence,id=>has(COMPOUNDS,id),5)&&b.evidence.includes(b.target)&&isPossibleBatch(b);
}
export function restoreAlchemy(value){
  if(!record(value)||value.version!==1||!count(value.revision,Number.MAX_SAFE_INTEGER)||!count(value.coins)||!amounts(value.stock,ITEMS)
    ||!ids(value.documents,id=>has(MANUSCRIPTS,id))||!ids(value.discoveries,id=>has(ACQUISITION,id))||!isValidLabLayout(value.lab)
    ||!record(value.players)||Object.keys(value.players).length>128||!Object.entries(value.players).every(([id,p])=>validActor(id)&&validPlayer(p))
    ||!count(value.nextBatch,Number.MAX_SAFE_INTEGER)||value.nextBatch<1||!Array.isArray(value.batches)||value.batches.length>32
    ||!value.batches.every(b=>validBatch(b,value.nextBatch))||new Set(value.batches.map(b=>b.id)).size!==value.batches.length
    ||!count(value.layoutRevision,Number.MAX_SAFE_INTEGER)||(value.inspection!==null&&value.inspection!==value.layoutRevision)
    ||!amounts(value.waste,COMPOUNDS)||!ids(value.grants,validActor,128)||!ids(value.commissions,id=>has(COMMISSIONS,id))
    ||!record(value.stationBusy)||Object.keys(value.stationBusy).length>96
    ||!Object.entries(value.stationBusy).every(([id,time])=>/^(field-bench|piece-[1-9][0-9]*)$/.test(id)&&record(time)&&count(time.until,Number.MAX_SAFE_INTEGER)&&ids(time.apparatus,v=>ITEMS[v]?.kind==='glassware',3)))return null;
  const assay=value.assay===undefined?freshAssay():value.assay;
  if(!validAssay(assay,value.lab,validActor))return null;
  return structuredClone({...value,assay});
}
export function remapAlchemyActor(state,from,to){
  if(!state||from===to||!validActor(from)||!validActor(to)||has(state.players,to))return state;
  const next=structuredClone(state);
  if(has(next.players,from)){next.players[to]=next.players[from];delete next.players[from];}
  next.grants=[...new Set(next.grants.map(id=>id===from?to:id))];
  for(const batch of next.batches)if(batch.actor===from)batch.actor=to;
  if(next.assay?.analyst===from)next.assay.analyst=to;
  return next;
}
export function mayManageAlchemy(state,id,hostId){return id===hostId||state.grants.includes(id);}
function payXp(p,entry,points){
  if(p.awards.includes(entry))return false;
  p.awards.push(entry);p.xp=Math.min(cap,p.xp+points);return true;
}
function master(p,leaves){
  for(const id of leaves)if(p.knowledge[id]==='studied')p.knowledge[id]='mastered';
}
function enterStock(dest,from){
  for(const [id,q] of Object.entries(from))dest[id]=(dest[id]||0)+q;
}
// A certified batch earns a modest production margin beyond the guild's three introductory orders.
export function batchMarketPrice(batch){
  if(!batch?.characterized||!has(PROCESSES,batch.process))return 0;
  const premium=batch.process==='separation'&&batch.purity>=70?1:0;
  return batch.amount*(4+premium);
}
function recordSold(s,batch){s.batches=s.batches.filter(b=>b.id!==batch.id);}
function availablePieces(state,item,now) {
  const fitted=Object.values(state.stationBusy).filter(job=>job.until>now&&job.apparatus.includes(item)).length;
  return (state.stock[item]||0)-fitted;
}
export function scienceContext(state,actorId,station='field-bench',batchId=null,now=Date.now()){
  const {capabilities}=inspectLab(state.lab,station);
  const apparatus=Object.keys(state.stock).filter(id=>ITEMS[id]?.kind==='glassware'&&availablePieces(state,id,now)>0);
  const batch=state.batches.find(b=>b.id===batchId&&b.characterized);
  const inventory=batchId?{}:{...state.stock};
  if(batch){enterStock(inventory,batch.produced);if(batch.process!=='separation')enterStock(inventory,batch.residue);}
  return {inventory,knowledge:playerRecord(state,actorId).knowledge,capabilities:[...capabilities,...apparatus]};
}
const signals={esterification:['ethyl-acetate','acetic-acid','ethanol'],hydrolysis:['ethanol','ethyl-acetate','acetic-acid'],separation:['water','ethyl-acetate','ethanol']};
const matches=(left,right)=>record(left)&&record(right)&&Object.keys(left).length===Object.keys(right).length&&Object.entries(left).every(([id,q])=>q===right[id]);
const sampleIds={orange:'limonene',lavender:'linalool',vanilla:'vanillin'};
const groups={alkenes:'alkene',alcohols:'alcohol',aldehydes:'aldehyde',ethers:'ether',phenols:'phenol'};

export function applyAlchemyAction(state,action,ctx){
  const no=reason=>({ok:false,state,reason});
  if(!state||state.version!==1||!record(action)||!ctx||!validActor(ctx.id)||!validActor(ctx.hostId))return no('The workshop could not read that action.');
  if(action.revision!==undefined && action.revision!==state.revision)return no('The workshop has changed. Check the latest ledger and try again.');
  const at=id=>has(ALCHEMY_SITES,id)&&Number.isFinite(ctx.x)&&Number.isFinite(ctx.z)
    &&Math.hypot(ctx.x-ALCHEMY_SITES[id].x,ctx.z-ALCHEMY_SITES[id].z)<=2.35;
  const go=id=>no('Visit '+ALCHEMY_SITES[id].name+' first.');
  const manager=mayManageAlchemy(state,ctx.id,ctx.hostId);
  const keeper=()=>no('Ask the room keeper for workshop spending and building permission.');
  const s=structuredClone(state);
  if(!has(s.players,ctx.id)&&Object.keys(s.players).length>=128)return no('This ledger has reached its traveller limit.');
  const p=s.players[ctx.id]??=newPlayer();
  const ok=(message,outcome)=>{
    if(!count(s.coins)||!amounts(s.stock,ITEMS)||!amounts(s.waste,COMPOUNDS)||!amounts(p.satchel,ITEMS))return no('The workshop has reached its storage or purse limit.');
    if(Object.values(p.satchel).filter(q=>q>0).length>satchelSlots(p.xp))return no('Your satchel is full. Deposit materials at the workshop first.');
    s.revision++;
    return {ok:true,state:s,message,...(outcome?{outcome}:{})};
  };
  switch(action.type){
    case 'grant': {
      if(ctx.id!==ctx.hostId)return keeper();
      const id=action.player;
      if(!validActor(id)||id===ctx.hostId||!has(ctx.players||{},id)||ctx.players[id]?.connected===false)return no('Choose a traveller currently in the room.');
      if(action.allow===false)s.grants=s.grants.filter(v=>v!==id);
      else if(!s.grants.includes(id))s.grants.push(id);
      return ok(action.allow===false?'Workshop permission withdrawn.':'Workshop permission granted.');
    }
    case 'equip-tool': {
      if(action.tool!==null&&!has(fieldTools,action.tool))return no('Choose an instrument from your field kit.');
      p.tool=action.tool;
      ctx.strokes?.delete(ctx.id);
      return ok(p.tool?fieldTools[p.tool].name+' equipped.':'Field tool stowed.');
    }
    case 'gather': {
      const id=action.source;
      if(!has(specimens,id)||!count(ctx.now,Number.MAX_SAFE_INTEGER))return no('Choose a field site.');
      if(!at(id))return go(id);
      const required=toolFor[id];
      if(p.tool!==required)return no('Equip '+fieldTools[required].name+' first.');
      if(!ctx.strokes)return no('Start gathering at the marked site.');
      const times=p.harvests??={};
      const remaining=(times[id]??-regrowthMs)+regrowthMs-ctx.now;
      if(remaining>0)return no('Return in '+Math.ceil(remaining/1000)+' s for another sample.');
      const stroke=checkStroke(required,ctx.strokes.get(ctx.id),action,ctx.now,ctx.jitter??0);
      if(!stroke.ok)return no(stroke.reason);
      if(!stroke.complete){
        ctx.strokes.set(ctx.id,stroke.work);
        return {ok:true,state,working:true};
      }
      ctx.strokes.delete(ctx.id);
      times[id]=ctx.now;
      enterStock(s.stock,{[sampleId(id)]:1});
      payXp(p,'gather:'+id,5);
      return ok(specimens[id].name+' added to the stockroom.');
    }
    case 'prepare': {
      const id=action.source;
      if(!has(specimens,id))return no('Select a field sample.');
      if(!at('lab'))return go('lab');
      const sample=specimens[id],raw=sampleId(id);
      if(!count(action.choice,sample.choices.length-1))return no('Choose a refinement method.');
      if(!s.stock[raw])return no('Gather '+sample.name.toLowerCase()+' first.');
      if(sample.reagent&&!(s.stock[sample.reagent]>=sample.quantity))return no('Visit Ione for '+ITEMS[sample.reagent].name.toLowerCase()+'.');
      // Only the authority rolls, once per accepted mistake. A saved portion still
      // advances the ledger so a stale action cannot roll a second time.
      const wrong=action.choice!==sample.answer;
      if(wrong&&(ctx.random??Math.random)()>=ruinChance)return ok('Batch saved. All materials recovered.','saved');
      s.stock[raw]--;
      if(sample.reagent)s.stock[sample.reagent]-=sample.quantity;
      if(wrong)return ok('Batch ruined. The materials for this attempt were lost.','ruined');
      enterStock(s.stock,{[productId(id)]:1});
      payXp(p,'prepare:'+id,20);
      return ok(sample.product+' added to the stockroom.','success');
    }
    case 'discover': {
      if(!has(ACQUISITION,action.source))return no('Choose a marked manuscript source.');
      const source=action.source,reward=ACQUISITION[source];
      if(!at(source))return go(source);
      if(s.discoveries.includes(source))return no('This parcel has already been collected for the workshop.');
      const pack=ctx.combat?.fighters?.[ctx.id]?.pack||ctx.pack;
      if(source==='cache'&&!(pack?.reward===true||pack?.weapons?.includes('maul')))return no('Win a sparring bout to earn the key to this supply chest.');
      if(source==='ferry'&&ctx.chapter?.tide!=='open')return no('Lift the ferry chest latch to release the cargo first.');
      s.discoveries.push(source);
      if(s.documents.includes(reward.document))enterStock(s.stock,{[reward.document]:1});
      else s.documents.push(reward.document);
      enterStock(action.destination==='satchel'?p.satchel:s.stock,reward.stock);
      payXp(p,'discover:'+reward.document,40);
      if(source==='cache'||source==='ferry')payXp(p,'expedition:'+source,40);
      return ok(MANUSCRIPTS[reward.document].name+' is on the workshop shelf.');
    }
    case 'study': {
      const id=action.node;
      if(!has(NODES,id)||!s.documents.some(doc=>MANUSCRIPTS[doc].nodes.includes(id)))return no('Find a manuscript containing this leaf.');
      if(p.knowledge[id])return no('You have already studied this leaf.');
      const missing=NODES[id].prerequisites.find(pre=>!p.knowledge[pre]);
      if(missing)return no('Study '+NODES[missing].name+' first.');
      p.knowledge[id]='studied';
      return ok(NODES[id].name+' is now in your Codex.');
    }
    case 'practice': {
      const node=action.node;
      if(!has(NODES,node)||p.knowledge[node]!=='studied')return no('Study this leaf first, or open another exercise if it is already mastered.');
      if(!evaluatePractice(node,action.selections))return no('Look again at the marked evidence and the worked example on the leaf.');
      master(p,[node]);payXp(p,'practice:'+node,30);
      return ok(NODES[node].name+' mastered through application.');
    }
    case 'identify': {
      const id=action.sample,group=action.group;
      if(!has(sampleIds,id)||!ctx.chapter?.items?.includes(id))return no('Collect this specimen through the First Ferry investigation.');
      if(!p.knowledge['functional-groups'])return no('Study functional groups before annotating the specimen.');
      if(!has(groups,group)||!COMPOUNDS[sampleIds[id]].groups.includes(groups[group]))return no('Compare the connected atoms on the specimen plate again.');
      if(!payXp(p,'identify:'+id+':'+group,30))return no('That group is already recorded on this specimen.');
      master(p,['functional-groups',group]);return ok('Recorded the '+groups[group]+' on '+COMPOUNDS[sampleIds[id]].name+'.');
    }
    case 'buy': case 'sell': {
      if(!has(MERCHANTS,action.merchant))return no('Choose a village merchant.');
      const merchant=MERCHANTS[action.merchant],q=action.quantity??1,id=action.item,buy=action.type==='buy';
      if(!at(merchant.site))return go(merchant.site);
      if(!manager)return keeper();
      const prices=buy?merchant.sells:merchant.buys;
      if(!has(prices,id)||!Number.isInteger(q)||q<1||q>100)return no('Choose a listed item and a whole quantity from 1 to 100.');
      const price=q*prices[id];
      if(buy){
        if(s.coins<price)return no('The workshop purse is short. Carry a parcel from Ione to Mara for ten marks.');
        s.coins-=price;
        const newBook=ITEMS[id].kind==='document'&&!s.documents.includes(id);
        if(newBook){s.documents.push(id);payXp(p,'discover:'+id,40);}
        const remain=q-(newBook?1:0);
        if(remain)enterStock(action.destination==='satchel'&&ITEMS[id].kind!=='document'?p.satchel:s.stock,{[id]:remain});
      }else{
        if((s.stock[id]||0)<q)return no('There is not enough surplus stock to sell.');
        if(ITEMS[id].kind==='glassware' && availablePieces(s,id,ctx.now??0)<q)return no('That piece is still fitted to an active bench.');
        s.stock[id]-=q;s.coins+=price;
      }
      return ok((buy?'Bought ':'Sold ')+q+' × '+ITEMS[id].name+'.');
    }
    case 'transfer': {
      if(!at('lab'))return go('lab');
      const {item,quantity=1,direction}=action;
      if(!has(ITEMS,item)||ITEMS[item].kind==='document'||!['deposit','withdraw'].includes(direction)||!Number.isInteger(quantity)||quantity<1||quantity>100)return no('Choose a portable item and a whole quantity from 1 to 100.');
      const take=direction==='withdraw';
      if(take&&!manager)return keeper();
      const from=take?s.stock:p.satchel,to=take?p.satchel:s.stock;
      const available=take&&ITEMS[item].kind==='glassware'?availablePieces(s,item,ctx.now??0):from[item]||0;
      if(available<quantity)return no('There are not enough available pieces to transfer.');
      from[item]-=quantity;enterStock(to,{[item]:quantity});
      return ok(take?'Placed in your personal satchel.':'Deposited in the communal stockroom.');
    }
    case 'haul': {
      if(action.stage==='collect'){
        if(!at('market'))return go('market');
        if(p.haul)return no('Carry the parcel you already signed for to Mara.');
        p.haul='market';return ok('Carry Ione’s sealed delivery to Mara’s order desk.');
      }
      if(action.stage!=='deliver'||!p.haul)return no('Collect a sealed parcel from Ione first.');
      if(!at('perfumer'))return go('perfumer');
      p.haul=null;s.coins+=10;payXp(p,'haul',20);
      return ok('Mara signed for the parcel. Ten marks are in the workshop purse.');
    }
    case 'layout': {
      if(!at('lab'))return go('lab');
      if(!manager)return keeper();
      if(action.revision!==state.revision)return no('Review the current workshop plan before changing it.');
      if(Object.values(s.stationBusy).some(job=>job.until>(ctx.now??0)))return no('Wait until active glassware has settled before rebuilding.');
      if(s.assay?.cabinet && action.edit?.id===s.assay.cabinet && ['remove','move'].includes(action.edit.op))return no('Keep this quarantine cabinet in place until the sealed consignment is identified and released.');
      if(s.assay?.balance && action.edit?.id===s.assay.balance && ['remove','move'].includes(action.edit.op))return no('Record the gross mass before changing the balance used for the tare.');
      const change=changeLabLayout(s.lab,action.edit);
      if(!change.ok)return no(change.message);
      if(change.cost>s.coins)return no('The workshop purse cannot cover this construction.');
      s.coins-=change.cost;s.lab=change.layout;s.layoutRevision++;s.inspection=null;
      const stations=new Set(s.lab.objects.filter(o=>o.kind==='bench').map(o=>o.id));
      for(const id of Object.keys(s.stationBusy))if(!stations.has(id))delete s.stationBusy[id];
      return ok(change.message);
    }
    case 'assay': {
      const result=advanceAssay(s.assay||freshAssay(),action,{id:ctx.id,at,layout:s.lab,chapter:ctx.chapter,knowledge:p.knowledge});
      if(!result.ok)return no(result.reason);
      s.assay=result.assay;
      if(action.op==='assign'){
        payXp(p,'assay:spectrum',100);master(p,['functional-groups','isomerism','esters']);
      }
      if(action.op==='deliver'){
        s.coins+=ASSAY_RECORD.price;p.reputation+=2;payXp(p,'commission:cargo-assay',150);
      }
      return ok(result.message);
    }
    case 'inspect': {
      if(!at('lab'))return go('lab');
      const inspection=inspectLab(s.lab,action.station);
      if(inspection.findings.length)return no(inspection.findings.join(' '));
      if(s.inspection===s.layoutRevision)return no('This workshop layout has already passed inspection.');
      s.inspection=s.layoutRevision;
      if(payXp(p,'inspection',50))p.reputation+=1;
      return ok('Workshop inspection passed. Mara can now accept its labelled batches.');
    }
    case 'run': {
      if(!at('lab'))return go('lab');
      if(!manager)return keeper();
      const plan=action.plan;
      if(!record(plan)||!has(PROCESSES,plan.process))return no('Choose a process from the workshop catalogue.');
      if(s.batches.length>=32)return no('Deliver or discard a stored sample to free a shelf.');
      const station=plan.station||'field-bench';
      if(typeof station!=='string'||!s.lab.objects.some(o=>o.id===station&&o.kind==='bench'))return no('Choose a work table inside the laboratory.');
      const now=Number.isSafeInteger(ctx.now)&&ctx.now>=0?ctx.now:0;
      if(now&&(s.stationBusy[station]?.until||0)>now)return no('The glassware on this bench is still settling.');
      const source=s.batches.find(b=>b.id===plan.batch);
      const context=scienceContext(s,ctx.id,station,plan.batch,now);
      if(plan.batch&&(!source?.characterized||!matches(plan.inputs,context.inventory)))return no('Use all of one characterized fraction as your charge. Each component must be accounted for.');
      const result=simulateExperiment(plan,context);
      if(!result.ok)return no(result.issues.map(issue=>issue.message).join(' '));
      if(source){
        if(source.process==='separation')enterStock(s.waste,source.residue);
        recordSold(s,source);
      }else for(const [id,q] of Object.entries(result.consumed))s.stock[id]-=q;
      const batch={id:'lot-'+s.nextBatch++,actor:ctx.id,process:plan.process,target:result.target,amount:result.amount,purity:result.purity,
        produced:result.produced,residue:result.residue,observation:result.observation,evidence:signals[plan.process],characterized:false};
      s.batches.push(batch);
      if(now)s.stationBusy[station]={until:now+1000,apparatus:[...plan.apparatus]};
      payXp(p,'run:'+plan.process,80);
      const technique=plan.process==='separation'?'solubility':plan.process;
      master(p,[technique,...PROCESSES[plan.process].knowledge.filter(n=>n!=='esters')]);
      if(source){payXp(p,'path:'+source.process+':'+plan.process,250);master(p,['reaction-pathways']);}
      return ok('Sample '+batch.id.slice(4)+' is ready to characterize.');
    }
    case 'characterize': {
      if(!at('lab'))return go('lab');
      const b=s.batches.find(v=>v.id===action.batch);
      if(!b||b.characterized)return no('Choose a sealed, uncharacterized sample.');
      if(!p.knowledge['functional-groups'])return no('Study functional groups before interpreting the reference structure.');
      if(action.evidence!==b.target)return no('Compare the reference bond pattern with the sample trace.');
      b.characterized=true;
      master(p,['structural-formulas','functional-groups',b.target==='ethyl-acetate'?'esters':'carboxylic-acids']);
      payXp(p,'characterize:'+b.target,20);payXp(p,'technique:'+b.process,100);
      p.journal.unshift({process:b.process,target:b.target,amount:b.amount,purity:b.purity});p.journal.length=Math.min(12,p.journal.length);
      return ok(COMPOUNDS[b.target].name+' confirmed. The batch is labelled.');
    }
    case 'deliver': case 'sell-batch': case 'discard': {
      const b=s.batches.find(v=>v.id===action.batch);
      if(!b)return no('This batch is no longer on the shelf.');
      if(action.type==='discard'){
        if(!at('lab'))return go('lab');
        if(!manager)return keeper();
        if(!inspectLab(s.lab,action.station).capabilities.includes('waste'))return no('Provide an accessible waste station.');
        enterStock(s.waste,b.produced);enterStock(s.waste,b.residue);recordSold(s,b);
        return ok('The batch has been logged at the waste station.');
      }
      if(!at('perfumer'))return go('perfumer');
      if(!b.characterized)return no('Characterize this sample at the work table first.');
      if(s.inspection!==s.layoutRevision)return no('Inspect the current workshop layout before sending a batch to Mara.');
      if(action.type==='sell-batch'){
        if(!manager)return keeper();
        s.coins+=batchMarketPrice(b);
      }else{
        if(!has(COMMISSIONS,action.commission))return no('Choose one of Mara’s orders.');
        const c=COMMISSIONS[action.commission];
        if(s.commissions.includes(c.id)||c.requires&&!s.commissions.includes(c.requires))return no('Choose a currently open commission.');
        if(b.process!==c.process||b.target!==c.target||b.amount<c.minimum||b.purity<c.purity)return no('This sample does not meet the quantity, composition and process on the order.');
        s.commissions.push(c.id);s.coins+=c.price+Math.floor((b.purity-c.purity)/10);p.reputation+=c.reputation;payXp(p,'commission:'+c.id,150);
      }
      if(b.process==='separation')enterStock(s.waste,b.residue);
      recordSold(s,b);return ok(action.type==='deliver'?'Mara signed the commission. The payment is in the workshop purse.':'Mara bought the labelled batch.');
    }
    default:return no('Choose an action in the workshop ledger.');
  }
}
