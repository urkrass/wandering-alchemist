import './style.css';
import {yard} from '../shared/combat.js';
import {readOutfit} from './wardrobe-state.js';
import {getWardrobeItem} from './wardrobe-items.js';
import './cover.css';
import './field-interface.css';
import {installIcons} from './icons.js';
import {savedJourney,clearJourney,saveJourney,latestRecovery} from './persistence.js';
import {drawAtlas} from './atlas.js';

const $=selector=>document.querySelector(selector);
const sheet=$('#sheet'), body=$('#sheet-body'), title=$('#title-screen'), play=$('#play');
const hud=$('#hud'), joystickSideKey='first-ferry:joystick-side';
const touchscreen=navigator.maxTouchPoints>0;
const titleBackdrop=title.querySelector('.frontispiece'),previewToggle=$('#preview-toggle');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let titlePreview=null,previewLoad=null,previewPaused=reducedMotion.matches;
hud.dataset.joystickSide='left';
try{if(localStorage.getItem(joystickSideKey)==='right')hud.dataset.joystickSide='right';}catch{}
const loader=$('#journey-loading'), loadingStatus=$('#journey-loading-status');
function showLoading(message,scene='ferry'){
  loader.removeAttribute('data-leaving');
  loader.dataset.scene=scene;
  loadingStatus.textContent=message;
  loader.hidden=false;
}
async function hideLoading(){
  if(loader.hidden)return;
  loader.dataset.leaving='';
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    await new Promise(resolve=>{
      const finish=()=>{clearTimeout(timeout);loader.removeEventListener('transitionend',onTransition);resolve();};
      const onTransition=event=>{if(event.target===loader&&event.propertyName==='opacity')finish();};
      const timeout=setTimeout(finish,300);
      loader.addEventListener('transitionend',onTransition);
    });
  }
  loader.hidden=true;
}
async function revealTitle(){
  const background=getComputedStyle(titleBackdrop).backgroundImage;
  const url=background.match(/^url\("(.*)"\)$/)?.[1];
  if(url){
    const cover=new Image();
    cover.src=url;
    let timeout;
    await Promise.race([cover.decode().catch(()=>{}),new Promise(resolve=>{timeout=setTimeout(resolve,2600);})]);
    clearTimeout(timeout);
  }
  await hideLoading();
  title.inert=false;
  startTitlePreview();
}
function syncTitlePreview(){
  previewToggle.setAttribute('aria-pressed',String(previewPaused));
  titlePreview?.setPaused(previewPaused||document.hidden||Boolean(document.querySelector('dialog[open]')));
}
async function startTitlePreview(){
  if(title.hidden||title.inert||document.hidden||document.querySelector('dialog[open]')||titlePreview||previewLoad)return;
  const load=new AbortController();
  previewLoad=load;
  try{
    const {createTitlePreview}=await import('./title-preview.js');
    if(load.signal.aborted)return;
    const previous=titleBackdrop.querySelector('canvas'),canvas=previous.cloneNode(false);
    previous.replaceWith(canvas);
    const scene=await createTitlePreview(canvas,{signal:load.signal,completed:title.dataset.completed==='true',outfit:readOutfit()});
    if(load.signal.aborted){scene.dispose();return;}
    titlePreview=scene;
    titleBackdrop.dataset.preview=scene.renderer;
    previewToggle.hidden=false;
    syncTitlePreview();
  }catch(error){
    if(!load.signal.aborted)console.warn('The village preview could not open.',error);
  }finally{
    if(previewLoad===load)previewLoad=null;
  }
}
function stopTitlePreview(){
  previewLoad?.abort();previewLoad=null;
  titlePreview?.dispose();titlePreview=null;
  delete titleBackdrop.dataset.preview;
  previewToggle.hidden=true;
}
previewToggle.onclick=()=>{previewPaused=!previewPaused;syncTitlePreview();};
reducedMotion.addEventListener('change',event=>{previewPaused=event.matches;syncTitlePreview();});
document.addEventListener('visibilitychange',()=>{syncTitlePreview();if(!document.hidden)startTitlePreview();});
window.addEventListener('pagehide',stopTitlePreview);
window.addEventListener('pageshow',startTitlePreview);
let live=null,room=null,roomAttempt=0,starting=false,roomMode='join',school,openKind='';
let touchInput=false;
function setTouchInput(active){
  if(active===touchInput)return;
  touchInput=active;
  const preference=body.querySelector('.joystick-setting');
  if(preference)preference.hidden=!active;
  live?.setTouchControls(active);
}
if(touchscreen){
  const pointerOptions={capture:true,passive:true};
  window.addEventListener('pointerdown',event=>{
    if(event.isTrusted)setTouchInput(event.pointerType==='touch');
  },pointerOptions);
  window.addEventListener('pointermove',event=>{
    if(touchInput&&event.isTrusted&&event.pointerType==='mouse')setTouchInput(false);
  },pointerOptions);
  window.addEventListener('keydown',event=>{
    if(touchInput&&event.isTrusted&&!sheet.open)setTouchInput(false);
  },{capture:true});
}
const defaults={music:.48,ambience:.65,sfx:.7,dialogue:.88};
let volumes={...defaults};
try { const stored=JSON.parse(localStorage.getItem('first-ferry:sound'));
  for(const key in defaults)if(Number.isFinite(stored?.[key]))volumes[key]=Math.min(1,Math.max(0,stored[key]));
}catch{}
const endpoint=window.ALCHEMIST_CONFIG?.endpoint || import.meta.env.VITE_MULTIPLAYER_URL || (['localhost','127.0.0.1'].includes(location.hostname)?'http://127.0.0.1:2567':'');
function titleMode(){
  const save=savedJourney();
  const complete=Boolean(save?.chapter.complete);
  title.dataset.completed=String(complete);
  $('#solo').firstChild.textContent=save&&!save.chapter.complete?'Continue the chapter ':save?.chapter.complete?'Revisit the village ':'Begin the chapter ';
}
function updateTraveller(){
  const {character} = readOutfit();
  $('#equipped-portrait').src = getWardrobeItem(character);
  $('#equipped-name').textContent = character.charAt(0).toUpperCase() + character.slice(1);
}
window.addEventListener('alchemist:outfit', updateTraveller);
updateTraveller();
async function showWardrobe(){
  const origin=live?$('#settings-btn'):$('#title-wardrobe');
  const fromTitle=!live;
  live?.stopWalking();
  if(sheet.open)dismiss();
  try{
    const {openWardrobe}=await import('./wardrobe.js');
    if(fromTitle&&(title.hidden||title.inert))return;
    if(fromTitle)stopTitlePreview();
    openWardrobe({onClose:()=>{origin?.focus({preventScroll:true});if(fromTitle)startTitlePreview();}});
  }catch(error){
    const message='The dressing room could not open. Please try again.';
    if(live)toast(message);else $('#boot-status').textContent=message;
    if(fromTitle)startTitlePreview();
    console.error(error);
  }
}
let releaseInventory;
function clearInventory(){
  releaseInventory?.();releaseInventory=null;
}
function openSheet(kind,name){
  clearInventory();
  live?.closeAlchemy?.();live?.stopWalking();
  openKind=kind;sheet.dataset.kind=kind;
  $('#sheet-title').textContent=name;body.replaceChildren();
  if(!sheet.open)sheet.showModal();
  syncTitlePreview();
}
function dismiss(){if(sheet.open)sheet.close();}
sheet.addEventListener('close',()=>{clearInventory();openKind='';roomAttempt++;syncTitlePreview();startTitlePreview();if(live&&!document.querySelector('dialog[open]'))$('#village').focus({preventScroll:true});});
$('#dismiss').onclick=dismiss;
sheet.addEventListener('click',e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();}});
function showSettings(){
  if(live?.folio.isOpen)live.folio.close();
  openSheet('settings', live?.session ? 'Sound & session' : 'Sound & controls');
  body.innerHTML = `<div role="tablist" class="frame-tabs settings-tabs" aria-label="Settings">
      <button type="button" role="tab" id="audio-tab" aria-selected="true" aria-controls="audio-panel">Sound</button>
      <button type="button" role="tab" id="controls-tab" aria-selected="false" aria-controls="controls-panel" tabindex="-1">Controls</button>
    </div>
    <div class="settings-tabpanel" id="audio-panel" role="tabpanel" aria-labelledby="audio-tab"></div>
    <div class="settings-tabpanel" id="controls-panel" role="tabpanel" aria-labelledby="controls-tab" hidden>
      ${touchscreen?`<fieldset class="joystick-setting"${touchInput?'':' hidden'}>
        <legend>Joystick side</legend>
        <div>
          <label class="game-button game-button--secondary"><input type="radio" name="joystick-side" value="left">Left</label>
          <label class="game-button game-button--secondary"><input type="radio" name="joystick-side" value="right">Right</label>
        </div>
      </fieldset>`:''}
      <ul class="key-list">
        <li>Walk <kbd>W A S D / ↑ ← ↓ →</kbd></li>
        <li>Run <kbd>Shift + walk</kbd></li>
        <li>Walk to a point <kbd>Click or tap ground</kbd></li>
        <li>Interact <kbd>E</kbd></li>
        <li>Mine with the pick <kbd>N / H</kbd></li><li>Gather with snips <kbd>X / C</kbd></li>
        <li>Field samples <kbd>G</kbd></li><li>Village map <kbd>M</kbd></li>
        <li>Field folio <kbd>J</kbd></li><li>Close a panel <kbd>Esc</kbd></li>
        ${live?.combat?'<li>Inventory <kbd>I</kbd></li><li>Strike <kbd>F</kbd></li><li>Dodge <kbd>Space</kbd></li><li>Use salve <kbd>Q</kbd></li>':''}
      </ul>
    </div>`;
  const audio=body.querySelector('#audio-panel'), controls=body.querySelector('#controls-panel');
  for(const input of controls.querySelectorAll('input[name=joystick-side]')){
    input.checked=input.value===hud.dataset.joystickSide;
    input.addEventListener('change',()=>{
      hud.dataset.joystickSide=input.value;
      try{localStorage.setItem(joystickSideKey,input.value);}catch{}
    });
  }
  const panels=[audio,controls], tabs=[...body.querySelectorAll('.settings-tabs > button')];
  function selectSettings(index){
    for(const [i,tab] of tabs.entries()){
      const active=i===index;
      tab.setAttribute('aria-selected',String(active));
      tab.tabIndex=active?0:-1;
      panels[i].hidden=!active;
    }
  }
  for(const [index,tab] of tabs.entries()){
    tab.onclick=()=>selectSettings(index);
    tab.onkeydown=event=>{
      if(!['ArrowRight','ArrowLeft','Home','End'].includes(event.key))return;
      event.preventDefault();
      const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:1-index;
      selectSettings(next);
      tabs[next].focus();
    };
  }
  const channels=[
    ['music','Music','music'],['ambience','Village ambience','ambience'],
    ['sfx','Sound effects','effects'],['dialogue','Voices','voice']
  ];
  for(const [key,label,icon] of channels){
    const row=document.createElement('div');
    row.className='slider-row';
    row.innerHTML=`<i data-icon="${icon}"></i><label for="volume-${key}">${label}</label>
      <output for="volume-${key}"></output><input type="range" id="volume-${key}" min="0" max="100">`;
    const slider=row.querySelector('input'),out=row.querySelector('output');
    const showLevel=()=>{
      const percent=slider.value+'%';
      slider.style.setProperty('--filled',percent);
      slider.setAttribute('aria-valuetext',percent);
      out.value=percent;
    };
    slider.value=Math.round(volumes[key]*100);
    showLevel();
    slider.addEventListener('input',()=>{
      volumes[key]=Number(slider.value)/100;
      showLevel();
      live?.setVolumes(volumes);
      try{localStorage.setItem('first-ferry:sound',JSON.stringify(volumes));}catch{}
    });
    audio.append(row);
  }
  if(live){
    const tools=document.createElement('div');
    const dress=addButton(tools,'Dress your traveller',showWardrobe);
    dress.classList.add('settings-row');
    dress.innerHTML=`<i data-icon="hanger"></i><span>Dress your traveller</span><i data-icon="chevron"></i>`;
    body.append(tools);
    const m=live.performanceStats();
    if(m.fps){
      const diagnostic=document.createElement('details');
      const summary=document.createElement('summary');
      summary.textContent='Graphics on this device';
      const sample=document.createElement('p');
      sample.textContent=m.fps+' frames/s · '+m.width+' × '+m.height+' render pixels'+(m.heap?' · '+m.heap+' MiB JS heap':'');
      diagnostic.append(summary,sample);controls.append(diagnostic);
    }
    const line=document.createElement('p');
    line.textContent=room?'Invitation '+room.code+' · '+Object.values(room.state?.players||{}).filter(p=>p.connected).length+' in the village.':'Solo progress saves on this device.';
    body.append(line);
    const actions=document.createElement('div');
    actions.className='session-actions';
    body.append(actions);
    addButton(actions,'Return to title',leaveGame);
    if(!room && latestRecovery()!==null){
      addButton(actions,'Download preserved save',()=>{
        const raw=latestRecovery();
        if(raw===null)return;
        const link=document.createElement('a');
        const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
        link.href=url;link.download='wandering-alchemist-recovery.json';actions.append(link);link.click();link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
      });
    }
    if(!room||room.state?.host===room.id){
      const restart=addButton(actions,'Restart chapter',()=>{
        openSheet('reset','Restart this chapter?');
        body.innerHTML='<p>This clears the collected samples and starts the chapter again'+(room?' for everyone in this room':' in this browser')+'.</p><div class="session-actions"></div>';
        addButton(body.lastChild,'Keep playing',dismiss);
        const confirm=addButton(body.lastChild,'Restart chapter',()=>{
          if(room)room.reset();else{clearJourney();live.reset();}
          dismiss();
        });
        confirm.className='game-button game-button--danger';
      });
      restart.className='game-button game-button--quiet';
    }
  }
  installIcons(body);
}
function addButton(parent,label,handler){
  const b=document.createElement('button');b.type='button';b.className='game-button game-button--secondary';b.textContent=label;b.onclick=handler;parent.append(b);return b;
}
function showMap(){
  if(!live)return;
  if(live.folio.isOpen)live.folio.close();
  openSheet('map','Village plan');
  drawAtlas(body,live.player,site=>{dismiss();live.walkTo(site.x,site.z,site.id);},live.trackedDestination?.(),live.hasAlchemy);
}
async function showInventory(required){
  if(!live?.combat)return;
  if(live.combat.engaged){toast('Step out of the yard to open your pack.');return;}
  if(live.folio.isOpen)live.folio.close();
  openSheet('pack','Inventory');
  const game=live;
  const walkToYard=()=>{dismiss();game.walkTo(yard.bell.x,yard.bell.z);};
  if(!game.hasAlchemy){game.combat.showPack(body,walkToYard);return;}
  try{
    const {mountFieldInventory}=await import('./field-inventory.js');
    if(game!==live||!sheet.open||openKind!=='pack'||releaseInventory)return;
    releaseInventory=mountFieldInventory(body,game,{close:dismiss,notify:toast,walkToYard,required});
  }catch(error){
    if(game!==live||!sheet.open||openKind!=='pack')return;
    console.error(error);
    body.textContent='The field kit could not load. Please try again.';
    addButton(body,'Inspect chemical stock',()=>{dismiss();game.openAlchemy('stock');});
    game.combat.showPack(body,walkToYard);
  }
}
let toastTime;
function toast(message){
  clearTimeout(toastTime);$('#toasts').textContent=message;toastTime=setTimeout(()=>$('#toasts').textContent='',4500);
}
async function start(session=null,{resume=false,journal=location.hash==='#alchemy'}={}){
  if(starting)return;starting=true;roomAttempt++;
  const label=$('#solo'),status=$('#boot-status');label.disabled=true;$('#coop').disabled=true;
  const restore=session?null:savedJourney();
  title.inert=true;
  stopTitlePreview();
  const goingStraightToVillage=resume||restore||session?.state?.quest?.started;
  if(goingStraightToVillage)showLoading('Entering the village…','village');
  else showLoading('Preparing the opening…');
  status.textContent='';dismiss();
  let engine;
  try{
    engine=await import('./play.js');
    if(session&&!session.state){
      await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{off();reject(Error('The room did not send its village state.'));},14000);const off=session.on('state',()=>{clearTimeout(timeout);resolve();});});
    }
    let openingShown=false;
    if(!resume&&!restore&&!session?.state?.quest?.started){
      const controller=new AbortController();
      const unsubscribe=session?.on('status',status=>{
        if(status==='closed'||status==='disconnected')controller.abort();
      });
      try{
        const {playOpeningCinematic}=await import('./opening-cinematic.js');
        await playOpeningCinematic({
          volume:volumes.dialogue,ambienceVolume:volumes.ambience,effectsVolume:volumes.sfx,
          signal:controller.signal,
          onExit:()=>showLoading('Entering the village…','village')
        });
        openingShown=true;
      }catch(error){
        console.warn('Opening cinematic could not play',error);
      }finally{unsubscribe?.();}
      if(controller.signal.aborted)throw Error('The classroom room closed before the chapter began.');
    }
    showLoading('Entering the village…','village');
    play.inert=true;play.setAttribute('aria-busy','true');play.hidden=false;title.hidden=true;room=session;
    live=await engine.enterGame({session,volumes,toast,onMap:showMap,onSettings:showSettings,onInventory:showInventory,touchscreen,
      isModal:()=>!!document.querySelector('dialog[open]'),onRoomEnd:ended,restore,openingShown});
    live.setTouchControls(touchInput);
    await hideLoading();
    play.inert=false;play.removeAttribute('aria-busy');
    $('#village').focus({preventScroll:true});status.textContent='';
    if(journal&&live.hasAlchemy)await live.openAlchemy();
  }catch(error){
    if(session)await session.leave().catch(()=>{});
    live=null;room=null;title.hidden=false;play.hidden=true;
    play.inert=false;play.removeAttribute('aria-busy');
    status.textContent='The village could not open. '+(error?.message||'Please try again.');

    console.error(error);
    await hideLoading();
    title.inert=false;
    startTitlePreview();
  }finally{starting=false;label.disabled=false;$('#coop').disabled=false;}
}
function ended(message){
  openSheet('ended','The room has closed');
  const p=document.createElement('p');p.textContent=message||'Your party has left the village.';body.append(p);
  addButton(body,'Return to title',leaveGame);
  addButton(body,'Continue this journey solo',()=>{
    const captured=live.exportSave();leaveGame().then(()=>{saveJourney(captured.chapter,captured.player,captured.pack,captured.alchemy);start();});
  });
  if(savedJourney()){const note=document.createElement('p');note.className='feedback';note.textContent='Continuing solo replaces the solo journey saved in this browser.';body.append(note);}
}
async function leaveGame(){
  const old=live,oldRoom=room;live=null;room=null;old?.dispose();dismiss();play.hidden=true;title.hidden=false;title.inert=false;titleMode();
  startTitlePreview();
  if(oldRoom)await oldRoom.leave();
}
async function getSchool(){
  if(!endpoint)throw Error('The school server is awaiting activation. You can play the whole chapter solo.');
  if(!school){const {Classroom}=await import('../sdk/v1/classroom.js');school=new Classroom({endpoint,game:'wandering-alchemist',template:'rpg'});}
  return school;
}
function showRooms(mode=roomMode){
  roomMode=mode;roomAttempt++;
  openSheet('rooms','Play with friends');
  body.innerHTML='<div class="room-intro"><i data-icon="people"></i><span>Up to four players share the village and collect ingredients together.</span></div><div class="switcher frame-tabs" role="tablist" aria-label="Room access"><button type="button" role="tab" id="join-tab">Join a room</button><button type="button" role="tab" id="create-tab">Create a room</button></div><form id="room-form"><label for="code" class="form-label"></label><input id="code" required autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40"><p class="feedback" id="room-state" role="status"></p><button type="submit" class="game-button game-button--primary" id="room-submit"></button></form>';
  const joining=mode==='join',input=$('#code'),feedback=$('#room-state');
  $('#join-tab').setAttribute('aria-selected',String(joining));$('#create-tab').setAttribute('aria-selected',String(!joining));
  const roomTabs=[$('#join-tab'),$('#create-tab')];
  for(const [index,tab] of roomTabs.entries()){
    tab.tabIndex=(index===0)===joining?0:-1;
    tab.setAttribute('aria-controls','room-form');
    tab.onclick=()=>showRooms(index===0?'join':'create');
    tab.onkeydown=event=>{
      if(!['ArrowRight','ArrowLeft','Home','End'].includes(event.key))return;
      event.preventDefault();
      const next=event.key==='Home'?0:event.key==='End'?1:1-index;
      showRooms(next===0?'join':'create');
      $(next===0?'#join-tab':'#create-tab').focus();
    };
  }
  input.setAttribute('aria-describedby','room-state');
  input.oninput=()=>{input.removeAttribute('aria-invalid');feedback.textContent='';};

  $('.form-label').textContent=joining?'Invitation from a classmate':'Access code from your teacher';
  input.type=joining?'text':'password';
  input.maxLength=joining?6:40;
  if(joining)input.pattern='[A-HJ-NP-Za-hj-np-z2-9]{6}';
  input.oninvalid=event=>{
    event.preventDefault();
    feedback.textContent=joining?'Enter the six characters from your classmate’s invitation.':'Enter the access code from your teacher.';
    input.setAttribute('aria-invalid','true');
    input.focus();
  };
  $('#room-submit').textContent=joining?'Join the village':'Create a private village';
  if(!endpoint)feedback.textContent='The school server is awaiting activation. The solo chapter is available.';
  if(endpoint) getSchool().then(s=>{
    let seat;try{seat=sessionStorage.getItem(s.seatKey);}catch{}
    if(seat&&openKind==='rooms'&&!body.querySelector('.resume-seat')){
      const b=addButton(body,'Rejoin previous session',()=>connect(()=>s.resume(),{resume:true}));b.classList.add('resume-seat');
    }
  }).catch(()=>{});
  async function connect(create,options){
    const token=++roomAttempt;
    $('#room-submit').disabled=true;input.disabled=true;
    feedback.textContent='Contacting the school server. A sleeping server can take a minute.';
    try{const active=await create();
      if(token!==roomAttempt){if(active)await active.leave();return;}
      if(!active)throw Error('The reserved seat has expired. Join with a current invitation.');
      await start(active,options);
    }catch(e){if(token===roomAttempt){feedback.textContent=e.message;$('#room-submit').disabled=false;input.disabled=false;input.focus();}}
  }
  $('#room-form').onsubmit=e=>{e.preventDefault();const code=input.value.trim();connect(async()=>{const s=await getSchool();return joining?s.join(code):s.create(code);});};
  installIcons(body);
  input.focus();
}
$('#title-alchemy').onclick=()=>start(null,{journal:true});
$('#solo').onclick=()=>start();$('#coop').onclick=()=>showRooms();
$('#title-wardrobe').onclick=showWardrobe;
$('#title-settings').onclick=showSettings;$('#settings-btn').onclick=showSettings;
$('#map-btn').onclick=showMap;$('#journal-btn').onclick=()=>{if(live){live.stopWalking();live.folio.openJournal();}};
$('#inventory-btn').onclick=()=>showInventory();
$('#interact').onclick=event=>{
  $('#village').focus({preventScroll:true});
  live?.interact(event.currentTarget.dataset.site);
};
installIcons();titleMode();
revealTitle();
