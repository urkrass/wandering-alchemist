import test from 'node:test';
import assert from 'node:assert/strict';
import {ACQUISITION,ALCHEMY_SITES,COMMISSIONS,ITEMS,MANUSCRIPTS,MERCHANTS,applyAlchemyAction,
  initialAlchemy,playerRecord,rankFor,remapAlchemyActor,restoreAlchemy,scienceContext} from './alchemy.js';
import {COMPOUNDS,NODES,PROCESSES} from './alchemy-content.js';
import {canWalk} from './terrain.js';

function game(){
  let state=initialAlchemy(),time=10000;
  function action(site,body,overrides={}){
    const ctx={id:'mara',hostId:'mara',...ALCHEMY_SITES[site],now:time+=1200,...overrides};
    // Site landmarks also carry an id; authority always supplies the actual actor.
    ctx.id=overrides.id||'mara';
    const result=applyAlchemyAction(state,{revision:state.revision,...body},ctx);
    if(result.ok)state=result.state;
    return result;
  }
  function doIt(...args){
    const r=action(...args);assert.equal(r.ok,true,r.reason);assert.deepEqual(restoreAlchemy(r.state),r.state);return r;
  }
  function shop(merchant,item,quantity=1){
    return doIt(MERCHANTS[merchant].site,{type:'buy',merchant,item,quantity});
  }
  function read(doc){
    for(const id of MANUSCRIPTS[doc].nodes)if(!playerRecord(state,'mara').knowledge[id])doIt('library',{type:'study',node:id});
  }
  function rig(proc='esterification',inputs,extra={}){
    const def=PROCESSES[proc];
    return {type:'run',plan:{process:proc,mode:def.mode,station:'field-bench',apparatus:[...def.apparatus],
      inputs:inputs||Object.fromEntries(Object.keys(def.inputs).map(id=>[id,6])),...extra}};
  }
  return {get s(){return state;},action,doIt,shop,read,rig};
}
function outfit(g){
  g.doIt('garden',{type:'discover',source:'garden'});g.read('fragrance');
  for(const id of ['stand','flask','condenser'])g.shop('glassblower',id);
  for(const id of ['ethanol','acetic-acid'])g.shop('supplier',id,6);
}
function build(g){
  for(const kind of ['foundation','vent'])g.doIt('lab',{type:'layout',edit:{op:'place',kind,x:5,y:1}});
}
const identify=(g,batch=g.s.batches.at(-1))=>g.doIt('lab',{type:'characterize',batch:batch.id,evidence:batch.target});

test('the curriculum, catalog, maps and commission references are reachable and consistent',()=>{
  const leaves=new Set();
  for(const item of Object.values(MANUSCRIPTS))for(const node of item.nodes){assert.ok(NODES[node],node);leaves.add(node);}
  assert.deepEqual(leaves,new Set(Object.keys(NODES)));
  for(const site of Object.values(ALCHEMY_SITES))assert.ok(canWalk(site.x,site.z),site.id);
  for(const [site,reward] of Object.entries(ACQUISITION)){
    assert.ok(ALCHEMY_SITES[site]);assert.ok(MANUSCRIPTS[reward.document]);
    for(const id of Object.keys(reward.stock))assert.ok(ITEMS[id]);
  }
  for(const m of Object.values(MERCHANTS)){
    assert.ok(ALCHEMY_SITES[m.site]);
    for(const [id,price] of Object.entries({...m.sells,...m.buys})){assert.ok(ITEMS[id]);assert.ok(Number.isInteger(price)&&price>0);}
    for(const [id,buy] of Object.entries(m.buys))for(const supplier of Object.values(MERCHANTS))
      if(supplier.sells[id])assert.ok(buy<supplier.sells[id],id+' can be resold at a profit');
  }
  for(const c of Object.values(COMMISSIONS)){
    assert.equal(c.target,PROCESSES[c.process].target);assert.ok(MERCHANTS[c.merchant]);
  }
});
test('a fresh workshop completes an inspected ester commission with precise debits and one receipt',()=>{
  const g=game();outfit(g);assert.equal(g.s.coins,53);
  const stock=structuredClone(g.s.stock);
  assert.match(g.action('lab',g.rig()).reason,/ventilation/i);
  assert.deepEqual(g.s.stock,stock);
  build(g);assert.equal(g.s.coins,41);
  g.doIt('lab',g.rig());
  const b=g.s.batches[0];assert.equal(b.amount,4);assert.equal(b.purity,33);
  assert.deepEqual(b.produced,{'ethyl-acetate':4,water:4});
  assert.deepEqual(b.residue,{ethanol:2,'acetic-acid':2});assert.equal(g.s.stock.ethanol,0);
  assert.match(g.action('perfumer',{type:'deliver',commission:'ferry-essence',batch:b.id}).reason,/Characterize/);
  assert.equal(g.action('lab',{type:'characterize',batch:b.id,evidence:'ethanol'}).ok,false);
  identify(g,b);
  assert.match(g.action('perfumer',{type:'deliver',commission:'ferry-essence',batch:b.id}).reason,/Inspect/);
  g.doIt('lab',{type:'inspect'});g.doIt('perfumer',{type:'deliver',commission:'ferry-essence',batch:b.id});
  assert.deepEqual(g.s.commissions,['ferry-essence']);assert.equal(g.s.coins,97);
  assert.equal(g.s.batches.length,0);assert.equal(g.s.players.mara.xp,440);
  assert.equal(rankFor(g.s.players.mara.xp),'Journeyman');
  assert.equal(g.s.players.mara.knowledge.esterification,'mastered');
  assert.equal(g.action('perfumer',{type:'deliver',commission:'ferry-essence',batch:b.id}).ok,false);
  g.doIt('lab',{type:'layout',edit:{op:'roof',kind:'clay'}});assert.equal(g.s.inspection,null);
});
test('a full characterized charge can be separated once; all three guild orders are reachable',()=>{
  const g=game();outfit(g);build(g);g.doIt('lab',{type:'inspect'});
  g.doIt('lab',g.rig());identify(g);g.doIt('perfumer',{type:'deliver',batch:'lot-1',commission:'ferry-essence'});
  g.shop('bookseller','cargo-notebook');g.read('cargo-notebook');
  for(const id of ['ethanol','acetic-acid'])g.shop('supplier',id,6);
  for(const id of ['separating-funnel','receiver'])g.shop('glassblower',id);
  g.doIt('lab',g.rig());identify(g);
  const feed=scienceContext(g.s,'mara','field-bench','lot-2').inventory;
  const charge=g.rig('separation',feed,{batch:'lot-2'});
  const cherryPicked={...charge,plan:{...charge.plan,inputs:{'ethyl-acetate':4,water:4}}};
  assert.equal(g.action('lab',cherryPicked).ok,false);
  g.doIt('lab',charge);assert.equal(g.action('lab',charge).ok,false);identify(g);
  assert.ok(g.s.batches[0].purity>=60);assert.equal(g.s.batches[0].residue.ethanol,2);
  g.doIt('perfumer',{type:'deliver',batch:'lot-3',commission:'clear-fraction'});
  assert.deepEqual(g.s.waste,{ethanol:2,'acetic-acid':2,water:3});
  g.shop('supplier','ethyl-acetate',6);g.shop('supplier','water',6);
  g.doIt('lab',g.rig('hydrolysis'));identify(g);
  g.doIt('perfumer',{type:'deliver',batch:'lot-4',commission:'recovery-note'});
  assert.equal(g.s.commissions.length,3);assert.equal(g.s.players.mara.journal.length,4);
});
test('guarded and flood supplies need real chapter evidence, have noncombat alternatives, and cannot be farmed',()=>{
  const g=game();
  assert.equal(g.action('cache',{type:'discover',source:'cache',victory:true}).ok,false);
  assert.equal(g.action('cache',{type:'discover',source:'garden'}).ok,false);
  assert.equal(g.action('ferry',{type:'discover',source:'ferry'}).ok,false);
  const pack={weapons:['staff','maul']};
  g.doIt('cache',{type:'discover',source:'cache'},{pack});
  assert.deepEqual(g.s.documents,['fragrance']);assert.equal(g.s.stock.flask,1);
  assert.equal(g.action('cache',{type:'discover',source:'cache'},{pack}).ok,false);
  g.doIt('garden',{type:'discover',source:'garden'});
  g.doIt('ferry',{type:'discover',source:'ferry'},{chapter:{tide:'open'}});
  assert.equal(g.s.stock.fragrance,1);
  const xp=g.s.players.mara.xp;
  g.doIt('library',{type:'sell',merchant:'bookseller',item:'fragrance',quantity:1});
  g.shop('bookseller','fragrance');assert.deepEqual(g.s.documents,['fragrance','cargo-notebook']);
  assert.equal(g.s.players.mara.xp,xp);
});
test('role, price, location, stale revisions and personal knowledge are independently enforced',()=>{
  const g=game(),guest={id:'finch'};
  assert.equal(g.action('market',{type:'buy',merchant:'supplier',item:'ethanol',quantity:1},guest).ok,false);
  assert.equal(g.action('market',{type:'grant',player:'finch'},guest).ok,false);
  g.doIt('market',{type:'grant',player:'finch'},{players:{finch:{connected:true}}});
  const revision=g.s.revision,buy={type:'buy',merchant:'supplier',item:'ethanol',quantity:6,price:-100,revision};
  g.doIt('market',buy,guest);assert.equal(g.s.coins,84);
  assert.equal(g.action('market',buy).ok,false);
  for(const quantity of [0,0.1,-6,NaN,Infinity,101])assert.equal(g.action('market',{...buy,quantity,revision:g.s.revision}).ok,false);
  assert.equal(g.action('glass',{...buy,revision:g.s.revision}).ok,false);
  assert.equal(g.action('library',{type:'study',node:'esterification'},guest).ok,false);
  g.doIt('garden',{type:'discover',source:'garden'},guest);
  g.doIt('market',{type:'study',node:'carbon-bonding'});
  assert.ok(!playerRecord(g.s,'finch').knowledge['carbon-bonding']);
  assert.equal(g.action('market',{type:'study',node:'structural-formulas'},guest).ok,false);
  g.doIt('market',{type:'study',node:'carbon-bonding'},guest);
  const remapped=remapAlchemyActor(g.s,'finch','sparrow');
  assert.equal(remapped.players.finch,undefined);assert.equal(remapped.players.sparrow.xp,40);assert.deepEqual(remapped.grants,['sparrow']);
  assert.equal(g.action('market',{type:'buy',merchant:'constructor',item:'ethanol'}).ok,false);
});
test('specimen groups need actual samples and acknowledge multiple groups, one reward per observation',()=>{
  const g=game();outfit(g);
  const annotation={type:'identify',sample:'vanilla',group:'aldehydes'},chapter={items:['vanilla']};
  assert.equal(g.action('lab',annotation).ok,false);
  assert.equal(g.action('lab',{...annotation,group:'alcohols'},{chapter}).ok,false);
  const xp=g.s.players.mara.xp;
  for(const group of ['aldehydes','phenols','ethers'])g.doIt('lab',{...annotation,group},{chapter});
  assert.equal(g.s.players.mara.xp,xp+90);assert.equal(g.action('lab',annotation,{chapter}).ok,false);
});
test('haul provides reliable seed money and cannot complete twice without another journey',()=>{
  const g=game();assert.equal(g.action('perfumer',{type:'haul',stage:'deliver'}).ok,false);
  g.doIt('market',{type:'haul',stage:'collect'});assert.equal(g.action('market',{type:'haul',stage:'deliver'}).ok,false);
  g.doIt('perfumer',{type:'haul',stage:'deliver'});assert.equal(g.s.coins,100);
  assert.equal(g.action('perfumer',{type:'haul',stage:'deliver'}).ok,false);
});
test('separate benches cannot mount the same portable glassware simultaneously',()=>{
  const g=game();outfit(g);build(g);g.doIt('lab',{type:'layout',edit:{op:'place',kind:'bench',x:4,y:2}});
  for(const id of ['ethanol','acetic-acid'])g.shop('supplier',id,6);
  const other=g.s.lab.objects.find(o=>o.id!=='field-bench'&&o.kind==='bench');
  const second=g.rig('esterification',undefined,{station:other.id});
  g.doIt('lab',g.rig(),{now:90000});
  assert.match(g.action('lab',g.rig(),{now:90001}).reason,/settling/);
  assert.match(g.action('lab',second,{now:90001}).reason,/support stand/);
  assert.equal(g.action('glass',{type:'sell',merchant:'glassblower',item:'stand'},{now:90001}).ok,false);
  g.doIt('lab',second,{now:91001});
});
test('save validator rejects damage and unknown formats; discarded material stays in waste',()=>{
  const g=game();outfit(g);build(g);g.doIt('lab',g.rig());
  const copy=structuredClone(g.s);copy.stock.ethanol=-1;assert.equal(restoreAlchemy(copy),null);
  assert.equal(restoreAlchemy({...g.s,version:0}),null);
  assert.equal(restoreAlchemy({...g.s,grants:['__proto__']}),null);
  const altered=structuredClone(g.s);altered.batches[0].id='lot-55';assert.equal(restoreAlchemy(altered),null);
  const forged=structuredClone(g.s);forged.batches[0].purity=99;assert.equal(restoreAlchemy(forged),null);
  forged.batches[0].purity=33;forged.batches[0].residue={'butanoic-acid':4};assert.equal(restoreAlchemy(forged),null);
  g.doIt('lab',{type:'discard',batch:'lot-1'});
  assert.deepEqual(g.s.waste,{'ethyl-acetate':4,water:4,ethanol:2,'acetic-acid':2});
  assert.equal(g.s.stock['ethyl-acetate'],undefined);assert.equal(g.s.batches.length,0);
});
test('individual satchels contribute without granting withdrawal, and transfers conserve stock without XP',()=>{
  const g=game(),guest={id:'finch',pack:{reward:true}};
  g.doIt('cache',{type:'discover',source:'cache',destination:'satchel'},guest);
  assert.equal(g.s.stock.stand,undefined);assert.equal(g.s.players.finch.satchel.stand,1);
  const xp=g.s.players.finch.xp;
  g.doIt('lab',{type:'transfer',direction:'deposit',item:'stand',quantity:1},guest);
  assert.equal(g.s.stock.stand,1);assert.equal(g.s.players.finch.satchel.stand,0);
  assert.equal(g.action('lab',{type:'transfer',direction:'deposit',item:'stand',quantity:1},guest).ok,false);
  assert.equal(g.action('lab',{type:'transfer',direction:'withdraw',item:'stand',quantity:1},guest).ok,false);
  assert.equal(g.s.players.finch.xp,xp);
  g.doIt('lab',{type:'transfer',direction:'withdraw',item:'stand',quantity:1});
  assert.equal(g.s.players.mara.satchel.stand,1);assert.equal(g.s.stock.stand,0);
});
test('mastery requires applying a studied leaf, is personal, and earns its reward only once',()=>{
  const g=game(),node='carbon-bonding',exercise={type:'practice',node,selections:['branch-1']};
  assert.equal(g.action('library',exercise).ok,false);g.doIt('garden',{type:'discover',source:'garden'});
  assert.equal(g.action('garden',exercise).ok,false);g.doIt('garden',{type:'study',node});
  const xp=g.s.players.mara.xp;
  assert.equal(g.action('garden',{...exercise,selections:['branch-0']}).ok,false);
  g.doIt('garden',exercise);assert.equal(g.s.players.mara.knowledge[node],'mastered');
  assert.equal(g.s.players.mara.xp,xp+30);assert.equal(g.action('garden',exercise).ok,false);
  assert.equal(g.action('garden',exercise,{id:'finch'}).ok,false);
});
test('repeat production pays a modest operating margin and never allows duplicate batch sales',()=>{
  const g=game();outfit(g);build(g);g.doIt('lab',{type:'inspect'});
  g.doIt('lab',g.rig());identify(g);g.doIt('perfumer',{type:'deliver',commission:'ferry-essence',batch:'lot-1'});
  const before=g.s.coins,xp=g.s.players.mara.xp;
  g.shop('supplier','ethanol',6);g.shop('supplier','acetic-acid',6);
  g.doIt('lab',g.rig());identify(g);g.doIt('perfumer',{type:'sell-batch',batch:'lot-2'});
  assert.equal(g.s.coins,before+4);assert.equal(g.s.players.mara.xp,xp);
  assert.equal(g.action('perfumer',{type:'sell-batch',batch:'lot-2'}).ok,false);
});
test('sealed ferry assay requires accessible equipment, weighed evidence, an individual interpretation and one signed delivery',()=>{
  const g=game(),act=(where,op,args={},ctx={})=>g.action(where,{type:'assay',op,...args},ctx);
  const advance=(where,op,args={},ctx={})=>g.doIt(where,{type:'assay',op,...args},ctx);
  const chapter={tide:'open'},guess={mass:88.1,identity:'ethyl-acetate',feature:'acid-envelope-absent'};
  assert.equal(act('ferry','receive').ok,false);
  advance('ferry','receive',{}, {chapter});assert.equal(act('ferry','receive',{}, {chapter}).ok,false);
  assert.equal(act('lab','quarantine',{cabinet:'made-up'}).ok,false);
  g.doIt('lab',{type:'layout',edit:{op:'place',kind:'cabinet',x:4,y:1}});
  const cabinet=g.s.lab.objects.find(o=>o.kind==='cabinet').id;
  advance('lab','quarantine',{cabinet});assert.equal(g.s.stock['ethyl-acetate'],undefined);
  assert.equal(g.action('lab',{type:'layout',edit:{op:'remove',id:cabinet}}).ok,false);
  assert.equal(act('lab','weigh',{balance:cabinet}).ok,false);
  assert.equal(act('lab','tare',{balance:cabinet}).ok,false);
  g.doIt('lab',{type:'layout',edit:{op:'place',kind:'balance',x:4,y:2}});
  const balance=g.s.lab.objects.find(o=>o.kind==='balance').id;
  advance('lab','tare',{balance});assert.equal(act('lab','assign',guess).ok,false);
  assert.equal(g.action('lab',{type:'layout',edit:{op:'remove',id:balance}}).ok,false);
  advance('lab','weigh',{balance});assert.equal(act('lab','assign',guess).ok,false);
  g.doIt('garden',{type:'discover',source:'garden'});g.read('fragrance');
  for(const mistake of [{mass:1950.1},{identity:'butanoic-acid'},{feature:'carbonyl'}])assert.equal(act('lab','assign',{...guess,...mistake}).ok,false);
  advance('lab','assign',guess);assert.equal(g.s.assay.analyst,'mara');
  assert.equal(remapAlchemyActor(g.s,'mara','lina').assay.analyst,'lina');
  assert.equal(act('market','deliver').ok,false);advance('lab','release');
  assert.equal(g.s.assay.cabinet,null);assert.equal(act('lab','deliver').ok,false);
  const before=g.s.coins;advance('market','deliver');
  assert.equal(g.s.coins,before+45);assert.equal(g.s.assay.stage,'delivered');assert.equal(act('market','deliver').ok,false);
  assert.equal(g.s.stock['ethyl-acetate'],undefined);assert.equal(g.s.stock['butanoic-acid'],undefined);
});
