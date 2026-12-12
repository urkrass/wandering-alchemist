import test from 'node:test';
import assert from 'node:assert/strict';
import {initialAlchemy,applyAlchemyAction} from '../shared/alchemy.js';
import {ALCHEMY_SITES} from '../shared/alchemy-sites.js';
import {initialChapter,spawn} from '../shared/chapter.js';
import {canWalk,gatePosts,laundryPost} from '../shared/terrain.js';
import {pathTo} from '../game/navigation.js';
import {clearJourney,exportLabBook,importLabBook,latestRecovery,savedJourney,saveJourney,soloAlchemyCopy} from '../game/persistence.js';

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
    const grove={version:2,chapter,player:{x:16.7,z:16.65},alchemy:initialAlchemy()};
    grove.alchemy.coins=42;
    localStorage.setItem(key,JSON.stringify(grove));
    assert.equal(savedJourney().alchemy.coins,42);
    assert.equal(savedJourney().chapter.started,true);
    legacy.player.x=Infinity;localStorage.setItem(key,JSON.stringify(legacy));
    assert.equal(savedJourney(),null);
    clearJourney();
    assert.equal(savedJourney(),null);
  }finally{delete globalThis.localStorage;}
});

test('old street positions move to accessible ground without losing the chapter, pack or stock',()=>{
  const store=new Map(),key='first-ferry:solo:v1';
  globalThis.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)??null};
  try{
    const chapter={...initialChapter(),started:true,items:['orange']};
    const pack={weapons:['staff','blade','maul'],weapon:'maul',salves:2,reward:true};
    const alchemy=initialAlchemy();
    alchemy.coins=37;
    alchemy.stock['sample-iron']=2;
    const put=(x,z)=>store.set(key,JSON.stringify({version:2,chapter,player:{x,z,facing:1.25},pack,alchemy}));
    // Northmill, west cottage, lookout, cypress, gate, wall, laundry post and bridge rail.
    for(const [x,z] of [[-16,-18],[-18,-2],[15,-16],[5.5,-14.55],gatePosts[0],
      [2.8,10.4],[laundryPost.x,laundryPost.z],[-14.16,-9.55]]){
      assert.equal(canWalk(x,z),false);
      put(x,z);
      const restored=savedJourney(),p=restored.player;
      assert.ok(canWalk(p.x,p.z));
      assert.ok(pathTo(p.x,p.z,spawn.x,spawn.z).length);
      assert.equal(p.facing,1.25);
      assert.deepEqual(restored.chapter,chapter);
      assert.deepEqual(restored.pack,pack);
      assert.deepEqual(restored.alchemy,alchemy);
      assert.equal(latestRecovery(),null);
      assert.ok(saveJourney(restored.chapter,p,restored.pack,restored.alchemy));
      assert.deepEqual(savedJourney(),restored);
    }
    put(0,8.7);
    assert.deepEqual(savedJourney().player,{x:0,z:8.7,facing:1.25});
    // The old and current layouts both exclude these positions.
    for(const [x,z] of [[-18.2,-2],[1.1,-1.57],[-16,-16.45],[99,99]]){
      put(x,z);
      assert.equal(savedJourney(),null);
      assert.equal(latestRecovery(),store.get(key));
    }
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

test('loading and resaving retains the exact damaged or newer source alongside a usable journey',()=>{
  const key='first-ferry:solo:v1',recovery='first-ferry:solo:recovery:v1',store=new Map();
  globalThis.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)??null,removeItem:k=>store.delete(k)};
  try{
    const chapter=initialChapter(),player={...ALCHEMY_SITES.garden,facing:0};
    assert.equal(latestRecovery(),null);
    const nested=JSON.stringify({version:2,chapter,player,alchemy:{version:99,notes:'retain this'}},null,2)+'\n';
    store.set(key,nested);
    const loaded=savedJourney();
    assert.deepEqual(loaded.chapter,chapter);
    assert.deepEqual(loaded.alchemy,initialAlchemy());
    assert.equal(store.get(key),nested);
    assert.equal(store.get(recovery),nested);
    assert.equal(saveJourney(loaded.chapter,loaded.player,loaded.pack,loaded.alchemy),true);
    assert.equal(latestRecovery(),nested);
    for(const raw of [' {"version":99,"unknown":"village"} \n', 'broken \n {', '']) {
      store.set(key,raw);
      assert.equal(savedJourney(),null);
      assert.equal(latestRecovery(),raw);
      assert.equal(saveJourney(chapter,player,null,initialAlchemy()),true);
      assert.equal(store.get(recovery),raw);
      assert.equal(latestRecovery(),raw);
    }
    // A changed primary from another tab must be protected even before a read.
    store.set(key,'{"unexpected":"external writer"} ');
    assert.equal(saveJourney(chapter,player,null,initialAlchemy()),true);
    assert.equal(latestRecovery(),'{"unexpected":"external writer"} ');
  }finally{delete globalThis.localStorage;}
});

test('when storage is full even an autosave before restore cannot overwrite the original',()=>{
  const key='first-ferry:solo:v1',recovery='first-ferry:solo:recovery:v1';
  const raw=' { "version": 77, "futureWorkshop": ["new apparatus"] } ';
  const store=new Map([[key,raw],[recovery,'older recovery']]);
  let full=true;
  globalThis.localStorage={
    setItem(k,v){if(full && k===recovery)throw Error('QuotaExceededError');store.set(k,v);},
    getItem:k=>store.get(k)??null,removeItem:k=>store.delete(k)
  };
  try{
    const chapter=initialChapter(),player={...ALCHEMY_SITES.garden,facing:0};
    assert.equal(saveJourney(chapter,player,null,initialAlchemy()),false);
    assert.equal(store.get(key),raw);
    assert.equal(store.get(recovery),'older recovery');
    assert.equal(savedJourney(),null);
    assert.equal(latestRecovery(),raw);
    assert.equal(clearJourney(),false);
    assert.equal(store.get(key),raw);
    full=false;
    assert.equal(saveJourney(chapter,player,null,initialAlchemy()),true);
    assert.equal(store.get(recovery),raw);
    assert.equal(latestRecovery(),raw);
    assert.ok(savedJourney());
  }finally{delete globalThis.localStorage;}
});
