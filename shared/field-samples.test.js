import test from 'node:test';
import assert from 'node:assert/strict';
import {initialAlchemy,restoreAlchemy,applyAlchemyAction,ALCHEMY_SITES} from './alchemy.js';
import {specimens,sampleId,productId,regrowthMs,ruinChance} from './field-samples.js';

import {fieldTools,toolFor} from './gathering.js';

const strokes=new Map();
const act=(state,site,action,id='traveller',now=1000)=>applyAlchemyAction(state,
  {revision:state.revision,...action},{...ALCHEMY_SITES[site],strokes,hostId:'keeper',id,now});

const equip=(state,tool,id)=>act(state,'lab',{type:'equip-tool',tool},id).state;
function collect(state,source,id='traveller',now=1000){
  const {keys,period,strokes:n}=fieldTools[toolFor[source]];
  for(let step=0;step<n;step++){
    const result=act(state,source,{type:'gather',source,key:keys[step%2],step},id,now+step*period);
    if(!result.ok||step===n-1)return result;
    assert.ok(result.working);
    assert.equal(result.state,state);
  }
}

test('all six sites supply material for a shared workshop and a sale',()=>{
  let state=initialAlchemy();
  assert.equal(Object.keys(specimens).length,6);
  for(const [source,entry] of Object.entries(specimens)){
    const raw=sampleId(source),product=productId(source);
    const gather={type:'gather',source,quantity:90};
    const process={type:'prepare',source,choice:entry.answer};
    assert.equal(act(state,'lab',gather).ok,false);
    assert.equal(act(state,'lab',process).ok,false);
    state=equip(state,toolFor[source]);
    const picked=collect(state,source);
    assert.ok(picked.ok,picked.reason);
    state=restoreAlchemy(picked.state);
    assert.equal(state.stock[raw],1);
    assert.equal(act(state,source,process).ok,false);
    if(entry.reagent){
      assert.equal(act(state,'lab',process).ok,false);
      const bought=act(state,'market',{type:'buy',item:entry.reagent,merchant:'supplier',quantity:entry.quantity},'keeper');
      assert.ok(bought.ok,bought.reason);
      state=bought.state;
    }
    const made=act(state,'lab',process,'partner');
    assert.ok(made.ok,made.reason);
    assert.equal(made.outcome,'success');
    state=restoreAlchemy(made.state);
    assert.equal(state.stock[raw],0);
    if(entry.reagent)assert.equal(state.stock[entry.reagent],0);
    assert.equal(state.stock[product],1);
    const sold=act(state,'market',{type:'sell',merchant:'supplier',item:product},'keeper');
    assert.ok(sold.ok,sold.reason);
    assert.equal(sold.state.coins,state.coins+entry.price);
    state=sold.state;
  }
  assert.equal(state.players.traveller.xp,30);
  assert.equal(state.players.partner.xp,120);
});

test('only mistakes risk one portion and its listed reagents, with a fresh revision even on recovery',()=>{
  assert.equal(ruinChance,.5);
  for(const [source,entry] of Object.entries(specimens)){
    const state=equip(initialAlchemy(),toolFor[source]);
    const raw=sampleId(source),product=productId(source);
    state.stock={[raw]:3,[product]:2,water:6,'acetic-acid':4};
    const original=structuredClone(state);
    for(const [choice] of entry.choices.entries()){
      const action={type:'prepare',source,choice,revision:state.revision,outcome:'success',random:1};
      const ctx={...ALCHEMY_SITES.lab,id:'traveller',hostId:'keeper'};
      if(choice===entry.answer){
        const success=applyAlchemyAction(state,action,{...ctx,random:()=>assert.fail('correct methods never roll')});
        assert.equal(success.outcome,'success');
        assert.equal(success.state.stock[product],3);
        continue;
      }
      assert.ok(entry.mistakes[choice].length>0);
      for(const [roll,outcome] of [[ruinChance-.001,'ruined'],[ruinChance,'saved']]){
        let draws=0;
        const random=()=>{draws++;return roll;};
        const result=applyAlchemyAction(state,action,{...ctx,random});
        assert.equal(result.ok,true);
        assert.equal(result.outcome,outcome);
        const expected=structuredClone(original);
        expected.revision++;
        if(outcome==='ruined'){
          expected.stock[raw]--;
          if(entry.reagent)expected.stock[entry.reagent]-=entry.quantity;
        }
        assert.deepEqual(result.state,expected);
        assert.deepEqual(restoreAlchemy(result.state),expected);
        assert.equal(applyAlchemyAction(result.state,action,{...ctx,random}).ok,false);
        assert.equal(draws,1);
        assert.deepEqual(state,original);
      }
    }
  }
});

test('invalid, missing, stale and remote attempts cannot waste stock or trigger a roll',()=>{
  const state=initialAlchemy(),action={type:'prepare',source:'chalk',choice:0};
  const ctx={...ALCHEMY_SITES.lab,id:'traveller',hostId:'keeper',random:()=>assert.fail('invalid attempt rolled')};
  function reject(fields={},position={}){
    const result=applyAlchemyAction(state,{...action,...fields},{...ctx,...position});
    assert.equal(result.ok,false);
    assert.equal(result.state,state);
    assert.equal(result.outcome,undefined);
  }
  reject();
  state.stock={'sample-chalk':1,'acetic-acid':1};
  reject();
  state.stock['acetic-acid']=2;
  for(const choice of [undefined,null,false,-1,3,.5,'0',NaN,[],{}])reject({choice});
  reject({source:'constructor'});
  reject({revision:1});
  reject({},{x:0,z:0});
  assert.deepEqual(state.stock,{'sample-chalk':1,'acetic-acid':2});
});

test('collection cooldown survives saves and is per traveller, with no repeated XP',()=>{
  let state=equip(equip(initialAlchemy(),'pick'),'pick','friend');
  state=collect(state,'iron').state;
  assert.equal(act(state,'iron',{type:'gather',source:'iron',revision:0},'friend').ok,false);
  state=restoreAlchemy(collect(state,'iron','friend').state);
  assert.equal(state.stock['sample-iron'],2);
  assert.equal(state.players.traveller.tool,'pick');
  const ready=state.players.traveller.harvests.iron+regrowthMs;
  assert.equal(collect(state,'iron','traveller',ready-1).ok,false);
  const next=collect(state,'iron','traveller',ready);
  assert.equal(next.state.stock['sample-iron'],3);
  assert.equal(next.state.players.traveller.xp,5);
  assert.equal(act(state,'iron',{type:'gather',source:'constructor'}).ok,false);
  state.players.traveller.harvests.iron=-1;
  assert.equal(restoreAlchemy(state),null);
});

test('tools are free, interchangeable, and required on every stroke',()=>{
  strokes.clear();
  let state=initialAlchemy();
  const press=(key,step,time,source='mint')=>act(state,source,{type:'gather',source,key,step},'traveller',time);
  assert.equal(press('X',0,100).ok,false);
  assert.equal(act(state,'mint',{type:'equip-tool',tool:'constructor'}).ok,false);
  state=equip(state,'pick');
  assert.equal(press('X',0,100).ok,false);
  state=equip(state,'snips');
  assert.equal(state.coins,90);
  assert.equal(press('X',0,100).working,true);
  assert.equal(press('C',1,110).ok,false);
  assert.equal(press('X',1,580).ok,false);
  assert.equal(press('C',5,580).ok,false);
  assert.equal(press('C',1,580,'oak').ok,false);
  assert.equal(press('C',1,580).working,true);
  assert.equal(press('X',2,3000).ok,false);
  state=equip(state,null);
  state=equip(state,'snips');
  assert.equal(press('X',2,1060).ok,false);
  assert.deepEqual(state.stock,{});
  assert.equal(restoreAlchemy(state).players.traveller.tool,'snips');
  state.players.traveller.tool='other';
  assert.equal(restoreAlchemy(state),null);
});
