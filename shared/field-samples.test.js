import test from 'node:test';
import assert from 'node:assert/strict';
import {initialAlchemy,restoreAlchemy,applyAlchemyAction,ALCHEMY_SITES} from './alchemy.js';
import {specimens,sampleId,productId,regrowthMs} from './field-samples.js';

const act=(state,site,action,id='traveller',now=1000)=>applyAlchemyAction(state,
  {revision:state.revision,...action},{...ALCHEMY_SITES[site],hostId:'keeper',id,now});

test('all six sites supply material for a shared workshop and a sale',()=>{
  let state=initialAlchemy();
  assert.equal(Object.keys(specimens).length,6);
  for(const [source,entry] of Object.entries(specimens)){
    const raw=sampleId(source),product=productId(source);
    const gather={type:'gather',source,quantity:90};
    const process={type:'prepare',source,choice:entry.answer};
    assert.equal(act(state,'lab',gather).ok,false);
    assert.equal(act(state,'lab',process).ok,false);
    const picked=act(state,source,gather);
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
    const wrong=act(state,'lab',{...process,choice:(entry.answer+1)%3},'partner');
    assert.equal(wrong.ok,false);
    assert.equal(wrong.state,state);
    const made=act(state,'lab',process,'partner');
    assert.ok(made.ok,made.reason);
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

test('collection cooldown survives saves and is per traveller, with no repeated XP',()=>{
  const gather={type:'gather',source:'iron'};
  let state=act(initialAlchemy(),'iron',gather).state;
  assert.equal(act(state,'iron',{...gather,revision:0},'friend').ok,false);
  state=restoreAlchemy(act(state,'iron',gather,'friend').state);
  assert.equal(state.stock['sample-iron'],2);
  assert.equal(act(state,'iron',gather,'traveller',999+regrowthMs).ok,false);
  const next=act(state,'iron',gather,'traveller',1000+regrowthMs);
  assert.equal(next.state.stock['sample-iron'],3);
  assert.equal(next.state.players.traveller.xp,5);
  assert.equal(act(state,'iron',{...gather,source:'constructor'}).ok,false);
  state.players.traveller.harvests.iron=-1;
  assert.equal(restoreAlchemy(state),null);
});
