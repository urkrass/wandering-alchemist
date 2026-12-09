import './wardrobe.css';
import {newActor} from './presentation.js';
import {characterFrame} from './wardrobe-raster.js';
import {readOutfit,wearOutfit} from './wardrobe-state.js';
import {APPEARANCE_OPTIONS} from '../shared/appearance.js';
export {readOutfit};

const choices={
  wayfarer:['Wayfarer','Once a ribbon merchant, now a collector of scents.'],
  archivist:['Archivist','A keeper of ledgers with a nose for missing pages.'],
  boatwright:['Boatwright','A river hand who knows every timber by its smell.'],
  petrol:['Petrol','Deep blue-green wool'],madder:['Madder','Madder-red wool'],lichen:['Lichen','Olive-green wool'],
  field:['Field hat','Wide-brimmed felt with a hatband'],cap:['Work cap','Dyed wool and leather peak'],bare:['Bareheaded','Hair uncovered'],
  vials:['Sample case','Three stoppered vials in a leather case'],folio:['Field book','A brass-clasped notebook'],roll:['Map roll','A strapped surveyor’s roll']
};
const tools={
 field:'<path d="M6 18q1-4 5-4l2-7q3-3 6 0l2 7q5 1 6 4-9 5-21 0Zm5-4q5 2 10 0"/>',
 cap:'<path d="M4 17q1-8 9-9 9-2 11 8l5 3q-8 2-11-1-8 2-14-1Zm2-1q8 3 17 0m-9-8q-4 4-4 8"/>',
 bare:'<path d="M10 22q-3-2-2-7-2 0-2-4 0-5 6-6 5-3 10 1 4 2 3 6l-2 3-1 5-3 2m-9-8 2-4q5 3 11 1"/>',
 vials:'<path d="m6 12 19-1 2 13-20 1-1-13Zm1 6 20-1M8 12V8l2-2V3h4v3l2 2v4m1-1V7l2-2V2h4v3l2 2v4"/>',
 folio:'<path d="m6 6 16-3 4 20-16 3-4-20Zm3 0 4 19m2-18 8-2m-5 10 6-1m-4-1 1 3"/>',
 roll:'<path d="m6 19 14-15q4-2 6 2l1 3-14 16q-2 2-6-1-3-3-1-5Zm14-15q-2 3 6 6M9 16q3 4 7 6m-2-12q2 4 7 6"/>'
};
function inkIcon(id){return '<svg viewBox="0 0 32 28" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+tools[id]+'</svg>';}
function preview(mount,onError){
  const canvas=document.createElement('canvas');canvas.className='w-figure';canvas.setAttribute('aria-hidden','true');mount.append(canvas);
  const ctx=canvas.getContext('2d');let actor,disposed=false,generation=0,frame=0,angle=.36,target=.36,last=0,walk=false;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function tick(t){
    if(disposed)return;
    frame=requestAnimationFrame(tick);if(!actor||t-last<(reduced?120:66))return;
    const dt=Math.min(.16,(t-last)*.001);last=t;
    angle+=(target-angle)*(1-Math.exp(-dt*10));
    actor.update(reduced?0:dt,walk?'walk':'idle');
    const size=Math.min(480,Math.max(180,Math.round(canvas.clientWidth*Math.min(1.5,devicePixelRatio||1))));
    if(canvas.width!==size)canvas.width=canvas.height=size;
    const sprite=characterFrame(actor.root,{size,angle,pitch:.215,span:2.18,center:.842});
    ctx.clearRect(0,0,size,size);ctx.drawImage(sprite,0,0);
  }
  frame=requestAnimationFrame(tick);
  return {
    async set(value){const ticket=++generation;try{
      const fresh=await newActor('traveller',0,value);
      if(disposed||ticket!==generation){fresh.dispose();return;}
      actor?.dispose();actor=fresh;
      mount.dataset.ready='true';mount.parentElement.dataset.ready='true';mount.setAttribute('aria-label',choices[value.character][0]+' wearing '+choices[value.coat][0]+' wool, '+choices[value.hat][0].toLowerCase()+' and '+choices[value.kit][0].toLowerCase()+'.');
    }catch{if(!disposed&&ticket===generation)onError();}},
    turn(direction){target+=direction*Math.PI*.34;if(reduced)angle=target;},
    stride(){walk=!walk;return walk;},
    dispose(){disposed=true;generation++;cancelAnimationFrame(frame);actor?.dispose();}
  };
}
let current=null;
export function openWardrobe({onApply,onClose}={}){
  if(current?.dialog.open)return current;
  const initial=document.activeElement,dialog=document.createElement('dialog');dialog.className='wardrobe-dialog';dialog.setAttribute('aria-labelledby','wardrobe-title');
  dialog.innerHTML=`<div class="w-head"><div><p class="w-kicker">The Wandering Alchemist</p><h2 id="wardrobe-title">Traveller’s wardrobe</h2></div><button class="w-close" type="button" aria-label="Close wardrobe">×</button></div>
    <div class="w-main"><div class="w-stage"><div class="w-room"><div class="w-set" role="img"><span class="w-foot-shadow"></span></div></div><div class="w-turn"><button type="button" data-turn="-1" aria-label="Turn character left">↶</button><button type="button" class="w-stride" aria-pressed="false">Walk</button><button type="button" data-turn="1" aria-label="Turn character right">↷</button></div></div>
    <form class="w-options"><fieldset data-field="character"><legend>Choose a traveller</legend><div></div><p class="w-story"></p></fieldset><fieldset data-field="coat"><legend>Mantle dye</legend><div></div></fieldset><fieldset data-field="hat"><legend>Headwear</legend><div></div></fieldset><fieldset data-field="kit"><legend>Field equipment</legend><div></div></fieldset></form></div>
    <footer class="w-foot"><span class="w-note" aria-live="polite">Outfit for solo and shared journeys</span><button class="w-wear" type="button">Wear this outfit <span aria-hidden="true">→</span></button></footer>`;
  document.body.append(dialog);
  const choose=readOutfit(),room=dialog.querySelector('.w-set');
  const view=preview(room,()=>{dialog.querySelector('.w-note').textContent='Could not display the character preview.';});
  function describe(){dialog.querySelector('.w-story').textContent=choices[choose.character][1];}
  for(const fieldset of dialog.querySelectorAll('fieldset')){
    const id=fieldset.dataset.field,row=fieldset.querySelector('div');
    for(const value of APPEARANCE_OPTIONS[id]){
      const label=document.createElement('label'),input=document.createElement('input'),face=document.createElement('span'),word=document.createElement('span');
      input.type='radio';input.name=id;input.value=value;input.checked=choose[id]===value;
      face.className='w-option';word.textContent=choices[value][0];
      if(id==='coat'){const swatch=document.createElement('i');swatch.className='w-cloth w-'+value;swatch.setAttribute('aria-hidden','true');face.append(swatch);}
      if(id==='hat'||id==='kit')face.innerHTML=inkIcon(value);
      if(id==='character'){const tip=document.createElement('i');tip.className='w-selectmark';tip.setAttribute('aria-hidden','true');face.append(tip);}
      face.append(word);label.title=choices[value][1];label.append(input,face);row.append(label);
      input.onchange=()=>{if(input.checked){choose[id]=value;describe();view.set({...choose});}};
    }
  }
  describe();view.set(choose);
  for(const b of dialog.querySelectorAll('[data-turn]'))b.onclick=()=>view.turn(Number(b.dataset.turn));
  const walk=dialog.querySelector('.w-stride');walk.onclick=()=>{const selected=view.stride();walk.setAttribute('aria-pressed',String(selected));walk.textContent=selected?'Stand':'Walk';};
  const close=()=>{if(dialog.open)dialog.close();};
  dialog.querySelector('.w-close').onclick=close;
  dialog.querySelector('.w-wear').onclick=()=>{const saved=wearOutfit(choose);close();onApply?.(saved);};
  dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();});
  dialog.addEventListener('close',()=>{view.dispose();dialog.remove();current=null;if(initial?.isConnected)initial.focus({preventScroll:true});onClose?.();},{once:true});
  dialog.showModal();dialog.querySelector('input:checked').focus({preventScroll:true});current={dialog,close};return current;
}
