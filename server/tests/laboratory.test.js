import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {localServer, until, wait, watch} from './harness.js';
import {fieldTools} from '../../shared/gathering.js';
import {pathTo} from '../../game/navigation.js';
import {ALCHEMY_SITES} from '../../shared/alchemy-sites.js';

async function walk(probe, site) {
  const id=probe.room.sessionId;
  let {x,z}=probe.snapshot.players[id];
  const destination=ALCHEMY_SITES[site];
  const route=pathTo(x,z,destination.x,destination.z);
  assert.ok(route.length,'reachable village station');
  for(const point of route) {
    const fromX=x,fromZ=z,count=Math.max(1,Math.ceil(Math.hypot(point.x-x,point.z-z)/.48));
    for(let i=1;i<=count;i++) {
      await wait(100);
      x=fromX+(point.x-fromX)*i/count;
      z=fromZ+(point.z-fromZ)*i/count;
      probe.room.send('move',{x,z,facing:0,animation:'run'});
    }
  }
  await until(()=>Math.hypot(probe.snapshot.players[id].x-x,probe.snapshot.players[id].z-z)<.01);
  assert.equal(probe.corrections.length,0);
}

let serial=1;
async function act(probe, action, requestId=serial++) {
  const start=probe.events.length;
  probe.room.send('act',{type:'alchemy',requestId,action:{revision:probe.lab.revision,...action}});
  const lookup=()=>probe.events.slice(start).find(e=>e.requestId===requestId&&e.type==='alchemy-result');
  await until(lookup);
  return lookup();
}
function checkpoint(api,probe,operation,book) {
  return api.call('/api/laboratory/checkpoint',{
    operation,code:probe.code,seat:probe.room.sessionId,token:probe.room.reconnectionToken,book
  });
}
async function joinCrew(api) {
  const key=await api.open(),host=await api.enter('wandering-alchemist',null,'rpg',key);
  const guest=await api.enter('wandering-alchemist',host.code);
  await until(()=>host.lab&&guest.lab&&host.snapshot.players[guest.room.sessionId]);
  return {host,guest};
}

test('private laboratory, serial changes, personal learning and restoration across a new service process',async t=>{
  const secret=randomBytes(36).toString('base64url');
  let api=await localServer(secret);
  t.after(()=>api.stop());
  const {host,guest}=await joinCrew(api);
  const hostId=host.room.sessionId,guestId=guest.room.sessionId;
  const buy={type:'buy',merchant:'supplier',item:'ethanol',quantity:2};
  const original=host.lab;
  // Position and authority are always taken from the server seat.
  assert.equal((await act(guest,{...buy,hostId:guestId,x:3.9,z:6.8})).ok,false);
  assert.equal(guest.lab.revision,original.revision);
  await Promise.all([walk(host,'market'),walk(guest,'market')]);
  assert.equal(Object.hasOwn(guest.snapshot,'alchemy'),false,'walking omits the workshop payload');
  assert.equal((await act(guest,buy)).ok,false,'guest cannot spend before permission');
  assert.equal((await act(host,{type:'grant',player:guestId,allow:true})).ok,true);
  await until(()=>guest.lab.revision===host.lab.revision);
  const firstId=serial++,secondId=serial++,revision=host.lab.revision;
  const results=await Promise.all([act(host,{...buy,revision},firstId),act(guest,{...buy,revision},secondId)]);
  assert.equal(results.filter(v=>v.ok).length,1,'one purchase committed against this revision');
  await until(()=>host.lab.revision===revision+1&&guest.lab.revision===revision+1);
  assert.deepEqual(host.lab.stock,guest.lab.stock);
  assert.equal(host.lab.stock.ethanol,(original.stock.ethanol||0)+2);
  const winner=results[0].ok?host:guest,wonId=results[0].ok?firstId:secondId;
  assert.equal((await act(winner,{...buy,revision},wonId)).ok,true,'original receipt retained');
  assert.equal(winner.lab.revision,revision+1);
  await walk(guest,'garden');
  assert.equal((await act(guest,{type:'discover',source:'garden'})).ok,true);
  assert.equal((await act(guest,{type:'study',node:'carbon-bonding'})).ok,true);
  await until(()=>host.lab.revision===guest.lab.revision);
  assert.notDeepEqual(host.lab.players[guestId],host.lab.players[hostId]);
  const token=guest.room.reconnectionToken;
  guest.room.connection.close();
  await until(()=>host.snapshot.players[guestId]?.connected===false);
  const back=watch(await guest.client.reconnect(token),guest.client,guest.code);
  await until(()=>back.lab&&host.snapshot.players[guestId].connected);
  assert.deepEqual(back.lab.players[guestId],host.lab.players[guestId]);
  const saved=await checkpoint(api,host,'export'),pass=await checkpoint(api,back,'export');
  assert.equal(saved.status,200);assert.equal(pass.status,200);
  const old=host.lab;
  await Promise.all([host.room.leave(),back.room.leave()]);
  await api.stop();
  api=await localServer(secret);
  const fresh=await joinCrew(api);
  const changed=structuredClone(saved.body.book);changed.payload+=' ';
  assert.equal((await checkpoint(api,fresh.host,'import',changed)).status,400);
  assert.equal((await checkpoint(api,fresh.guest,'import',saved.body.book)).status,400);
  assert.equal((await checkpoint(api,fresh.host,'import',saved.body.book)).status,200);
  assert.equal((await checkpoint(api,fresh.host,'import',saved.body.book)).status,400);
  assert.equal((await checkpoint(api,fresh.guest,'import',pass.body.book)).status,200);
  await until(()=>fresh.host.lab.players[fresh.guest.room.sessionId]&&fresh.guest.lab.players[fresh.guest.room.sessionId]);
  assert.deepEqual(fresh.host.lab.players[fresh.guest.room.sessionId],old.players[guestId]);
  assert.equal(fresh.host.lab.players[guestId],undefined);
  assert.deepEqual(fresh.host.lab.stock,old.stock);assert.deepEqual(fresh.host.lab.lab,old.lab);
  assert.equal(fresh.host.lab.coins,old.coins);
  assert.equal((await checkpoint(api,fresh.guest,'import',pass.body.book)).status,400);
  const standalone=await api.enter('school-score',null,'scores',await api.open());
  await until(()=>standalone.snapshot);
  assert.equal(standalone.snapshot.alchemyVersion,undefined);assert.equal(standalone.lab,undefined);
  assert.equal((await checkpoint(api,standalone,'export')).status,403);
  await Promise.all([fresh.host.room.leave(),fresh.guest.room.leave(),standalone.room.leave()]);
});

test('two alchemists supply, inspect, produce, characterize and deliver a shared batch',async t=>{
  const api=await localServer();
  t.after(()=>api.stop());
  const {host,guest}=await joinCrew(api);
  const beforeLoad=(await api.admin()).body.health, began=performance.now();
  async function transact(probe,action) {
    const result=await act(probe,action);
    assert.equal(result.ok,true,result.reason);
    await until(()=>host.lab.revision===guest.lab.revision);
    await wait(105);
  }
  await transact(host,{type:'grant',player:guest.room.sessionId});
  await Promise.all([walk(host,'market'),walk(guest,'garden')]);
  await transact(guest,{type:'discover',source:'garden'});
  await transact(host,{type:'buy',merchant:'supplier',item:'ethanol',quantity:6});
  await transact(host,{type:'buy',merchant:'supplier',item:'acetic-acid',quantity:6});
  await Promise.all([walk(host,'glass'),walk(guest,'lab')]);
  for(const node of ['carbon-bonding','structural-formulas','functional-groups','alcohols','carboxylic-acids','esters','esterification']){
    await transact(guest,{type:'study',node});
  }
  for(const item of ['stand','flask','condenser']){
    await transact(host,{type:'buy',merchant:'glassblower',item});
  }
  const plan={process:'esterification',station:'field-bench',inputs:{ethanol:6,'acetic-acid':6},
    apparatus:['stand','flask','condenser'],mode:'equilibrate'};
  const before=guest.lab;
  assert.equal((await act(guest,{type:'run',plan})).ok,false,'unventilated bench blocks the experiment');
  assert.deepEqual(guest.lab.stock,before.stock);
  await walk(host,'lab');
  const build={type:'layout',edit:{op:'place',kind:'foundation',x:5,y:1,rotation:0}},revision=host.lab.revision;
  const race=await Promise.all([act(host,{...build,revision}),act(guest,{...build,revision})]);
  assert.equal(race.filter(e=>e.ok).length,1,'one bay built and charged once');
  await until(()=>host.lab.revision===revision+1&&guest.lab.revision===revision+1);
  assert.equal(host.lab.coins,before.coins-4);
  await transact(host,{type:'layout',edit:{op:'place',kind:'vent',x:5,y:1,rotation:0}});
  await transact(host,{type:'inspect',station:'field-bench'});
  assert.equal((await act(host,{type:'run',plan})).ok,false,'building the workshop does not confer chemical knowledge');
  // Both seats see the same on-hand charge. Only the one trained participant
  // can run this experiment, even with the other player's permission to build.
  await transact(guest,{type:'run',plan});
  const lot=guest.lab.batches[0];
  assert.equal(lot.amount,4);
  assert.equal(guest.lab.stock.ethanol,0);
  assert.equal((await act(guest,{type:'run',plan})).ok,false,'used resources cannot run a second batch');
  await transact(guest,{type:'characterize',batch:lot.id,evidence:'ethyl-acetate'});
  await walk(host,'perfumer');
  await transact(host,{type:'deliver',commission:'ferry-essence',batch:lot.id});
  const total=host.lab.coins;
  assert.equal((await act(host,{type:'deliver',commission:'ferry-essence',batch:lot.id})).ok,false);
  assert.equal(host.lab.coins,total);
  assert.deepEqual(host.lab.commissions,['ferry-essence']);
  assert.deepEqual(host.lab,guest.lab);
  assert.equal(host.lab.batches.length,0);
  assert.equal(guest.lab.players[guest.room.sessionId].knowledge.esterification,'mastered');
  assert.equal(host.lab.players[host.room.sessionId].knowledge.esterification,undefined);
  const afterLoad=(await api.admin()).body.health, elapsed=(performance.now()-began)/1000;
  t.diagnostic(JSON.stringify({
    seconds:+elapsed.toFixed(1), labTransactions:host.lab.revision, fullLabBytes:Buffer.byteLength(JSON.stringify(host.lab)),
    cpuPercentOneCore:+((afterLoad.cpu.user+afterLoad.cpu.system-beforeLoad.cpu.user-beforeLoad.cpu.system)/elapsed/10000).toFixed(2),
    outboundKiBps:+((afterLoad.bytesOut-beforeLoad.bytesOut)/elapsed/1024).toFixed(1),
    rssMiB:+(afterLoad.rss/1048576).toFixed(1)
  }));
  await Promise.all([host.room.leave(),guest.room.leave()]);
});

test('gather in both regions and prepare a partner’s sample from the shared stockroom',async t=>{
  const api=await localServer(randomBytes(36).toString('base64url'));
  t.after(()=>api.stop());
  const {host,guest}=await joinCrew(api);
  const collect={type:'gather',source:'iron'};
  assert.equal((await act(guest,{...collect,x:-21,z:-21.4})).ok,false);
  await Promise.all([walk(guest,'iron'),walk(host,'violet')]);
  assert.equal((await act(guest,{...collect,key:'N',step:0})).ok,false);
  async function gather(player,source,tool){
    const kit=fieldTools[tool];
    assert.equal((await act(player,{type:'equip-tool',tool})).ok,true);
    for(let step=0;step<kit.strokes;step++){
      if(step)await wait(kit.period);
      const result=await act(player,{type:'gather',source,key:kit.keys[step%2],step});
      assert.equal(result.ok,true,result.reason);
      if(step<kit.strokes-1)assert.equal(player.lab.stock['sample-'+source],undefined);
    }
  }
  await gather(guest,'iron','pick');
  await until(()=>host.lab.stock['sample-iron']===1);
  assert.equal((await act(guest,collect)).ok,false);
  await gather(host,'violet','snips');
  await until(()=>guest.lab.stock['sample-violet']===1);
  await walk(host,'market');
  assert.equal((await act(host,{type:'buy',merchant:'supplier',item:'water',quantity:1})).ok,true);
  await walk(host,'lab');
  const made=await act(host,{type:'prepare',source:'iron',choice:1});
  assert.equal(made.ok,true);
  assert.equal(made.outcome,'success');
  await until(()=>guest.lab.stock['extract-iron']===1);
  assert.equal(guest.lab.stock['sample-iron'],0);
  assert.equal(guest.lab.stock['sample-violet'],1);

  const before=host.lab;
  const mistake={type:'prepare',source:'violet',choice:0,revision:before.revision,
    outcome:'success',random:1};
  const request=serial++,attempt=await act(host,mistake,request);
  assert.equal(attempt.ok,true);
  assert.ok(['ruined','saved'].includes(attempt.outcome));
  assert.match(attempt.message,new RegExp('Batch '+attempt.outcome));
  await until(()=>guest.lab.revision===before.revision+1);
  const left=attempt.outcome==='saved'?1:0;
  assert.deepEqual(guest.lab.stock,{...before.stock,'sample-violet':left,water:left});
  assert.deepEqual(guest.lab.players,before.players);
  assert.deepEqual(await act(host,mistake,request),attempt,'retry returns the original receipt');
  assert.equal((await act(host,mistake)).ok,false,'a fresh request on the old revision cannot roll again');
  assert.equal(host.lab.revision,before.revision+1);
  assert.deepEqual(host.lab,guest.lab);
});
