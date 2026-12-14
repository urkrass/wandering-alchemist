import {fieldTools,toolFor} from '../shared/gathering.js';
import {playerInBout} from '../shared/combat.js';
import {createToolView} from './field-tools.js';
import {mountGathering} from './gathering.js';
import {regrowthMs,specimens} from '../shared/field-samples.js';
import * as THREE from 'three';
import {villageLife} from './village-life.js';
import {createWorld} from './world.js';
import {createPocketMap} from './pocket-map.js';
import {createTouchJoystick} from './touch-joystick.js';
import {newActor,openSound} from './presentation.js';
import {readOutfit,outfitKey} from './wardrobe-state.js';
import {createChapter} from './chapter.js';
import {initialChapter,applyChapterAction,objective,nearestSite,npcAt,sites,spawn,voices,gearActive} from '../shared/chapter.js';
import {pathTo,clearSegment} from './navigation.js';
import {saveJourney,exportLabBook,importLabBook,soloAlchemyCopy} from './persistence.js';
import {applyAlchemyAction,initialAlchemy} from '../shared/alchemy.js';
import {alchemyStop,alchemyStops,nearbyAlchemy} from './alchemy-field.js';
import {guildSound} from './guild-sound.js';
import {attachAlchemyLandmarks} from './art/alchemy-landmarks.js';
import {advanceGait,gaits,pace} from './gait.js';
import {createInteractionHighlight} from './art/interaction-highlight.js';
import {createSparring} from './sparring.js';
import {mountCharacterStatus} from './character-status.js';
import {characterFrame} from './wardrobe-raster.js';

const $=selector=>document.querySelector(selector);
const treadle=sites.find(site=>site.id==='bellows');
const npcIds=['perfumer','gardener','ferryman'];
const idsForSite={perfumer:'perfumer',garden:'gardener'};
const propAnchors={
  still:[-8.42,1.85,1.05],bellows:[-10.87,1.35,1.51],
  market:[7.1,1.62,4.58],sluice:[-8.44,1.06,-8.14],wheel:[-11.92,1.65,-7.73],
  cedar:[-3.82,1.66,-13],fountain:[1.1,1.86,-1.57]
};
const propRadius={still:1.20,bellows:.90,market:2.0,sluice:.60,wheel:.64,cedar:.85,fountain:1.13};
const interactionRange=2.35;
const shortestAngle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const controlKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']);
function contacts(players){return Object.entries(players||{}).filter(([,p])=>p.connected).map(([id,p])=>({id,...p}));}

export async function enterGame({session,restore,volumes,toast,onMap,onSettings,onInventory,isModal,onRoomEnd,touchscreen,openingShown=false}) {
  const play=$('#play'),canvas=$('#village'),hud=$('#hud'),player={...spawn,facing:Math.PI,animation:'idle',...restore?.player};
  const lifecycle=new AbortController(),wiring={signal:lifecycle.signal};
  let chapter=session?.state?.quest||restore?.chapter||initialChapter(),snapshot=session?.state,interacting=0;
  let elapsed=0,now=0,raf=0,lastTime=0,networkTime=0,saveTime=0,hudTime=0;
  let route=[],approach=null,openGlasswareOnArrival=false,disconnected=false,dead=false,subTimer=0;
  let requestId=crypto.getRandomValues(new Uint32Array(1))[0]*1024;
  let lowFrames=0,frameWindow=0;
  const frameTimes=[];
  let clockOffset=snapshot?snapshot.time-Date.now():0;
  const keys=new Set(),remotes=new Map(),unsub=[],requests=new Map();
  let world,actorFactory=newActor;
  try{world=createWorld(canvas,{low:window.devicePixelRatio>2.6});}
  catch(error){
    if(!/WebGL|context/i.test(String(error)))throw error;
    const {createCompatibilityWorld}=await import('./compatibility.js');
    world=createCompatibilityWorld(canvas);
    actorFactory=async(role,slot,outfit)=>{
      if(role==='traveller')return newActor(role,slot,outfit);
      const root=new THREE.Group();Object.assign(root.userData,{role,slot,animation:'idle'});
      let gait={phase:0};
      return {root,update(dt,state,distance){
        gait=advanceGait(gait,state,distance);
        root.userData.gaitPhase=gait.phase;
        root.userData.animation=state;
      }};
    };
  }
  let hero,sound,combat,physical=null,benchLoading=false,folk=[];
  const slot=snapshot?.players[session?.id]?.slot||0;
  const initialOutfit=readOutfit();
  try{
    [hero,folk,sound]=await Promise.all([actorFactory('traveller',slot,initialOutfit),Promise.all(npcIds.map((id,i)=>actorFactory(id,i+4))),openSound(volumes),world.ready]);
  }catch(error){world.dispose();throw error;}
  hero.root.userData.isLocal=true;
  world.scene.add(hero.root,...folk.map(n=>n.root));
  const actorId=session?.id||'solo',hasAlchemy=!session||snapshot?.alchemyVersion===1||snapshot?.alchemy?.version===1;
  let alchemy=session?snapshot?.alchemy:restore?.alchemy||initialAlchemy();
  const toolView=createToolView(),strokes=new Map(),inventoryListeners=new Set();
  const equipped=(id=actorId)=>alchemy?.players[id]?.tool??null;
  const refreshInventory=()=>inventoryListeners.forEach(fn=>fn());
  const fieldInventory=()=>({
    stock:alchemy?.stock||{},satchel:alchemy?.players[actorId]?.satchel||{},
    documents:alchemy?.documents||[],coins:alchemy?.coins||0,tool:equipped(),items:chapter.items
  });
  let desk=null,deskLoad=null,arrival=null,openTicket=0;
  const workshopSound=guildSound(sound);
  const guildLandmarks=hasAlchemy?attachAlchemyLandmarks(world):null;
  const residents=villageLife(world,hud);
  const status=!session||snapshot?.combat?.version===1?mountCharacterStatus(hud):null;
  function refreshPortrait(){
    if(!status)return;
    hero.update(0,'idle',0);
    status.setPortrait(characterFrame(hero.root,{size:120,span:1.23,center:1.38,angle:.32,pitch:.10}));
  }
  refreshPortrait();
  let outfitting=0;
  async function changeOutfit(e){
    const version=++outfitting,look=e.detail;
    session?.setAppearance?.(look);
    try{
      const next=await actorFactory('traveller',slot,look);
      if(dead||version!==outfitting){next.dispose?.();return;}
      next.root.userData.isLocal=true;next.root.position.copy(hero.root.position);next.root.rotation.copy(hero.root.rotation);
      world.scene.remove(hero.root);hero.dispose?.();hero=next;world.scene.add(hero.root);
      refreshPortrait();
    }catch{if(!dead)toast('The traveller’s outfit could not load.');}
  }
  window.addEventListener('alchemist:outfit',changeOutfit,wiring);
  session?.setAppearance?.(initialOutfit);
  if(snapshot?.players[session?.id])Object.assign(player,snapshot.players[session.id]);
  const facingForward=new THREE.Vector3(),screen=new THREE.Vector3();
  const interactionButton=$('#interact'),partyLabel=$('#party');
  const interactionLabel=interactionButton.querySelector('.interaction-label');
  const objectivePanel=$('#heading'),objectiveLabel=$('#objective-label'),objectiveText=$('#objective'),objectiveAction=$('#objective-action');
  const interactionHighlight=createInteractionHighlight(world);
  const reduceInteractionMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let highlightStart=0;
  const autosave=()=>{if(!session&&!dead)saveJourney(chapter,player,combat?.pack,alchemy);};
  function clearRoute(){route=[];approach=null;arrival=null;openGlasswareOnArrival=false;}
  function stopWalking(){rhythm.cancel();clearRoute();keys.clear();joystick?.reset();player.animation='idle';}
  function caption(id,words){
    if(dead)return;
    clearTimeout(subTimer);const box=$('#caption');box.textContent=words||'';box.hidden=!words;
    const voiceSeconds=sound.voice(id,words)||0;
    subTimer=setTimeout(()=>{box.hidden=true;},Math.max(3200,voiceSeconds*1000+350, Math.min(12000,(words||'').length*62+800)));
  }
  function activePlayers(){return session?contacts(snapshot?.players):[{id:'solo',...player}];}
  function airReady(current){
    if(!gearActive(current,'air',Date.now()+clockOffset))return false;
    if(current.air.wedged)return true;
    const partner=activePlayers().find(p=>p.id===current.air.id&&p.id!==session?.id);
    return Boolean(partner&&Math.hypot(partner.x-treadle.x,partner.z-treadle.z)<=2.1);
  }
  function walkToSite(id,openGlassware=false){
    const site=sites.find(s=>s.id===id);
    if(site)walkTo(site.x,site.z,site.id,openGlassware);
  }
  function visitQuestSite(id){
    const readyToStopper=id==='still'&&!world.compatibility&&chapter.blend.length===6&&airReady(chapter)&&!chapter.bottled;
    walkToSite(id,readyToStopper);
  }
  function folderState(){
    if(physical?.isOpen){if(!chapter.started||chapter.complete)physical.hide();else physical.update(chapter);}
    folio.update({chapter,player,players:activePlayers(),playerId:session?.id||'solo',clock:(Date.now()+clockOffset)/1000});
  }
  function askRoom(kind,action){
    if(session.status!=='connected')return {ok:false,reason:'Waiting for the school server.'};
    const id=++requestId;
    return new Promise(resolve=>{
      const finish=result=>{clearTimeout(timeout);requests.delete(id);resolve(result);};
      const timeout=setTimeout(()=>finish({ok:false,reason:'No reply from the room. Try again.'}),6500);
      requests.set(id,finish);
      if(!session.act(kind,{action,requestId:id}))finish({ok:false,reason:'Waiting for the school server.'});
    });
  }
  function send(action){
    interacting=performance.now()+760;
    if(session)return askRoom('chapter',action);
    const result=applyChapterAction(chapter,action,{id:'solo',x:player.x,z:player.z,players:activePlayers(),now:Date.now(),hostId:'solo'});
    if(result.ok){chapter=result.chapter;folderState();autosave();refreshHud();}
    return result;
  }
  function closeAlchemy(){
    openTicket++;
    workshopSound.stop();desk?.close();
    play.removeAttribute('data-alchemy-open');
    canvas.focus({preventScroll:true});
  }
  async function dispatchAlchemy(action){
    if(dead||disconnected||!alchemy)return {ok:false,reason:'The workshop is disconnected.'};
    if(session){
      const result=await askRoom('alchemy',{...action,revision:action.revision??alchemy.revision});
      if(result.ok&&action.type==='discover'&&['garden','cache'].includes(action.source))workshopSound.manuscript();
      return result;
    }
    const result=applyAlchemyAction(alchemy,action,{id:actorId,hostId:actorId,x:player.x,z:player.z,
      chapter,pack:combat?.pack,combat:combat?.state,now:Date.now(),strokes});
    if(result.ok&&!result.working){
      alchemy=result.state;autosave();refreshInventory();
      if(action.type==='discover'&&['garden','cache'].includes(action.source))workshopSound.manuscript();
    }
    return result;
  }
  function recovering(id){
    const last=alchemy?.players[actorId]?.harvests?.[id];
    return last!=null&&Date.now()+clockOffset<last+regrowthMs;
  }
  let lastGathered;
  const rhythm=mountGathering(hud,{
    dispatch:dispatchAlchemy,sound,notify:toast,
    finish(source){
      lastGathered=source;
      sound.effect('discovery');
      toast(specimens[source].name+'  +1  ·  Open Inventory to inspect.');
    }
  });
  function gather(stop){
    if(!alchemy||combat?.engaged)return;
    interacting=0;
    const id=stop.site,required=toolFor[id];
    if(recovering(id)){openAlchemy('gather',{site:id});return;}
    if(equipped()!==required){onInventory(required);return;}
    player.facing=Math.atan2(stop.point.x-player.x,stop.point.z-player.z)+.32;
    rhythm.start(id);
  }
  async function openAlchemy(page='journal',context={}){
    if(!hasAlchemy||dead||disconnected)return;
    if(combat?.engaged){toast('Finish the bout before opening your journal.');return;}
    if(!alchemy){session?.send('sync',{});toast('Waiting for the shared laboratory.');return;}
    stopWalking();folio.close();physical?.hide();
    const ticket=++openTicket;
    try{
      if(!desk){
        deskLoad??=import('./alchemy-ui.js');
        const {createAlchemyUI}=await deskLoad;
        if(dead||disconnected||ticket!==openTicket)return;
        desk=createAlchemyUI({
          host:play,actorId,getState:()=>alchemy,getChapter:()=>chapter,getPosition:()=>player,
          isHost:()=>!session||snapshot?.host===actorId,isShared:()=>Boolean(session),
          getMembers:()=>activePlayers().map(p=>({id:p.id,name:p.alias||p.name||'Traveller'})),
          dispatch:dispatchAlchemy,
          gather:id=>{closeAlchemy();if(!recovering(id))interact('alchemy-'+id);},
          exportSave:()=>exportLabBook(alchemy,actorId,session),
          importSave:async text=>{
            const restored=await importLabBook(text,session);
            if(restored&&!session){alchemy=restored;autosave();desk?.update();}
          },
          travel:(id,page,details={})=>{
            const site=alchemyStop('alchemy-'+id);
            if(!site)return;
            closeAlchemy();walkTo(site.x,site.z,site.id);
            if(approach)arrival={page:page||site.page,context:{...details,site:id}};
          },
          close:closeAlchemy,sound:workshopSound.effect
        });
      }
      if(dead||ticket!==openTicket)return;
      play.setAttribute('data-alchemy-open','');
      desk.open(page,context);workshopSound.visit(context.site,page);
      refreshHud();
    }catch(error){
      if(!dead){deskLoad=null;closeAlchemy();toast('The alchemical journal could not open. Please try again.');console.error(error);}
    }
  }
  async function openBench(){
    if(benchLoading||dead)return;
    benchLoading=true;
    try{
      const {createPhysicalBench}=await import('./physical-bench.js');
      if(dead)return;
      if(!physical)physical=createPhysicalBench({
        mount:$('#play'),send,airReady,isSolo:()=>activePlayers().length<2,
        effect:id=>sound.effect(id),
        close:()=>{physical.hide();canvas.focus();},
        onFindTreadle:()=>{canvas.focus();walkToSite('bellows');}
      });
      stopWalking();folio.close();physical.show(chapter);
    }catch{physical?.hide();folio.openSite('still');toast('The close-up could not open. You can still blend using the folio.');}
    finally{benchLoading=false;}
  }
  const pocket=createPocketMap({hud,onFullMap:onMap});
  const folio=createChapter({
    onTrack:pocket.track,onWalk:visitQuestSite,onAlchemy:hasAlchemy?openAlchemy:null,
    mount:$('#chapter-root'),send,voice:caption,onGuide:toast,
    onBench:world.compatibility?null:openBench,onEffect:id=>sound.effect(id),enable3d:!world.compatibility
  });
  const controlsBlocked=()=>rhythm.active||desk?.isOpen||isModal()||folio.isOpen||physical?.isOpen||disconnected;
  const joystick=touchscreen?createTouchJoystick(hud,{isBlocked:controlsBlocked,onStart:clearRoute}):null;
  if(status){
    combat=createSparring({world,player,play,hud,status,session,restore:restore?.pack,clock:()=>Date.now()+clockOffset,
      send:action=>askRoom('combat',action),blocked:controlsBlocked,walkTo,direction:directionalInput,
      stopRoute:clearRoute,notify:toast,save:autosave,effect:id=>sound.effect(id)});
  }
  const inReach=site=>Math.hypot(site.x-player.x,site.z-player.z)<interactionRange;
  function interactionName(site){
    if(site.gather){
      if(recovering(site.site))return 'View samples';
      const required=toolFor[site.site];
      if(equipped()!==required)return 'Equip '+fieldTools[required].name;
      return (required==='pick'?'Mine ':'Gather ')+specimens[site.site].name.toLowerCase();
    }
    return site.site?site.name:site.id==='perfumer'?'Talk to Mara':'Inspect '+site.name.toLowerCase();
  }
  objectiveAction.addEventListener('click',()=>{
    if(controlsBlocked())return;
    const goal=pocket.questTarget();
    if(approach)stopWalking();
    else if(goal){
      if(!inReach(goal))visitQuestSite(goal.id);
      else if(!goal.wait)interact(goal.id);
    }
    refreshHud();
  },wiring);
  function projectInteraction(site,above=false){
    if(site.point)return screen.set(site.point.x,site.height+(above?.24:-.17),site.point.z).project(world.camera);
    const actor=folk[npcIds.indexOf(idsForSite[site.id])]?.root;
    if(actor){
      const {x,y,z}=actor.position;
      screen.set(x,y+(above?1.82:1),z);
    }else{
      const [x,y,z]=propAnchors[site.id];
      screen.set(x,y-(above?0:.52),z);
    }
    return screen.project(world.camera);
  }
  function hideInteraction(){
    interactionButton.hidden=true;
    interactionHighlight.set(null);
    delete canvas.dataset.actionTarget;
  }
  function updateInteractionPrompt(){
    const training=combat?.opportunity();
    const original=nearestSite(player);
    const site=training?{...training,id:'spar-'+training.type}:hasAlchemy?nearbyAlchemy(player,original,combat?.pack):original;
    if(!site||controlsBlocked()){
      hideInteraction();
      return;
    }
    const point=projectInteraction(site,true);
    const width=canvas.clientWidth,height=canvas.clientHeight;
    const x=(point.x+1)*width/2,top=(1-point.y)*height/2;
    if(point.z<-1||point.z>1||x<22||x>width-22||top<22||top>height-22){
      hideInteraction();
      return;
    }
    const centerY=(1-projectInteraction(site).y)*height/2;
    const targetChanged=interactionButton.dataset.site!==site.id;
    if(interactionButton.hidden||targetChanged)highlightStart=now;
    interactionButton.hidden=false;
    const pixelsPerMetre=width*world.camera.zoom/(world.camera.right-world.camera.left);
    const offset=Math.max(40,17+(propRadius[site.id]||.60)*pixelsPerMetre);
    // Centre long specimen labels above the prop, clear of the traveller.
    const buttonX=site.gather?Math.max(108,Math.min(width-108,x)):Math.max(training?76:22,x-offset-(training?29:0));
    const buttonY=site.gather?Math.max(34,top-1.45*pixelsPerMetre):x<offset+(training?84:16)?centerY+Math.max(28,(centerY-top)*2)/2+15:centerY;
    interactionButton.style.transform=`translate3d(${buttonX.toFixed(1)}px,${Math.min(height-22,buttonY).toFixed(1)}px,0) translate(-50%,-50%)`;
    const elapsed=Math.min(1,Math.max(0,(now-highlightStart)/950));
    const strength=reduceInteractionMotion.matches ? .30 : .26+.24*Math.sin(Math.PI*elapsed);
    interactionHighlight.set(training||site.site?null:site.id,folk[npcIds.indexOf(idsForSite[site.id])]?.root,strength);
    canvas.dataset.actionTarget=site.id;
    if(targetChanged||(site.gather&&interactionLabel.textContent!==interactionName(site))||(training&&interactionLabel.textContent!==training.name)){
      interactionButton.dataset.site=site.id;
      const name=training?.name||interactionName(site);
      const showLabel=Boolean(training||site.site);
      interactionButton.toggleAttribute('data-sparring',showLabel);
      interactionLabel.hidden=!showLabel;
      interactionLabel.textContent=showLabel?name:'';
      interactionButton.setAttribute('aria-label',name);
      interactionButton.title=name;
    }
  }
  function interact(siteId){
    stopWalking();
    if(controlsBlocked())return;
    const training=combat?.opportunity();
    if(training&&(!siteId||siteId==='spar-'+training.type)){combat.perform(training.type);return;}
    interacting=performance.now()+700;
    const original=nearestSite(player);
    const stop=hasAlchemy&&(alchemyStop(siteId)||(!siteId&&nearbyAlchemy(player,original,combat?.pack)));
    if(stop?.site&&inReach(stop)){
      if(stop.gather){gather(stop);return;}
      openAlchemy(stop.page,{site:stop.site});return;}
    const site=sites.find(s=>s.id===siteId)||original;
    if(site&&inReach(site)){player.facing=Math.atan2(site.x-player.x,site.z-player.z);folio.openSite(site.id);}
    else toast(chapter.started?'Step closer to interact.':'Choose Walk to Mara to find her.');
    refreshHud();
  }
  function walkTo(x,z,siteId=null,openGlassware=false){
    stopWalking();if(disconnected)return;
    if(siteId)pocket.track(siteId);
    route=pathTo(player.x,player.z,x,z);approach=siteId;openGlasswareOnArrival=openGlassware;
    if(!route.length){approach=null;toast('That spot is beyond the path. Try the street beside it.');}
  }
  function refreshHud(){
    const blocked=Boolean(controlsBlocked());
    pocket.update({chapter,player,party:activePlayers(),playerId:session?.id||'solo',now:Date.now()+clockOffset,
      blocked:blocked||combat?.hideMap});
    play.classList.toggle('folio-open',folio.isOpen);
    const trip=alchemyStop(approach);
    const goal=pocket.questTarget();
    const task=trip?'Walk to '+trip.name:goal?.task||objective(chapter);
    const label=trip?'Alchemical journal':chapter.complete?'Journey complete':'Next step';
    if(objectiveLabel.textContent!==label)objectiveLabel.textContent=label;
    if(objectiveText.textContent!==task)objectiveText.textContent=task;
    objectivePanel.dataset.target=goal?.id||'';
    const near=goal&&inReach(goal);
    const action=approach?'stop':near?'interact':'walk';
    objectiveAction.hidden=blocked||(!approach&&(!goal||(near&&goal.wait)));
    if(!objectiveAction.hidden){
      const mara=goal?.id==='perfumer';
      const label=approach?'Stop walking':near?(mara?'Talk':'Inspect'):(mara?'Walk to Mara':'Walk there');
      const name=action==='interact'?interactionName(sites.find(s=>s.id===goal.id)):label;
      if(objectiveAction.textContent!==label)objectiveAction.textContent=label;
      if(objectiveAction.getAttribute('aria-label')!==name)objectiveAction.setAttribute('aria-label',name);
      objectiveAction.dataset.action=action;
    }
    partyLabel.hidden=!session;
    partyLabel.textContent=session?(disconnected?'Connection interrupted':'Room '+session.code+' · '+activePlayers().length+'/4'):'';
    if(blocked)hideInteraction();
  }
  async function setRemote(id,p){
    const key=outfitKey(p.appearance);
    let entry=remotes.get(id);
    if(entry?.outfit===key)return;
    if(!entry){entry={actor:null,tools:createToolView(),x:p.x,z:p.z,facing:p.facing};remotes.set(id,entry);}
    entry.outfit=key;
    try{
      const actor=await actorFactory('traveller',p.slot,p.appearance);
      if(dead||remotes.get(id)!==entry||entry.outfit!==key){actor.dispose?.();return;}
      if(entry.actor){world.scene.remove(entry.actor.root);entry.actor.dispose?.();}
      entry.actor=actor;actor.root.position.set(p.x,world.groundAt(p.x,p.z),p.z);actor.root.rotation.y=p.facing;world.scene.add(actor.root);
    }catch{if(remotes.get(id)===entry&&entry.outfit===key)entry.outfit=null;}
  }
  function reconcile(next) {
    if(dead)return;
    const previous=chapter;snapshot=next;chapter=next.quest||chapter;
    clockOffset=next.time-Date.now();
    combat?.updateSnapshot(next);
    if(next.alchemy){alchemy=next.alchemy;desk?.update();refreshInventory();}
    if(previous.started&&!chapter.started){stopWalking();folio.close();}
    const me=next.players[session.id];
    if(me&&Math.hypot(me.x-player.x,me.z-player.z)>2){player.x=me.x;player.z=me.z;}
    for(const [id,p] of Object.entries(next.players))if(id!==session.id&&p.connected)setRemote(id,p);
    for(const [id,r] of remotes)if(!next.players[id]?.connected){
      r.tools.dispose();
      if(r.actor){world.scene.remove(r.actor.root);r.actor.dispose?.();}remotes.delete(id);
    }
    folderState();refreshHud();
  }
  if(session){
    for(const [id,p] of Object.entries(snapshot?.players||{}))if(id!==session.id&&p.connected)setRemote(id,p);
    unsub.push(session.on('state',reconcile),session.on('event',e=>{
      if(e.type==='chapter-result'||e.type==='combat-result'||e.type==='alchemy-result')requests.get(e.requestId)?.(e);
    }),session.on('correction',a=>{const goal=route.at(-1);player.x=a.x;player.z=a.z;route=goal?pathTo(a.x,a.z,goal.x,goal.z):[];if(!route.length)approach=null;}),
    session.on('notice',e=>{if(e.message){toast(e.message);if(folio.isOpen)folio.notify(e.message);}}),
    session.on('status',(s,why)=>{
      if(dead)return;
      disconnected=s!=='connected';
      if(disconnected)stopWalking();
      if(s==='connected')session.setAppearance?.(readOutfit());
      if(s==='reconnecting')toast('Connection interrupted. Reserving your place in the village…');
      if(s==='closed'||s==='disconnected'){closeAlchemy();physical?.hide();folio.close();onRoomEnd(why);}
      refreshHud();
    }));
    if(hasAlchemy)session.send('sync',{});
  }
  function keydown(e){
    // The native dialog handles Escape on its topmost leaf (exercise, contents, journal).
    if(desk?.isOpen)return;
    if(isModal())return;
    if(physical?.isOpen){if(e.code==='Escape'){e.preventDefault();physical.hide();canvas.focus();}return;}
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    if(folio.isOpen){
      if(e.code==='KeyC'&&!e.repeat&&hasAlchemy){e.preventDefault();openAlchemy();}
      else if(e.code==='Escape'||(e.code==='KeyJ'&&!e.repeat)){e.preventDefault();folio.close();canvas.focus();}
      return;
    }
    if(disconnected)return;
    if(rhythm.keydown(e)){e.preventDefault();return;}
    if(rhythm.active&&(controlKeys.has(e.code)||['KeyG','KeyI','KeyM','KeyJ'].includes(e.code)))rhythm.cancel();
    if(controlKeys.has(e.code)){e.preventDefault();keys.add(e.code);route=[];approach=null;return;}
    if(e.repeat)return;
    if(e.code==='KeyC'&&hasAlchemy){e.preventDefault();openAlchemy();return;}
    if(e.code==='KeyG'&&hasAlchemy){e.preventDefault();openAlchemy('gather',{site:lastGathered});return;}
    if(e.code==='KeyI'&&combat){e.preventDefault();onInventory();return;}
    if(combat?.engaged){
      const command={KeyF:'strike',Space:'dodge',KeyQ:'salve'}[e.code];
      if(command&&(e.code!=='Space'||!e.target.closest?.('button'))){e.preventDefault();combat.perform(command);return;}
    }
    if(e.code==='KeyE'){e.preventDefault();interact();}
    if(e.code==='KeyJ'){e.preventDefault();stopWalking();folio.openJournal();}
    if(e.code==='KeyM'){e.preventDefault();onMap();}
    if(e.code==='Escape'){e.preventDefault();onSettings();}
  }
  window.addEventListener('keydown',keydown,wiring);
  window.addEventListener('keyup',e=>keys.delete(e.code),wiring);
  window.addEventListener('blur',stopWalking,wiring);
  window.addEventListener('pagehide',autosave,wiring);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopWalking();autosave();}},wiring);
  const interactableSites=hasAlchemy?[...sites,...alchemyStops.filter(s=>s.site!=='cache')]:sites;
  canvas.addEventListener('pointerdown',event=>{
    if(controlsBlocked()||event.button!==0||(event.pointerType==='touch'&&!event.isPrimary))return;
    canvas.focus();
    const rect=canvas.getBoundingClientRect(),px=event.clientX-rect.left,py=event.clientY-rect.top;
    let intended=null,min=24;
    for(const site of interactableSites){
      const point=projectInteraction(site);
      const d=Math.hypot((point.x*.5+.5)*rect.width-px,(.5-point.y*.5)*rect.height-py);
      if(d<min){min=d;intended=site;}
    }
    if(intended){if(Math.hypot(intended.x-player.x,intended.z-player.z)<2.1)interact(intended.id);
      else walkTo(intended.x,intended.z,intended.id);return;}
    const hit=world.screenToGround(event.clientX,event.clientY);
    if(hit&&!combat?.atEnemy(hit))walkTo(hit.x,hit.z);
  },wiring);
  const pressed=(...codes)=>codes.some(c=>keys.has(c));
  function directionalInput(){
    let dx=0,dz=0,effort=1;
    let horizontal=Number(pressed('KeyD','ArrowRight'))-Number(pressed('KeyA','ArrowLeft'));
    let vertical=Number(pressed('KeyW','ArrowUp'))-Number(pressed('KeyS','ArrowDown'));
    if(!horizontal&&!vertical&&joystick){
      horizontal=joystick.x;vertical=-joystick.y;
      effort=Math.min(1,Math.hypot(horizontal,vertical));
    }
    if(horizontal||vertical){
      world.camera.getWorldDirection(facingForward);facingForward.y=0;facingForward.normalize();
      dx=vertical*facingForward.x-horizontal*facingForward.z;dz=vertical*facingForward.z+horizontal*facingForward.x;
    }
    return {dx,dz,effort};
  }
  function movement(dt) {
    let {dx,dz,effort}=directionalInput();
    const dodging=combat?.dash;
    if(dodging){dx=dodging.x;dz=dodging.z;effort=1;}
    else if(!dx&&!dz&&route.length){
      effort=1;
      // Do not cut the corner at a wall. Only the final destination
      // has room for the usual 10 cm stopping tolerance.
      while(route.length && Math.hypot(route[0].x-player.x,route[0].z-player.z)<=(route.length>1 ? .001 : .1))route.shift();
      if(approach){
        const site=alchemyStop(approach)||sites.find(s=>s.id===approach);
        if(Math.hypot(site.x-player.x,site.z-player.z)<.7){
          if(site.gather)stopWalking();
          else if(site.site){const next=arrival;openAlchemy(next?.page||site.page,next?.context||{site:site.site});}
          else if(pocket.current()?.id===approach&&pocket.current().wait)stopWalking();
          else if(openGlasswareOnArrival){stopWalking();openBench();}
          else interact(approach);
          return;
        }
      }
      if(route.length){dx=route[0].x-player.x;dz=route[0].z-player.z;}
    }
    const length=Math.hypot(dx,dz),mode=dodging||pressed('ShiftLeft','ShiftRight')?'run':'walk';
    const previousX=player.x,previousZ=player.z;
    if(length>.001){
      const dist=Math.min(effort*pace[mode]*dt,route.length?length:Infinity);
      const x=player.x+dx/length*dist,z=player.z+dz/length*dist;
      if(clearSegment(player.x,player.z,x,z)){player.x=x;player.z=z;}
      else if(clearSegment(player.x,player.z,x,player.z))player.x=x;
      else if(clearSegment(player.x,player.z,player.x,z))player.z=z;
    }
    const advanceX=player.x-previousX,advanceZ=player.z-previousZ;
    const distance=Math.hypot(advanceX,advanceZ);
    if(distance>.0001){
      player.facing+=shortestAngle(player.facing,Math.atan2(advanceX,advanceZ))*(1-Math.exp(-dt*19));
      player.animation=mode;
    }else player.animation=now<interacting?'interact':'idle';
    return distance;
  }
  function frame(time){
    if(dead)return;raf=requestAnimationFrame(frame);now=time;
    const wallDt=lastTime?(time-lastTime)/1000:.016;
    frameTimes.push(time);
    while(frameTimes.length>2 && frameTimes[0]<time-6000)frameTimes.shift();
    const dt=Math.min(wallDt,.22);lastTime=time;elapsed+=dt;
    if(wallDt>.055)lowFrames++;
    if(++frameWindow>=48){
      const scale=world.renderer.getPixelRatio();
      if(lowFrames>30 && scale>.66)world.renderer.setPixelRatio(Math.max(.66,scale*.82));
      frameWindow=0;lowFrames=0;
    }
    let distance=0;
    if(!controlsBlocked())distance=movement(dt)||0;
    else{joystick?.reset();player.animation=now<interacting?'interact':'idle';}
    rhythm.tick();
    // Bring the working hand and sample into view without changing the map bearing.
    const camera=world.camera,zoom=rhythm.active&&!reduceInteractionMotion.matches?2:1;
    if(camera.zoom!==zoom){
      camera.zoom=Math.abs(zoom-camera.zoom)<.002?zoom:camera.zoom+(zoom-camera.zoom)*(1-Math.exp(-dt*8));
      camera.updateProjectionMatrix();
    }
    combat?.tick(dt);
    hero.root.position.set(player.x,world.groundAt(player.x,player.z),player.z);hero.root.rotation.y=combat?.facingFor()??player.facing;
    const footfalls=hero.update(dt,player.animation,distance,undefined,combat?.pose());
    toolView.update(hero,combat?.engaged?null:equipped(),rhythm.progress);
    if(footfalls){
      const surface=player.x>5&&player.z<-3?'grass':player.x<-5&&player.z<-5?'wood':'stone';
      sound.step(surface);
    }
    for(let i=0;i<folk.length;i++){
      const pose=npcAt(npcIds[i],(Date.now()+clockOffset)/1000);
      const listening=folio.isOpen && Math.hypot(player.x-pose.x,player.z-pose.z)<2.9;
      const heading=listening?Math.atan2(player.x-pose.x,player.z-pose.z):pose.heading;
      const a=folk[i],travel=Math.hypot(pose.x-a.root.position.x,pose.z-a.root.position.z);
      a.root.position.set(pose.x,world.groundAt(pose.x,pose.z),pose.z);
      a.root.rotation.y+=shortestAngle(a.root.rotation.y,heading)*(1-Math.exp(-dt*5));
      const walking=travel>.0001&&travel<.75;
      a.update(dt,walking?'walk':listening?'interact':'idle',walking?travel:0);
    }
    for(const [id,entry] of remotes){
      const p=snapshot?.players[id],a=entry.actor;if(!a||!p)continue;
      const blend=1-Math.exp(-dt*14);
      const dx=(p.x-entry.x)*blend,dz=(p.z-entry.z)*blend;
      entry.x+=dx;entry.z+=dz;entry.facing+=shortestAngle(entry.facing,p.facing)*blend;
      const distance=Math.hypot(dx,dz);
      if(gaits[p.animation])entry.motion=p.animation;
      const moving=distance>.002;
      const animation=moving?(entry.motion||'walk'):p.animation==='interact'?'interact':'idle';
      a.root.position.set(entry.x,world.groundAt(entry.x,entry.z),entry.z);a.root.rotation.y=combat?.facingFor(id)??entry.facing;
      a.update(dt,animation,moving?distance:0,undefined,combat?.pose(id));
      entry.tools.update(a,combat&&playerInBout(combat.state,id)?null:equipped(id),null);
    }
    if(session && now>networkTime&&!disconnected){
      const signature=[player.x,player.z,player.facing,player.animation].join(':');
      if(signature!==lastPacket){session.move(player);lastPacket=signature;}
      networkTime=now+90;
    }
    if(now>hudTime){folderState();refreshHud();sound.update(player,chapter,Boolean(desk?.isOpen&&Math.hypot(player.x+13,player.z-7.4)<2.35));hudTime=now+130;}
    if(!session&&now>saveTime){autosave();saveTime=now+1800;}
    if(!desk?.isOpen&&!physical?.isOpen&&!folio.hasLiveScene){
      guildLandmarks?.update?.(dt,player);
      world.update(dt,elapsed,player,chapter);
      updateInteractionPrompt();
      residents.update(dt,session?(Date.now()+clockOffset)/1000:elapsed,player,
        controlsBlocked()||combat?.engaged||!$('#caption').hidden,reduceInteractionMotion.matches);
      world.render();pocket.frame(player,world.camera,dt);
    }
  }
  let lastPacket='';
  // The opening render can reach the screen before the first animation tick.
  // Restore the traveller and the cast on their actual surfaces, not at (0,0).
  hero.root.position.set(player.x,world.groundAt(player.x,player.z),player.z);
  hero.root.rotation.y=player.facing;
  toolView.update(hero,combat?.engaged?null:equipped(),null);
  const startTime=(Date.now()+clockOffset)/1000;
  for(let i=0;i<folk.length;i++){
    const {x,z,heading}=npcAt(npcIds[i],startTime);
    folk[i].root.position.set(x,world.groundAt(x,z),z);
    folk[i].root.rotation.y=heading;
    folk[i].update(0,'idle',0);
  }
  world.update(0,0,player,chapter);
  world.render();
  folderState();refreshHud();raf=requestAnimationFrame(frame);
  if(!chapter.started&&!openingShown&&!restore)caption('intro',voices.intro);
  return {folio,player,session,combat,interact,hasAlchemy,openAlchemy,closeAlchemy,trackedDestination:pocket.current,walkTo,stopWalking,setVolumes:v=>sound.volumes(v),
    fieldInventory,
    onFieldInventory(fn){inventoryListeners.add(fn);return ()=>inventoryListeners.delete(fn);},
    equipTool:tool=>dispatchAlchemy({type:'equip-tool',tool}),
    setTouchControls:visible=>{play.dataset.touchGuide=String(visible);joystick?.setVisible(visible);},
    performanceStats(){
      const sampled=frameTimes.at(-1)-frameTimes[0];
      return {fps:sampled>0?Math.round((frameTimes.length-1)*1000/sampled):null,
        width:canvas.width,height:canvas.height,heap:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null};
    },
    exportSave:()=>({chapter,player:{...player},pack:combat?.pack,alchemy:alchemy&&soloAlchemyCopy(alchemy,actorId)}),
    reset(){stopWalking();chapter=initialChapter();combat?.reset();Object.assign(player,spawn,{facing:Math.PI});folio.close();folderState();refreshHud();autosave();caption('intro',voices.intro);},
    dispose(){
      autosave();dead=true;cancelAnimationFrame(raf);clearTimeout(subTimer);lifecycle.abort();unsub.forEach(f=>f());for(const resolve of requests.values())resolve({ok:false,reason:'The room has closed.'});
      delete play.dataset.touchGuide;
      residents.dispose();workshopSound.stop();desk?.dispose();play.removeAttribute('data-alchemy-open');guildLandmarks?.dispose();
      rhythm.dispose();toolView.dispose();for(const r of remotes.values())r.tools.dispose();
      inventoryListeners.clear();
      combat?.dispose();status?.dispose();hideInteraction();interactionHighlight.dispose();pocket.dispose();joystick?.dispose();physical?.dispose();sound.dispose();folio.dispose();for(const a of [hero,...folk,...[...remotes.values()].map(e=>e.actor)].filter(Boolean)){world.scene.remove(a.root);a.dispose?.();}world.dispose();$('#caption').hidden=true;$('#toasts').textContent='';
    }
  };
}
