import test from 'node:test';
import assert from 'node:assert/strict';
import {initialAlchemy,applyAlchemyAction} from '../shared/alchemy.js';
import {ALCHEMY_SITES} from '../shared/alchemy-sites.js';
import {initialChapter} from '../shared/chapter.js';
import {clearJourney,exportLabBook,importLabBook,savedJourney,saveJourney,soloAlchemyCopy} from '../game/persistence.js';

test('legacy First Ferry saves retain chapter progress and move clear of newly erected stalls',()=>{
  const store=new Map(),key='first-ferry:solo:v1';
  globalThis.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)??null,removeItem:k=>store.delete(k)};
  try{
    const chapter=initialChapter();chapter.started=true;
    const market=ALCHEMY_SITES.market;
    const legacy={chapter,player:{x:market.x,z:market.propZ,facing:1.25}};
    localStorage.setItem(key,JSON.stringify(legacy));
    const loaded=savedJourney();
    assert.equal(loaded.chapter.started,true);
    assert.deepEqual([loaded.player.x,loaded.player.z,loaded.player.facing],[market.x,market.z,1.25]);
    assert.deepEqual(loaded.alchemy,initialAlchemy());
    assert.equal(saveJourney(loaded.chapter,loaded.player,loaded.pack,loaded.alchemy),true);
    assert.equal(JSON.parse(localStorage.getItem(key)).version,2);
    assert.deepEqual(savedJourney(),loaded);
    legacy.player.x=Infinity;localStorage.setItem(key,JSON.stringify(legacy));
    assert.equal(savedJourney(),null);
    clearJourney();
    assert.equal(savedJourney(),null);
  }finally{delete globalThis.localStorage;}
});

test('personal JSON journals preserve individual knowledge and shared furnishings and reject unrecognized editions',async()=>{
  const {x,z}=ALCHEMY_SITES.garden;
  const ctx={id:'guest',hostId:'keeper',x,z};
  const state=applyAlchemyAction(initialAlchemy(),{type:'discover',source:'garden'},ctx).state;
  const study=applyAlchemyAction(state,{type:'study',node:'carbon-bonding'},ctx);
  assert.equal(study.ok,true);
  const keeper=applyAlchemyAction(study.state,{type:'study',node:'carbon-bonding'},{...ctx,id:'keeper'});
  assert.equal(keeper.ok,true);
  const solo=soloAlchemyCopy(keeper.state,'guest');
  assert.deepEqual(Object.keys(solo.players),['solo']);
  assert.deepEqual(solo.players.solo,study.state.players.guest);
  assert.deepEqual(keeper.state.players.guest,study.state.players.guest);
  const serialized=await exportLabBook(solo);
  assert.deepEqual(await importLabBook(serialized),solo);
  await assert.rejects(importLabBook(serialized,{status:'connected'}),/shared workshop/);
  await assert.rejects(importLabBook('{'),/readable/);
  const manipulated=JSON.parse(serialized);manipulated.lab.stock.ethanol=-1;
  await assert.rejects(importLabBook(JSON.stringify(manipulated)),/invalid/);
  await assert.rejects(importLabBook(JSON.stringify({...manipulated,version:2})),/solo workshop/);
});
