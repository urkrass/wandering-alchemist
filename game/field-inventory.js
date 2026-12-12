import {fieldTools} from '../shared/gathering.js';
import {specimens} from '../shared/field-samples.js';
import {ITEMS,MANUSCRIPTS} from '../shared/alchemy-trade.js';
import {COMPOUNDS} from '../shared/alchemy-content.js';
import {toolPicture} from './field-tools.js';
import {icon,plate,specimens as questItems} from './quest-plates.js';
import {getWardrobeItem,choices} from './wardrobe-items.js';
import {readOutfit} from './wardrobe-state.js';
import {mountPackAvatar} from './pack-avatar.js';
import {packArt} from './pack-art.js';
import './field-inventory.css';

const pageSize=18;
// Keep the full descriptions in the stockroom and codex. The pack has room
// for a short use beside the traveller even on a 320 px screen.
const packNotes={
  stand:'Holds a vessel or condenser.',
  'separating-funnel':'Separates two liquid layers.',
  fragrance:'How alcohols and acids form esters.',
  'field-atlas':'Functional groups in plant extracts.',
  'cargo-notebook':'How polarity affects separation.',
  'reaction-ledger':'A guide to workshop reactions.'
};
const image=src=>`<img src="${src}" alt="" draggable="false">`;
const hand=`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M8 17V8a2 2 0 0 1 4 0v6-9a2 2 0 1 1 4 0v9-8a2 2 0 0 1 4 0v9-6a2 2 0 1 1 4 0v11c0 6-3 9-9 9-4 0-6-2-9-6l-3-5c-1-2 1-4 3-2l4 4"/>
</svg>`;

// Each entry points to its original store. Never move or merge a personal stack
// with a shared stack just because the two use the same ingredient.
function packEntries({tool,items,stock,satchel,documents},required){
  const entries=Object.entries(fieldTools).map(([id,t])=>({
    id,name:t.name,tool:id,art:image(toolPicture(id)),equipped:tool===id,
    type:tool===id?'In hand':id===required?'Required here':'Field tool',
    note:t.description,keys:t.keys,action:tool===id?'Stow':'Equip'
  }));
  for(const id of items){
    const q=questItems[id];
    if(q)entries.push({id:'quest-'+id,name:q.title,type:'First Ferry',note:q.where,art:plate(id),action:'Open folio',page:'folio'});
  }
  function append(id,n,store){
    const item=ITEMS[id];
    if(!item||!n)return;
    const sample=['specimen','preparation'].includes(item.kind)?id.split('-')[1]:null;
    const where=store==='satchel'?'Satchel':store==='shelf'?'Bookshelf':'Stockroom';
    const quantity=item.unit==='mmol'?n+' mmol':'× '+n;
    const formula=COMPOUNDS[id]?.formula;
    entries.push({
      id:store+'-'+id,name:item.name,art:packArt(id)||plate('flask'),n,
      type:where+' · '+quantity,note:sample?specimens[sample].region:formula||packNotes[id]||item.description,
      page:sample?'gather':store==='shelf'?'codex':'stock',sample,
      node:MANUSCRIPTS[id]?.nodes[0],
      action:sample?'Inspect sample':store==='shelf'?'Open codex':'View stock'
    });
  }
  for(const [id,n] of Object.entries(satchel))append(id,n,'satchel');
  for(const [id,n] of Object.entries(stock))append(id,n,'stock');
  for(const id of documents)append(id,1,'shelf');
  return entries;
}

export function mountFieldInventory(parent,game,{close,notify,walkToYard,required}){
  const sheet=parent.closest('dialog');
  const root=document.createElement('div');
  root.className='kit';
  root.innerHTML=`
    <section role="tabpanel" id="field-panel" aria-labelledby="field-tab">
      <div class="kit-top">
        <div class="kit-outfit" role="group" aria-label="Equipped items">
          ${['hat','coat','kit','hand'].map(id=>`<button type="button" class="kit-slot" data-worn="${id}"></button>`).join('')}
        </div>
        <div class="kit-stage"><div class="kit-avatar" role="img"></div></div>
        <section class="kit-inspect" aria-label="Item details">
          <div class="kit-inspect-art" aria-hidden="true"></div>
          <div class="kit-caption"><span class="kit-type"></span><h3></h3></div>
          <p class="kit-note"></p>
          <div class="kit-controls"><button class="game-button game-button--primary" type="button" data-use></button>
            <span class="kit-beat"></span></div>
          <p class="kit-error" role="alert" hidden></p>
        </section>
      </div>
      <div class="kit-heading"><h3>Items</h3>
        <span class="kit-coins" title="Workshop purse">
          <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12.7" r="10" fill="#9c6025"/>
          <circle cx="12" cy="11" r="9" fill="#e9b562" stroke="#bd8035"/>
          <circle cx="12" cy="11" r="7" fill="#d4943e" stroke="#ffdf91"/>
          <path d="M12 5 13.7 9.4 17 11 13.7 12.5 12 17 10.3 12.5 7 11 10.3 9.4Z" fill="#ffdf91"/></svg>
          <b></b>
        </span>
        <span class="kit-pages" hidden>
          <button type="button" aria-label="Previous items" data-shift="-1">${icon('left')}</button>
          <span></span>
          <button type="button" aria-label="More items" data-shift="1">${icon('right')}</button>
        </span>
        <button type="button" class="kit-stock" data-stock>Stockroom ${icon('arrow')}</button>
      </div>
      <div class="kit-grid" role="group" aria-label="Item slots"></div>
    </section>
    <section role="tabpanel" id="yard-panel" aria-labelledby="yard-tab" hidden></section>`;
  parent.append(root);
  const nav=document.createElement('div');
  nav.className='frame-tabs kit-tabs';
  nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Inventory');
  nav.innerHTML=`<button type="button" role="tab" id="field-tab" aria-selected="true" aria-controls="field-panel">Field kit</button>
    <button type="button" role="tab" id="yard-tab" aria-selected="false" aria-controls="yard-panel" tabindex="-1">Sparring</button>`;
  sheet.querySelector('#dismiss').before(nav);
  const get=s=>root.querySelector(s);
  const tabs=[...nav.children],panels=[...root.querySelectorAll('[role=tabpanel]')];
  const grid=get('.kit-grid'),pages=get('.kit-pages'),error=get('.kit-error');
  const stage=get('.kit-avatar'),use=get('[data-use]'),worn=get('.kit-outfit');
  const slots=Array.from({length:pageSize},()=>{
    const slot=document.createElement('button');
    slot.type='button';grid.append(slot);return slot;
  });
  let pending=false,active=true,avatar,page=0,entries=[],selected,signature='';
  function outfit(){
    const look=readOutfit();
    stage.setAttribute('aria-label',choices[look.character][0]+' in your current outfit');
    for(const id of ['hat','coat','kit']){
      const slot=get('[data-worn='+id+']'),value=look[id];
      slot.innerHTML=image(getWardrobeItem(value,look));
      slot.title='Change '+choices[value][0]+(id==='coat'?' mantle':'');
      slot.setAttribute('aria-label',slot.title);
    }
    avatar=mountPackAvatar(stage);
    avatar.setTool(game.fieldInventory().tool);
    avatar.setVisible(!panels[0].hidden);
  }
  function inspect(entry){
    if(!entry||selected===entry)return;
    selected=entry;
    for(const slot of slots)slot.toggleAttribute('data-selected',slot.dataset.entry===entry.id);
    get('.kit-inspect-art').innerHTML=entry.art;
    get('.kit-type').textContent=entry.type;
    get('.kit-caption h3').textContent=entry.name;
    get('.kit-note').textContent=entry.note;
    use.textContent=entry.action;
    get('.kit-beat').innerHTML=entry.keys?`<span>Alternate</span>${entry.keys.map(key=>`<kbd>${key}</kbd>`).join('')}`:'';
  }
  function showPage(index,prefer){
    const last=Math.ceil(entries.length/pageSize)-1;
    page=Math.max(0,Math.min(index,last));
    pages.hidden=!last;
    pages.querySelector('span').textContent=(page+1)+' / '+(last+1);
    pages.firstElementChild.disabled=!page;pages.lastElementChild.disabled=page===last;
    const group=entries.slice(page*pageSize,(page+1)*pageSize);
    for(const [i,slot] of slots.entries()){
      const entry=group[i];
      for(const field of ['entry','tool','sample','needed'])delete slot.dataset[field];
      slot.removeAttribute('aria-pressed');
      slot.disabled=!entry;
      slot.className='kit-slot';
      if(!entry){
        slot.innerHTML='';slot.setAttribute('aria-hidden','true');slot.removeAttribute('aria-label');continue;
      }
      slot.removeAttribute('aria-hidden');slot.dataset.entry=entry.id;
      if(entry.tool){
        slot.dataset.tool=entry.tool;
        slot.setAttribute('aria-pressed',String(entry.equipped));
        slot.toggleAttribute('data-needed',entry.tool===required&&!entry.equipped);
      }
      if(entry.sample)slot.dataset.sample=entry.sample;
      slot.setAttribute('aria-label',entry.tool?entry.action+' '+entry.name:entry.name+', '+entry.type);
      slot.innerHTML=entry.art+(entry.equipped?`<span class="kit-check">${icon('check')}</span>`:'')+
        (entry.n?`<span class="kit-count"><span>× </span>${entry.n}</span>`:'');
    }
    inspect(group.find(e=>e.id===prefer)||group[0]);
  }
  function refresh(){
    if(!active)return;
    const data=game.fieldInventory(),key=JSON.stringify(data);
    if(signature===key)return;
    signature=key;
    entries=packEntries(data,required);
    avatar?.setTool(data.tool);
    const handSlot=get('[data-worn=hand]');
    handSlot.innerHTML=data.tool?image(toolPicture(data.tool)):hand;
    handSlot.title=data.tool?'Stow '+fieldTools[data.tool].name:'Empty hand · Choose a field tool';
    handSlot.setAttribute('aria-label',handSlot.title);
    handSlot.toggleAttribute('data-empty',!data.tool);
    get('.kit-coins b').textContent=data.coins;
    get('.kit-coins').setAttribute('aria-label',data.coins+' workshop marks');
    showPage(page,selected?.id||required||data.tool);
  }
  function selectTab(index){
    tabs.forEach((tab,i)=>{
      tab.tabIndex=i===index?0:-1;
      tab.setAttribute('aria-selected',String(i===index));
      panels[i].hidden=i!==index;
    });
    avatar?.setVisible(!index);
    if(index===1&&!panels[1].firstChild)game.combat.showPack(panels[1],walkToYard);
  }
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>selectTab(i);
    tab.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();
      const next=e.key==='Home'?0:e.key==='End'?1:1-i;
      selectTab(next);tabs[next].focus();
    };
  });
  async function changeTool(tool){
    if(pending)return;
    error.hidden=true;
    pending=true;use.disabled=true;
    try{
      const result=await game.equipTool(tool);
      if(!active)return;
      if(!result.ok){error.hidden=false;error.textContent=result.reason;return;}
      if(required&&tool===required){
        close();notify(result.message||fieldTools[tool].name+' equipped.');
      }
    }catch{
      error.hidden=false;error.textContent='Could not change tools. Please try again.';
    }finally{
      pending=false;use.disabled=false;
      if(active)refresh();
    }
  }
  function activate(entry){
    if(!entry||pending)return;
    if(entry.tool){changeTool(entry.equipped?null:entry.tool);return;}
    close();
    if(entry.page==='folio')game.folio.openJournal();
    else game.openAlchemy(entry.page,entry.sample?{site:entry.sample}:{node:entry.node});
  }
  function targetEntry(event){
    const id=event.target.closest('[data-entry]')?.dataset.entry;
    return entries.find(entry=>entry.id===id);
  }
  grid.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')inspect(targetEntry(e));});
  grid.addEventListener('focusin',e=>inspect(targetEntry(e)));
  // A short tap equips directly. A drag only equips on the hand or traveller,
  // so dropping on another item can never consume it or move a shared stack.
  let drag=null,ignoreClick=false;
  grid.addEventListener('pointerdown',e=>{
    const entry=targetEntry(e);
    if(!entry?.tool||pending||!e.isPrimary||e.button!==0)return;
    const source=e.target.closest('[data-tool]');
    drag={source,entry,id:e.pointerId,x:e.clientX,y:e.clientY};
    source.setPointerCapture(e.pointerId);
  });
  function overHand(e){
    const target=document.elementFromPoint(e.clientX,e.clientY);
    return !!target?.closest('.kit-stage,[data-worn=hand]');
  }
  grid.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(!drag.ghost){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
      drag.ghost=drag.source.querySelector('img').cloneNode();
      drag.ghost.className='kit-ghost';root.append(drag.ghost);
    }
    drag.ghost.style.left=e.clientX+'px';
    drag.ghost.style.top=e.clientY+'px';
    root.toggleAttribute('data-dropping',overHand(e));
  });
  function endDrag(e){
    if(!drag||drag.id!==e.pointerId)return;
    const {entry,ghost}=drag;drag=null;
    if(!ghost)return;
    ghost.remove();root.removeAttribute('data-dropping');
    ignoreClick=true;setTimeout(()=>{ignoreClick=false;},0);
    if(e.type==='pointerup'&&overHand(e)&&!entry.equipped)changeTool(entry.tool);
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])grid.addEventListener(event,endDrag);
  grid.addEventListener('click',e=>{
    if(ignoreClick)return;
    const entry=targetEntry(e);
    if(!entry)return;
    inspect(entry);activate(entry);
  });
  grid.addEventListener('keydown',e=>{
    const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[e.key];
    if(!delta)return;
    e.preventDefault();
    const next=slots.indexOf(e.target)+page*pageSize+delta;
    if(!entries[next])return;
    if(Math.floor(next/pageSize)!==page)showPage(Math.floor(next/pageSize));
    slots[next%pageSize].focus();
  });
  pages.onclick=e=>{
    const shift=Number(e.target.closest('button')?.dataset.shift);
    if(shift)showPage(page+shift);
  };
  use.onclick=()=>activate(selected);
  get('[data-stock]').onclick=()=>{close();game.openAlchemy('stock');};
  worn.onclick=async e=>{
    const category=e.target.closest('[data-worn]')?.dataset.worn;
    if(!category||pending)return;
    if(category==='hand'){
      if(game.fieldInventory().tool)changeTool(null);
      else{showPage(0,required);slots.find(s=>s.dataset.entry===selected.id).focus();}
      return;
    }
    try{
      const {openWardrobe}=await import('./wardrobe.js');
      if(!active||!sheet.open||!avatar)return;
      avatar.dispose();avatar=null;
      openWardrobe({category,onClose(){if(active)outfit();}});
    }catch{
      if(active&&!avatar)outfit();
      error.hidden=false;error.textContent='Could not open the fitting room.';
    }
  };
  function shortcut(e){
    if(sheet.open&&avatar&&e.code==='KeyI'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.repeat){
      e.preventDefault();e.stopPropagation();close();
    }
  }
  window.addEventListener('keydown',shortcut,true);
  outfit();refresh();
  const unsubscribe=game.onFieldInventory(refresh);
  return ()=>{active=false;unsubscribe();avatar?.dispose();nav.remove();window.removeEventListener('keydown',shortcut,true);};
}
