import './style.css';
import './cover.css';
import './field-interface.css';
import {createControlsCoach} from './onboarding.js';
import {installIcons} from './icons.js';
import {savedJourney,clearJourney,saveJourney} from './persistence.js';
import {drawAtlas} from './atlas.js';

const $=selector=>document.querySelector(selector);
const sheet=$('#sheet'), body=$('#sheet-body'), title=$('#title-screen'), play=$('#play');
let live=null,room=null,roomAttempt=0,starting=false,roomMode='join',school,openKind='';
const defaults={music:.48,ambience:.65,sfx:.7,dialogue:.88};
let volumes={...defaults};
try { const stored=JSON.parse(localStorage.getItem('first-ferry:sound'));
  for(const key in defaults)if(Number.isFinite(stored?.[key]))volumes[key]=Math.min(1,Math.max(0,stored[key]));
}catch{}
const endpoint=window.ALCHEMIST_CONFIG?.endpoint || import.meta.env.VITE_MULTIPLAYER_URL || (['localhost','127.0.0.1'].includes(location.hostname)?'http://127.0.0.1:2567':'');
function titleMode(){
  const save=savedJourney();
  $('#solo').firstChild.textContent=save&&!save.chapter.complete?'Continue the chapter ':save?.chapter.complete?'Revisit the village ':'Begin the chapter ';
}
let coach=null;
async function showWardrobe(){
  const origin=live?$('#settings-btn'):$('#title-wardrobe');
  live?.stopWalking();
  if(sheet.open)dismiss();
  try{
    const {openWardrobe}=await import('./wardrobe.js');
    openWardrobe({onClose:()=>origin?.focus({preventScroll:true})});
  }catch(error){
    const message='The dressing room could not open. Please try again.';
    if(live)toast(message);else $('#boot-status').textContent=message;
    console.error(error);
  }
}
function openSheet(kind,kicker,name){
  live?.stopWalking();
  openKind=kind;sheet.dataset.kind=kind;
  $('#sheet-kicker').textContent=kicker;$('#sheet-title').textContent=name;body.replaceChildren();
  if(!sheet.open)sheet.showModal();
}
function dismiss(){if(sheet.open)sheet.close();}
sheet.addEventListener('close',()=>{openKind='';roomAttempt++;if(live&&!document.querySelector('dialog[open]'))$('#village').focus({preventScroll:true});});
$('#dismiss').onclick=dismiss;
sheet.addEventListener('click',e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();}});
function showSettings(){
  if(live?.folio.isOpen)live.folio.close();
  openSheet('settings','Field settings',live?.session?'Sound & session':'Sound & controls');
  const labels={music:'Music',ambience:'Village',sfx:'Effects',dialogue:'Voices'};
  for(const [key,label] of Object.entries(labels)){
    const row=document.createElement('label'); row.className='slider-row';
    row.innerHTML='<span>'+label+'</span><input type="range" min="0" max="100" step="1"><output></output>';
    const input=row.querySelector('input'),out=row.querySelector('output');
    input.value=Math.round(volumes[key]*100);out.value=input.value+'%';
    input.oninput=()=>{volumes[key]=Number(input.value)/100;out.value=input.value+'%';live?.setVolumes(volumes);try{localStorage.setItem('first-ferry:sound',JSON.stringify(volumes));}catch{}};
    body.append(row);
  }
  const copy=document.createElement('p');copy.className='controls-info';
  copy.textContent='Walk with WASD or the arrow keys. Hold Shift to run. Click the ground to walk there. Use E to interact, M for the village map, and J for your folio. Escape closes an open page.';body.append(copy);
  if(live){
    const extras=document.createElement('div');extras.className='session-actions controls-tools';body.append(extras);
    addButton(extras,'Replay controls guide',()=>{dismiss();coach?.replay();});
    addButton(extras,'Dress your traveller',showWardrobe);
    const m=live.performanceStats();
    if(m.fps){const diagnostic=document.createElement('details');const summary=document.createElement('summary');summary.textContent='Graphics on this device';diagnostic.append(summary);
      const sample=document.createElement('p');sample.textContent=m.fps+' frames/s over recent play · '+m.width+' × '+m.height+' render pixels'+(m.heap?' · '+m.heap+' MiB JS heap':'');diagnostic.append(sample);body.append(diagnostic);}
    const line=document.createElement('p');line.textContent=room?'Invitation '+room.code+' · '+Object.values(room.state?.players||{}).filter(p=>p.connected).length+' in the village.':'Solo progress is saved on this browser.';body.append(line);
    const actions=document.createElement('div');actions.className='session-actions';body.append(actions);
    addButton(actions,'Return to title',()=>leaveGame());
    if(!room||room.state?.host===room.id)addButton(actions,'Restart chapter',()=>{
      openSheet('reset','A fresh folio','Restart this chapter?');
      body.innerHTML='<p>This clears the collected samples and begins the chapter again'+(room?' for everyone in this room':' in this browser')+'.</p><div class="session-actions"></div>';
      addButton(body.lastChild,'Keep playing',dismiss);
      addButton(body.lastChild,'Restart chapter',()=>{if(room){room.reset();dismiss();}else{clearJourney();live.reset();dismiss();}});
    });
  }
}
function addButton(parent,label,handler){
  const b=document.createElement('button'); b.className='soft-btn';b.textContent=label;b.onclick=handler;parent.append(b);return b;
}
function showMap(){
  if(!live)return;
  if(live.folio.isOpen)live.folio.close();
  openSheet('map','The perfumer’s atlas','Village plan');
  drawAtlas(body,live.player,site=>{dismiss();live.walkTo(site.x,site.z,site.id);});
}
let toastTime;
function toast(message){
  clearTimeout(toastTime);$('#toasts').textContent=message;toastTime=setTimeout(()=>$('#toasts').textContent='',4500);
}
async function start(session=null){
  if(starting)return;starting=true;roomAttempt++;
  const label=$('#solo'),status=$('#boot-status');label.disabled=true;$('#coop').disabled=true;
  status.textContent='Opening the village…';dismiss();
  let engine;
  try{
    engine=await import('./play.js');
    if(session&&!session.state){
      await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{off();reject(Error('The room did not send its village state.'));},14000);const off=session.on('state',()=>{clearTimeout(timeout);resolve();});});
    }
    title.hidden=true;play.inert=true;play.setAttribute('aria-busy','true');play.hidden=false;room=session;
    live=await engine.enterGame({session,volumes,toast,onMap:showMap,onSettings:showSettings,isModal:()=>!!document.querySelector('dialog[open]'),onRoomEnd:ended,restore:session?null:savedJourney()});
    coach=createControlsCoach({mount:$('#hud'),player:live.player});
    play.inert=false;play.removeAttribute('aria-busy');
    $('#village').focus({preventScroll:true});status.textContent='';
  }catch(error){
    if(session)await session.leave();live=null;room=null;title.hidden=false;play.hidden=true;play.inert=false;play.removeAttribute('aria-busy');status.textContent='The village could not open. '+(error?.message||'Try a browser with WebGL 2.');
    console.error(error);
  }finally{starting=false;label.disabled=false;$('#coop').disabled=false;}
}
function ended(message){
  openSheet('ended','Shared journey','The room has closed');
  const p=document.createElement('p');p.textContent=message||'Your party has left the village.';body.append(p);
  addButton(body,'Return to title',leaveGame);
  addButton(body,'Continue this journey solo',()=>{
    const captured=live.exportSave();leaveGame().then(()=>{saveJourney(captured.chapter,captured.player);start();});
  });
  if(savedJourney()){const note=document.createElement('p');note.className='feedback';note.textContent='Continuing solo replaces the solo journey saved in this browser.';body.append(note);}
}
async function leaveGame(){
  coach?.dispose();coach=null;
  const old=live,oldRoom=room;live=null;room=null;old?.dispose();dismiss();play.hidden=true;title.hidden=false;titleMode();
  if(oldRoom)await oldRoom.leave();
}
async function getSchool(){
  if(!endpoint)throw Error('The school server is awaiting activation. You can play the whole chapter solo.');
  if(!school){const {Classroom}=await import('../sdk/v1/classroom.js');school=new Classroom({endpoint,game:'wandering-alchemist',template:'rpg'});}
  return school;
}
function showRooms(mode=roomMode){
  roomMode=mode;roomAttempt++;
  openSheet('rooms','Cooperative play','Travel together');
  body.innerHTML='<p>Up to four travellers share one folio, one sample case and one village.</p><div class="switcher" role="tablist" aria-label="Room access"><button role="tab" id="join-tab">Join a room</button><button role="tab" id="create-tab">Create a room</button></div><form id="room-form"><label for="code" class="form-label"></label><input id="code" required autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40"><p class="feedback" id="room-state" role="status"></p><button class="red-btn" id="room-submit"></button></form>';
  const joining=mode==='join',input=$('#code'),feedback=$('#room-state');
  $('#join-tab').setAttribute('aria-selected',String(joining));$('#create-tab').setAttribute('aria-selected',String(!joining));
  $('#join-tab').onclick=()=>showRooms('join');$('#create-tab').onclick=()=>showRooms('create');
  $('.form-label').textContent=joining?'Invitation from a classmate':'Access code from your teacher';
  input.type=joining?'text':'password';input.maxLength=joining?6:40;
  $('#room-submit').textContent=joining?'Join the village':'Create a private village';
  if(!endpoint)feedback.textContent='The school server is awaiting activation. The solo chapter is available.';
  if(endpoint) getSchool().then(s=>{
    let seat;try{seat=sessionStorage.getItem(s.seatKey);}catch{}
    if(seat&&openKind==='rooms'&&!body.querySelector('.resume-seat')){
      const b=addButton(body,'Rejoin previous session',()=>connect(()=>s.resume()));b.classList.add('resume-seat');
    }
  }).catch(()=>{});
  async function connect(create){
    const token=++roomAttempt;
    $('#room-submit').disabled=true;input.disabled=true;
    feedback.textContent='Contacting the school server. A sleeping server can take a minute.';
    try{const active=await create();
      if(token!==roomAttempt){if(active)await active.leave();return;}
      if(!active)throw Error('The reserved seat has expired. Join with a current invitation.');
      await start(active);
    }catch(e){if(token===roomAttempt){feedback.textContent=e.message;$('#room-submit').disabled=false;input.disabled=false;}}
  }
  $('#room-form').onsubmit=e=>{e.preventDefault();const code=input.value.trim();connect(async()=>{const s=await getSchool();return joining?s.join(code):s.create(code);});};
  input.focus();
}
$('#solo').onclick=()=>start();$('#coop').onclick=()=>showRooms();
$('#title-wardrobe').onclick=showWardrobe;
$('#title-settings').onclick=showSettings;$('#settings-btn').onclick=showSettings;
$('#map-btn').onclick=showMap;$('#journal-btn').onclick=()=>{if(live){live.stopWalking();live.folio.openJournal();}};
$('#interact').onclick=()=>live?.interact();
installIcons();titleMode();
