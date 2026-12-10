import './wardrobe.css';
import {createPreview} from './wardrobe-preview.js';
import {getWardrobeItem} from './wardrobe-items.js';
import {readOutfit,wearOutfit} from './wardrobe-state.js';
import {APPEARANCE_OPTIONS} from '../shared/appearance.js';
export {readOutfit};

const choices={
  wayfarer:['Wayfarer','A former ribbon merchant with a nose for citrus.'],
  archivist:['Archivist','A keeper of ledgers, searching for a missing fragrance.'],
  boatwright:['Boatwright','A river hand who knows each timber by its scent.'],
  petrol:['Petrol','Deep teal wool with a leather toggle.'],madder:['Madder','Rust-red wool with a rolled edge.'],lichen:['Lichen','Olive wool with a standing collar.'],
  field:['Field hat','A soft felt brim with a leaf in the band.'],cap:['Work cap','Dyed wool and a short leather peak.'],bare:['Bareheaded','Leave your traveller’s hair uncovered.'],
  vials:['Sample case','Three stoppered vials in a leather satchel.'],folio:['Field book','A leather-bound notebook worn at the hip.'],roll:['Map roll','A canvas-wrapped survey map carried on the back.']
};
const groups={
  character:{label:'Traveller',title:'Choose a traveller'},coat:{label:'Mantle',title:'Mantle dyes'},
  hat:{label:'Headwear',title:'Headwear'},kit:{label:'Kit',title:'Field equipment'}
};
const shapes={
 close:'<path d="m14.5 5-7 7 7 7M8 12h13"/>',undo:'<path d="M9 4 4 9l5 5M5 9h9a6 6 0 0 1 0 12"/>',
 zoom:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M8 10.5h5m-2.5-2.5v5"/>',
 check:'<path d="m4.5 12 5 5 10-11"/>',character:'<circle cx="12" cy="8" r="3.3"/><path d="M5 20v-2.2a7 7 0 0 1 14 0V20"/>',
 coat:'<path d="m8 4 4 1 4-1 6 15-7-2-3 2-3-2-7 2 6-15Zm0 0 4 6 4-6"/>',
 hat:'<path d="m6.4 13.8 2.2-8 3.4 1.1 3.4-1.1 2.2 8M2 15.5c4-2.7 16-2.7 20 0-2.9 3.6-17.1 3.6-20 0Z"/>',
 kit:'<rect x="3" y="8" width="18" height="12" rx="3"/><path d="M8 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13a24 24 0 0 0 18 0m-9 0v3"/>',
 rotate:'<path d="m18.7 7.2 1.8 3.2 1.6-3.4M20 10C18.9 5.1 9.4 4.3 4.6 8.6m.8 8.3-1.8-3.2L2 17m2-2.9c1.1 4.9 10.6 5.7 15.4 1.4"/>',
 left:'<path d="m12 6-6.5 6 6.5 6M6 12h13"/>',right:'<path d="m12 6 6.5 6-6.5 6m6-6H5"/>',
 walk:'<circle cx="14.4" cy="4.3" r="1.5"/><path d="m6 12 4-2.7L13 7l3 5 3.5 1.3M12.3 8.6l-2.2 6.3 4.3 2.6 1 4.1m-5.3-6.7-3 5.7"/>',
 hand:'<path d="M8 12V7a1.5 1.5 0 0 1 3 0v4-6a1.5 1.5 0 0 1 3 0v6-4a1.5 1.5 0 0 1 3 0v5-2a1.5 1.5 0 0 1 3 0v4c0 4-2 6-6 6-2.5 0-4.1-.9-5.4-2.4L4.3 13a1.5 1.5 0 0 1 2-2.1L8 12Z"/>'
};
function icon(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[name]+'</svg>';}
function summary(value){return choices[value.character][0]+' wearing '+choices[value.coat][0]+' wool, '+choices[value.hat][0].toLowerCase()+' and '+choices[value.kit][0].toLowerCase()+'.';}

let current=null;
export function openWardrobe({onApply,onClose}={}){
  if(current?.dialog.open)return current;
  const origin=document.activeElement,outfit=readOutfit(),history=[];
  const dialog=document.createElement('dialog');dialog.className='wardrobe-dialog';dialog.setAttribute('aria-labelledby','wardrobe-title');
  dialog.innerHTML=`<header class="w-head"><button class="w-icon w-close" type="button" aria-label="Close wardrobe" title="Close wardrobe">${icon('close')}</button><h2 id="wardrobe-title">Fitting room</h2><div class="w-primary-actions"><button class="w-icon w-undo" disabled type="button" title="Undo last change" aria-label="Undo last change">${icon('undo')}</button><button class="w-wear game-button game-button--secondary" type="button">${icon('check')} <span>Wear this outfit</span></button></div></header>
  <main class="w-layout"><section class="w-stage" aria-label="Character fitting area"><div class="w-room"><div class="w-shadow"></div><div class="w-set" role="img"></div></div>
  <div class="w-nameplate"><h3></h3><p></p></div><div class="w-hit-label" aria-hidden="true" hidden></div>
  <div class="w-stage-tools"><button class="w-icon w-zoom" type="button" aria-pressed="false" aria-label="Inspect outfit" title="Inspect outfit">${icon('zoom')}</button><div class="w-camera-tools" aria-label="Character rotation"><button class="w-icon" type="button" data-turn="-1" aria-label="Turn character left">${icon('left')}</button><span>${icon('rotate')}</span><button class="w-icon" type="button" data-turn="1" aria-label="Turn character right">${icon('right')}</button></div><button class="w-stride game-button game-button--secondary" aria-pressed="false" type="button">${icon('walk')} <span>Walk</span></button></div>
  <span class="w-drop-label" hidden>Drop to wear</span></section>
  <section class="w-shelf" aria-label="Outfit pieces"><div class="w-shelf-top"><h3>Wardrobe</h3><p>Drag a piece onto your traveller, or tap to try it on.</p></div>
  <div class="w-tabs" role="tablist" aria-label="Outfit category"></div>
  <div class="w-panel" role="tabpanel"><h4></h4><div class="w-options" role="radiogroup"></div></div>
  <p class="w-hint">${icon('hand')}<span>Drag the traveller to turn. Tap a garment to edit it.</span></p></section></main>
  <span class="w-sr" role="status" aria-live="polite"></span>`;
  document.body.append(dialog);
  const get=s=>dialog.querySelector(s),stage=get('.w-stage'),mount=get('.w-set'),options=get('.w-options'),panel=get('.w-panel'),tabs=get('.w-tabs'),tip=get('.w-hit-label'),drop=get('.w-drop-label');
  const status=get('[role=status]'),undo=get('.w-undo'),walk=get('.w-stride');
  let active='character',rotation=null,drag=null,ghost=null,ignoreClick=false,announcement=0;
  let zoom=1,pinch=null;const contacts=new Map();
  const view=createPreview(mount,{onError(){announce('The traveller could not be displayed.');},onReady(value){mount.setAttribute('aria-label',summary(value));}});
  function announce(message){clearTimeout(announcement);status.textContent=message;announcement=setTimeout(()=>{status.textContent='';},2400);}
  function update(){
    get('.w-nameplate h3').textContent=choices[outfit.character][0];get('.w-nameplate p').textContent=choices[outfit.character][1];undo.disabled=!history.length;
    for(const input of options.querySelectorAll('input')){
      input.checked=input.value===outfit[active];
      const img=input.closest('.w-item').querySelector('img');
      const url=getWardrobeItem(input.value,outfit);if(img.getAttribute('src')!==url)img.src=url;
    }
    view.set({...outfit});
  }
  function select(id,value){
    if(!APPEARANCE_OPTIONS[id]?.includes(value)||outfit[id]===value)return;
    history.push({...outfit});if(history.length>32)history.shift();
    outfit[id]=value;update();announce(choices[value][0]+' selected.');
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches)mount.animate([{filter:'brightness(1.12)'},{filter:'brightness(1)'}],{duration:280});
  }
  function goBack(){if(!history.length)return;Object.assign(outfit,history.pop());update();announce('Previous outfit restored.');}
  undo.onclick=goBack;
  function showCategory(id,focus=false){
    if(!(id in groups))return;
    active=id;get('.w-room').style.transformOrigin='50% '+({character:48,hat:34,coat:53,kit:60}[id])+'%';
    for(const tab of tabs.children){const on=tab.dataset.category===id;tab.setAttribute('aria-selected',String(on));tab.tabIndex=on?0:-1;}
    panel.setAttribute('aria-labelledby','w-tab-'+id);get('.w-panel h4').textContent=groups[id].title;options.setAttribute('aria-label',groups[id].title);options.replaceChildren();
    for(const value of APPEARANCE_OPTIONS[id]){
      const label=document.createElement('label'),input=document.createElement('input'),art=document.createElement('span'),img=document.createElement('img'),copy=document.createElement('span'),name=document.createElement('strong'),desc=document.createElement('small'),mark=document.createElement('i');
      label.className='w-item';label.dataset.value=value;
      input.type='radio';input.name=id;input.value=value;input.setAttribute('aria-label',choices[value][0]);input.checked=value===outfit[id];
      art.className='w-item-art';img.src=getWardrobeItem(value,outfit);img.alt='';img.draggable=false;art.append(img);
      copy.className='w-item-copy';name.textContent=choices[value][0];desc.textContent=choices[value][1];copy.append(name,desc);
      mark.className='w-item-check';mark.innerHTML=icon('check');mark.setAttribute('aria-hidden','true');label.append(input,art,copy,mark);
      input.onchange=()=>{if(input.checked)select(id,value);};options.append(label);
    }
    if(focus)tabs.querySelector('[aria-selected=true]').focus({preventScroll:true});
  }
  for(const [id,group] of Object.entries(groups)){
    const tab=document.createElement('button');tab.type='button';tab.id='w-tab-'+id;tab.dataset.category=id;tab.className='w-tab';tab.setAttribute('role','tab');tab.setAttribute('aria-controls','w-panel');
    tab.innerHTML=icon(id)+'<span>'+group.label+'</span>';tab.onclick=()=>showCategory(id);tabs.append(tab);
  }
  panel.id='w-panel';
  tabs.addEventListener('keydown',event=>{
    const keys=Object.keys(groups),i=keys.indexOf(active);
    const next={ArrowRight:(i+1)%keys.length,ArrowLeft:(i+keys.length-1)%keys.length,Home:0,End:keys.length-1}[event.key];
    if(next===undefined)return;event.preventDefault();showCategory(keys[next],true);
  });
  function tipAt(e,group){
    if(!group||e.pointerType==='touch'){tip.hidden=true;return;}
    const r=stage.getBoundingClientRect();tip.textContent='Edit '+groups[group].label.toLowerCase();tip.hidden=false;
    tip.style.left=Math.min(r.width-tip.offsetWidth-8,Math.max(5,e.clientX-r.left+14))+'px';tip.style.top=Math.max(6,e.clientY-r.top-30)+'px';
  }
  function setZoom(value){
    zoom=Math.max(1,Math.min(1.60,value));get('.w-room').style.setProperty('--w-zoom',zoom);
    const button=get('.w-zoom');button.setAttribute('aria-pressed',String(zoom>1.01));
    const label=zoom>1.01?'Show full figure':'Inspect outfit';button.setAttribute('aria-label',label);button.title=label;
  }
  get('.w-zoom').onclick=()=>setZoom(zoom>1.01?1:1.53);
  stage.addEventListener('wheel',e=>{if(e.ctrlKey||!e.deltaY)return;e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.0015));},{passive:false});
  function separation(){const [a,b]=contacts.values();return Math.hypot(a.x-b.x,a.y-b.y);}
  stage.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.target.closest('button,.w-stage-tools'))return;
    if(e.pointerType==='touch'){
      contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(contacts.size===2){
        stage.setPointerCapture(e.pointerId);pinch={start:Math.max(4,separation()),zoom};
        rotation=null;view.grip(false);stage.classList.remove('w-turning');tip.hidden=true;return;
      }
    }
    if(!e.isPrimary)return;
    rotation={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,started:false};stage.setPointerCapture(e.pointerId);tip.hidden=true;
  });
  stage.addEventListener('pointermove',e=>{
    if(contacts.has(e.pointerId))contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch&&contacts.size===2){setZoom(pinch.zoom*separation()/pinch.start);return;}
    if(!rotation||rotation.id!==e.pointerId){if(!drag)tipAt(e,view.hit(e.clientX,e.clientY));return;}
    if(!rotation.started&&Math.hypot(e.clientX-rotation.x,e.clientY-rotation.y)>5){rotation.started=true;view.grip(true);stage.classList.add('w-turning');}
    if(rotation.started){view.turn(-(e.clientX-rotation.lastX)*Math.PI*2/Math.max(250,mount.clientWidth));rotation.lastX=e.clientX;}
  });
  function finishTurn(e,cancel){
    contacts.delete(e.pointerId);if(contacts.size<2)pinch=null;
    if(rotation?.id!==e.pointerId)return;
    const tapped=!cancel&&!rotation.started,group=tapped&&view.hit(e.clientX,e.clientY);
    rotation=null;view.grip(false);stage.classList.remove('w-turning');if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);
    if(group){showCategory(group);announce(groups[group].title);}
  }
  stage.addEventListener('pointerup',e=>finishTurn(e,false));stage.addEventListener('pointercancel',e=>finishTurn(e,true));
  stage.addEventListener('lostpointercapture',e=>finishTurn(e,true));stage.addEventListener('pointerleave',()=>tip.hidden=true);
  function startDrag(e){
    const item=e.target.closest('.w-item');
    if(!item||!e.isPrimary||e.button!==0)return;
    drag={id:e.pointerId,field:active,value:item.dataset.value,startX:e.clientX,startY:e.clientY,item,started:false};
    // Capture on the original label so a short tap still reaches its native radio input.
    item.setPointerCapture(e.pointerId);
  }
  function moveDrag(e){
    if(!drag||drag.id!==e.pointerId)return;
    if(!drag.started&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>7){
      drag.started=true;tip.hidden=true;
      ghost=document.createElement('div');ghost.className='w-ghost';const im=document.createElement('img');im.src=getWardrobeItem(drag.value,outfit);im.alt='';ghost.append(im);dialog.append(ghost);
      drag.item.classList.add('w-lifted');stage.classList.add('w-receiving');
    }
    if(!drag.started)return;
    e.preventDefault();ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';
    const over=!!view.near(e.clientX,e.clientY);stage.classList.toggle('w-over',over);drop.hidden=!over;
  }
  function finishDrag(e,cancel=false){
    if(!drag||drag.id!==e.pointerId)return;
    const gesture=drag;drag=null;gesture.item.classList.remove('w-lifted');
    if(gesture.item.hasPointerCapture(e.pointerId))gesture.item.releasePointerCapture(e.pointerId);
    if(gesture.started){
      ignoreClick=true;setTimeout(()=>{ignoreClick=false;},0);
      if(!cancel&&view.near(e.clientX,e.clientY)){select(gesture.field,gesture.value);}
      else if(!cancel)announce('Item returned to the wardrobe.');
    }
    ghost?.remove();ghost=null;drop.hidden=true;stage.classList.remove('w-receiving','w-over');
  }
  options.addEventListener('pointerdown',startDrag);options.addEventListener('pointermove',moveDrag);
  options.addEventListener('pointerup',e=>finishDrag(e));options.addEventListener('pointercancel',e=>finishDrag(e,true));
  options.addEventListener('lostpointercapture',e=>finishDrag(e,true));
  options.addEventListener('click',e=>{if(ignoreClick){e.preventDefault();e.stopPropagation();}},true);
  for(const b of dialog.querySelectorAll('[data-turn]'))b.onclick=()=>view.turn(Number(b.dataset.turn)*Math.PI/3);
  walk.onclick=()=>{const on=view.stride();walk.setAttribute('aria-pressed',String(on));walk.querySelector('span').textContent=on?'Stand':'Walk';};
  dialog.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();goBack();}});
  const close=()=>{if(dialog.open)dialog.close();};
  get('.w-close').onclick=close;get('.w-wear').onclick=()=>{const saved=wearOutfit(outfit);close();onApply?.(saved);};
  dialog.addEventListener('close',()=>{clearTimeout(announcement);view.dispose();dialog.remove();current=null;if(origin?.isConnected)origin.focus({preventScroll:true});onClose?.();},{once:true});
  showCategory(active);update();dialog.showModal();get('.w-close').focus({preventScroll:true});current={dialog,close};return current;
}
