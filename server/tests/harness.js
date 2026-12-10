import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { Client } from 'colyseus.js';
export const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
export async function until(check,timeout=4000) {
  const end = performance.now()+timeout;
  while (!check()) {
    if (performance.now()>end) throw new Error('Timed out waiting for a room update.');
    await wait(20);
  }
}
export async function localServer(secret = randomBytes(36).toString('base64url')) {
  const child = spawn(process.execPath,['index.js'],{cwd:new URL('../',import.meta.url),
    env:{...process.env,PORT:'0',TEACHER_SECRET:secret},stdio:['ignore','pipe','pipe']});
  let debug='';
  child.stderr.on('data',chunk=>{debug+=chunk;});
  let output='';
  const childExit=once(child,'exit');
  child.stdout.on('data',chunk=>{output+=chunk;});
  await until(()=>/listening on port (\d+)/.test(output)||child.exitCode!==null,10000);
  if(child.exitCode!==null) throw new Error(debug || 'Service exited on startup.');
  const url = 'http://127.0.0.1:' + output.match(/listening on port (\d+)/)[1];
  const call = async (path,payload,auth) => {
    const response = await fetch(url+path,{
      method:payload?'POST':'GET',
      headers:{'Content-Type':'application/json',...(auth ? {Authorization:'Bearer '+auth}: {})},
      body:payload?JSON.stringify(payload):undefined,
    });
    const body=await response.json();
    return {body,status:response.status};
  };
  const admin = (path='',data) => call('/api/teacher'+path,data,secret);
  const open = async () => (await admin('/access',{open:true})).body.gate.accessCode;
  const enter = async (game,code,template,key) => {
    const client=new Client(url);
    const response=await call(code?'/api/join':'/api/rooms',code?{game,code}:{game,template,accessCode:key});
    if(response.status>299) throw new Error('Room entry failed: '+JSON.stringify(response.body));
    const room=await client.consumeSeatReservation(response.body.reservation);
    return watch(room,client,response.body.code);
  };
  return {url,call,admin,open,enter,stop:async()=>{
    if (child.exitCode===null) child.kill('SIGTERM');
    await Promise.race([childExit,wait(2500).then(()=>{if(child.exitCode===null) child.kill('SIGKILL');})]);
  }};
}
export function watch(room,client,code) {
  const probe={room,client,code,snapshot:null,events:[],notices:[],corrections:[],samples:[],rtts:[],pending:new Map()};
  room.onMessage('state',s=>{probe.snapshot=s;if(s.alchemy)probe.lab=s.alchemy;probe.samples.push(performance.now());});
  room.onMessage('event',e=>probe.events.push(e));
  room.onMessage('notice',m=>probe.notices.push(m));
  room.onMessage('correction',m=>probe.corrections.push(m));
  room.onMessage('pong',m=>{
    const begin=probe.pending.get(m.nonce);
    if(begin!==undefined) {probe.rtts.push(performance.now()-begin);probe.pending.delete(m.nonce);}
  });
  room.send('sync');
  return probe;
}
