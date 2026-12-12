import {fieldTools} from '../shared/gathering.js';
import {specimens,sampleId} from '../shared/field-samples.js';
import {ITEMS} from '../shared/alchemy-trade.js';
import {COMPOUNDS} from '../shared/alchemy-content.js';
import {toolPicture} from './field-tools.js';
import {icon,plate,specimens as questItems} from './quest-plates.js';
import {esc} from './alchemy-plates.js';
import './field-inventory.css';

const pictures=import.meta.glob('./art/specimens/*.webp',{eager:true,query:'?url',import:'default'});
const picture=id=>pictures['./art/specimens/'+id+'.webp'];
const tools=Object.entries(fieldTools);
const samples=Object.entries(specimens);

function toolButton([id,tool]){
  return `<button type="button" class="kit-tool" data-tool="${id}" aria-pressed="false">
    <img width="122" height="122" src="${toolPicture(id)}" alt="" draggable="false">
    <span class="kit-name">${esc(tool.name)}</span>
    <span class="kit-note">${esc(tool.description)}</span>
    <span class="kit-beat">Alternate ${tool.keys.map(k=>`<kbd>${k}</kbd>`).join(' ')}</span>
    <span class="kit-action"></span>
  </button>`;
}

function supply(id,n){
  const item=ITEMS[id];
  const art=item.kind==='specimen'?`<img class="kit-specimen" src="${picture(id.slice('sample-'.length))}" alt="">`:
    COMPOUNDS[id]?esc(COMPOUNDS[id].formula):item.kind==='document'?icon('book'):plate('flask');
  const qty=item.unit==='mmol'?n+' mmol':'× '+n;
  const link=item.kind==='preparation'?`data-sample="${id.slice('extract-'.length)}"`:'data-stock';
  return `<button type="button" class="kit-supply" ${link}><span class="kit-symbol">${art}</span>
    <span>${esc(item.name)}<strong>${qty}</strong></span></button>`;
}

function holdings({stock,satchel,items}){
  const stacks=record=>Object.entries(record).filter(([id,n])=>n>0&&ITEMS[id]);
  const shared=stacks(stock).filter(([id])=>ITEMS[id].kind!=='specimen');
  const carried=stacks(satchel);
  const quest=items.map(id=>`<div class="kit-supply"><span class="kit-symbol">${plate(id)}</span>
    <span>${esc(questItems[id].title)}<strong>First Ferry</strong></span></div>`).join('');
  return `${carried.length||quest?`<h3>Your satchel</h3><div class="kit-supplies">${carried.map(([id,n])=>supply(id,n)).join('')}${quest}</div>`:''}
    ${shared.length?`<h3>Workshop supplies</h3><div class="kit-supplies">${shared.map(([id,n])=>supply(id,n)).join('')}</div>`:''}`;
}

export function mountFieldInventory(parent,game,{close,notify,walkToYard,required}){
  const root=document.createElement('div');
  root.className='kit';
  root.innerHTML=`<div class="frame-tabs" role="tablist" aria-label="Inventory">
    <button type="button" role="tab" id="field-tab" aria-selected="true" aria-controls="field-panel">Field kit</button>
    <button type="button" role="tab" id="yard-tab" aria-selected="false" aria-controls="yard-panel" tabindex="-1">Sparring</button>
  </div>
  <section role="tabpanel" id="field-panel" aria-labelledby="field-tab">
    <div class="kit-tools">${tools.map(toolButton).join('')}</div>
    <p class="kit-error" role="alert" hidden></p>
    <div class="kit-heading"><h3>Field samples</h3>
      <button type="button" class="game-button game-button--quiet" data-stock>Stockroom ${icon('arrow')}</button>
    </div>
    <div class="kit-samples">${samples.map(([id,s])=>`<button type="button" data-sample="${id}">
      <img src="${picture(id)}" width="104" height="90" alt="" draggable="false">
      <span class="kit-count"></span>${esc(s.name)}</button>`).join('')}</div>
    <div class="kit-holdings"></div>
  </section><section role="tabpanel" id="yard-panel" aria-labelledby="yard-tab" hidden></section>`;
  parent.append(root);
  const tabs=[...root.querySelectorAll('[role=tab]')];
  const panels=[...root.querySelectorAll('[role=tabpanel]')];
  const buttons=[...root.querySelectorAll('[data-tool]')];
  const slots=[...root.querySelectorAll('.kit-samples button')];
  const supplies=root.querySelector('.kit-holdings'),error=root.querySelector('.kit-error');
  let pending=false,active=true,previous='';
  function refresh(){
    const data=game.fieldInventory();
    if(!active||!data)return;
    for(const button of buttons){
      const id=button.dataset.tool,selected=data.tool===id;
      button.disabled=pending;
      button.setAttribute('aria-pressed',String(selected));
      button.toggleAttribute('data-needed',id===required&&!selected);
      button.setAttribute('aria-label',(selected?'Stow ':'Equip ')+fieldTools[id].name);
      button.querySelector('.kit-action').innerHTML=selected?icon('check')+' Equipped · Stow':id===required?'Equip to gather':'Equip';
    }
    for(const button of slots){
      const id=button.dataset.sample,n=data.stock[sampleId(id)]||0;
      button.classList.toggle('kit-empty',!n);
      button.querySelector('.kit-count').textContent='× '+n;
      button.setAttribute('aria-label',`Inspect ${specimens[id].name}, ${n} in the stockroom`);
    }
    const markup=holdings(data);
    if(markup!==previous){supplies.innerHTML=markup;previous=markup;}
  }
  function select(index){
    tabs.forEach((tab,i)=>{
      tab.tabIndex=i===index?0:-1;
      tab.setAttribute('aria-selected',String(i===index));
      panels[i].hidden=i!==index;
    });
    if(index===1&&!panels[1].firstChild)game.combat.showPack(panels[1],walkToYard);
  }
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>select(i);
    tab.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();
      const next=e.key==='Home'?0:e.key==='End'?1:1-i;
      select(next);tabs[next].focus();
    };
  });
  root.addEventListener('click',async e=>{
    const button=e.target.closest('button');
    if(!button||pending||!active)return;
    const {tool,sample,stock}=button.dataset;
    if(sample||stock!==undefined){
      close();
      game.openAlchemy(sample?'gather':'stock',sample?{site:sample}:{});
    }
    if(!tool)return;
    pending=true;error.hidden=true;
    const next=game.fieldInventory().tool===tool?null:tool;
    refresh();
    try{
      const result=await game.equipTool(next);
      if(!active)return;
      if(!result.ok){error.hidden=false;error.textContent=result.reason;return;}
      close();
      notify(result.message||fieldTools[tool].name+(next?' equipped.':' stowed.'));
    }catch{
      error.hidden=false;error.textContent='Could not change tools. Please try again.';
    }finally{
      pending=false;
      if(active)refresh();
    }
  });
  refresh();
  const unsubscribe=game.onFieldInventory(refresh);
  return ()=>{active=false;unsubscribe();};
}
