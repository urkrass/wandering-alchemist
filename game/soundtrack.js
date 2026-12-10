import lines from './voices/lines.json';
const files=import.meta.glob(['./sound/*.ogg','./voices/*.ogg'],{eager:true,query:'?url',import:'default'});
const byId=Object.fromEntries(Object.entries(files).map(([name,url])=>[name.split('/').at(-1).split('.')[0],url]));
const beds=[
  ['square','music',0,0,.43],['atelier','music',-8,2,.35],['homecoming','music',1,0,.52],
  ['river','ambience',-11,-10,.48],['birds','ambience',9,-7,.42],['wind','ambience',0,2,.19],
  ['market','ambience',7,6,.20],['workshop','ambience',-8,2,.30]
];
export async function openSound(initial){
  const silent={voice(){},effect(){},update(){},step(){},volumes(){},dispose(){}};
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return silent;
  const ctx=new Audio(),channels={},cache=new Map(),loops=[],alive=new Set();let dead=false,voiceToken=0,speech,latest;
  const unlock=()=>{if(ctx.state==='suspended')ctx.resume().catch(()=>{});};
  unlock();document.addEventListener('pointerdown',unlock);document.addEventListener('keydown',unlock);
  for(const key of ['music','ambience','sfx','dialogue']){channels[key]=ctx.createGain();channels[key].connect(ctx.destination);}
  function volumes(v){for(const k in channels)channels[k].gain.setTargetAtTime(v[k]??.7,ctx.currentTime,.055);}
  volumes(initial);
  function clip(id){
    if(!byId[id])return Promise.resolve(null);
    if(!cache.has(id))cache.set(id,fetch(byId[id]).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).catch(()=>null));
    return cache.get(id);
  }
  async function make(id,channel,{loop=false,level=1,pan=0,rate=1,guard}={}){
    const buffer=await clip(id);if(!buffer||dead||(guard&&!guard()))return;
    const source=ctx.createBufferSource(),gain=ctx.createGain(),panner=ctx.createStereoPanner();
    source.buffer=buffer;source.loop=loop;source.playbackRate.value=rate;gain.gain.value=level;panner.pan.value=pan;
    source.connect(gain).connect(panner).connect(channels[channel]);alive.add(source);
    source.onended=()=>{alive.delete(source);source.disconnect();gain.disconnect();panner.disconnect();};
    source.start();return {source,gain,panner};
  }
  for(const [id,channel,x,z,level] of beds)make(id,channel,{loop:true,level:0}).then(node=>{if(node){loops.push({id,channel,x,z,level,...node});if(latest)update(...latest);}});
  function update(player,chapter,inWorkshop=false){
    latest=[player,chapter,inWorkshop];
    const indoors=inWorkshop?1:Math.max(0,1-Math.hypot(player.x+8,player.z-2)/7);
    const duringSpeech=speech&&alive.has(speech)?.50:1;
    for(const bed of loops){
      const dx=bed.x-player.x,dz=bed.z-player.z,dist=Math.hypot(dx,dz);
      let volume=1/(1+(dist/5)**2);
      if(bed.channel==='music'){
        volume=(bed.id==='homecoming'?Number(chapter.complete&&!inWorkshop):chapter.complete&&!inWorkshop?0:bed.id==='atelier'?indoors:1-indoors)*duringSpeech;
      }else if(inWorkshop)volume=bed.id==='workshop'?.89:volume*.18;
      else if(bed.id==='wind')volume=.65;
      const direction=bed.channel==='music'?0:Math.max(-.85,Math.min(.85,(dx*.83-dz*.56)/9));
      bed.gain.gain.setTargetAtTime(bed.level*volume,ctx.currentTime,bed.channel==='music'?.45:.22);
      bed.panner.pan.setTargetAtTime(direction,ctx.currentTime,.18);
    }
  }
  function hush(){voiceToken++;if(speech&&alive.has(speech))speech.stop();speech=null;}
  function voice(id){
    hush();const token=voiceToken;
    make(id,'dialogue',{level:.94,guard:()=>token===voiceToken}).then(n=>{if(n)speech=n.source;});
    return lines[id]?.seconds||0;
  }
  function effect(id){const actual=id==='wood'?'latch':id;make(actual,'sfx',{level:.44,rate:.985+Math.random()*.03});}
  function step(id){make(id,'sfx',{level:.19,pan:(Math.random()-.5)*.16,rate:.88+Math.random()*.22});}
  function dispose(){dead=true;document.removeEventListener('pointerdown',unlock);document.removeEventListener('keydown',unlock);for(const source of alive)try{source.stop();}catch{};ctx.close().catch(()=>{});}
  return {voice,hush,effect,step,volumes,update,dispose};
}
