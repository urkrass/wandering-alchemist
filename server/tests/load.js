import { localServer, wait, until } from './harness.js';
import { writeFile } from 'node:fs/promises';

const measurements=[];
const percentile=(numbers,q)=>[...numbers].sort((a,b)=>a-b)[Math.floor((numbers.length-1)*q)];
const rounds=[10,20,30];
const duration=16_000;
for (const count of rounds) {
  const api=await localServer();
  const probes=[];
  try {
    const key=await api.open();
    let code;
    for(let i=0;i<count;i++) {
      const p=await api.enter('wandering-alchemist',i%4===0 ? undefined : code,'rpg',key);
      code=p.code; probes.push(p);
    }
    await until(()=>probes.every(p=>p.snapshot));
    await wait(300);
    for (const p of probes) p.samples=[];
    const before=(await api.admin()).body.health;
    const start=performance.now();
    let ticks=0;
    const loop=setInterval(()=>{
      ticks++;
      for(const [i,p] of probes.entries()){
        const t=ticks/10+i*.12;
        p.room.send('move',{x:Math.sin(t)*.4,z:9+Math.cos(t)*.4,facing:Math.atan2(Math.cos(t),-Math.sin(t)),animation:'walk'});
        if(ticks%10===0){
          p.pending.set(ticks,performance.now());
          p.room.send('ping',{nonce:ticks});
        }
      }
    },100);
    await wait(duration);
    clearInterval(loop);
    const elapsed=(performance.now()-start)/1000;
    const after=(await api.admin()).body.health;
    const rtts=probes.flatMap(p=>p.rtts);
    if(rtts.length<count*13) throw new Error('Too few RTT observations.');
    const data={
      clients:count,rooms:Math.ceil(count/4),seconds:+elapsed.toFixed(2),rttSamples:rtts.length,
      medianRTTms:+percentile(rtts,.5).toFixed(2),p95RTTms:+percentile(rtts,.95).toFixed(2),
      snapshotsHz:+(probes.reduce((n,p)=>n+p.samples.length,0)/(count*elapsed)).toFixed(2),
      cpuPercentOneCore:+((after.cpu.user+after.cpu.system-before.cpu.user-before.cpu.system)/elapsed/10000).toFixed(2),
      rssMiB:+(after.rss/1048576).toFixed(1),
      inboundKiBps:+((after.bytesIn-before.bytesIn)/elapsed/1024).toFixed(1),
      outboundKiBps:+((after.bytesOut-before.bytesOut)/elapsed/1024).toFixed(1),
      movementCorrections:probes.reduce((n,p)=>n+p.corrections.length,0)
    };
    console.log(data);
    measurements.push(data);
  } finally {
    await Promise.all(probes.map(p=>p.room.leave()));
    await api.stop();
  }
}
if (process.argv.includes('--record')) {
  await writeFile(new URL('../../docs/server-load.json',import.meta.url),JSON.stringify({
    measuredAt:new Date().toISOString(),node:process.version,environment:'Isolated local Node server process and local clients on the same Linux host; no external deployment or TLS.',measurements
  },null,2)+'\n');
}
