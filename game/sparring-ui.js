import './sparring.css';
import * as T from 'three';
import {weapons,healthLimit,dodgeDuration,waveCount} from '../shared/combat.js';
import {fieldItem} from './art/sparring-objects.js';
import {characterFrame} from './wardrobe-raster.js';

const pictures=new Map();
function itemPicture(id){
  if(pictures.has(id))return pictures.get(id);
  const frame=new T.Group(),item=fieldItem(id);frame.add(item);
  item.rotation.z=id==='salve'?-.12:-.42;
  const canvas=characterFrame(frame,{size:196,span:id==='salve'?.59:1.64,center:id==='staff'?0:.16,angle:.26,pitch:.22});
  const picture=canvas.toDataURL('image/png');pictures.set(id,picture);return picture;
}

export function mountInventory(parent,{onEquip,onWalk}){
  const pack=document.createElement('section');pack.className='traveller-pack';
  pack.innerHTML=`<div class="pack-weapons" aria-label="Weapons">${Object.entries(weapons).map(([id,spec])=>`
    <button type="button" class="pack-weapon" data-equip="${id}" aria-pressed="false">
      <img src="${itemPicture(id)}" alt="" width="196" height="196"><span class="pack-weapon-name">${spec.name}</span>
      <span class="pack-weapon-note">${spec.description}</span><span class="pack-weapon-status"></span>
    </button>`).join('')}</div>
    <div class="pack-footer"><div class="pack-salve"><img width="48" height="48" src="${itemPicture('salve')}" alt="">
      <div><strong>Green salve <span class="pack-salve-count"></span></strong><small>Restores 3 health during a bout.</small></div>
    </div><button type="button" class="game-button game-button--primary" data-walk-yard>Walk to the sparring yard</button></div>`;
  const count=pack.querySelector('.pack-salve-count'),buttons=[...pack.querySelectorAll('[data-equip]')];
  pack.addEventListener('click',event=>{
    const equip=event.target.closest('[data-equip]');
    if(equip){onEquip(equip.dataset.equip);return;}
    if(event.target.closest('[data-walk-yard]'))onWalk();
  });
  parent.append(pack);
  return {root:pack,update(content,busy){
    count.textContent='× '+content.salves;
    for(const button of buttons){
      const id=button.dataset.equip,owned=content.weapons.includes(id),current=content.weapon===id;
      button.disabled=busy||!owned;
      button.setAttribute('aria-pressed',String(current));
      button.querySelector('.pack-weapon-status').textContent=current?'Equipped':owned?'Equip':'Yard prize';
    }
  }};
}

export function sparringControls(hud,perform,walkToPrize){
  const panel=document.createElement('section');panel.className='sparring-controls';panel.hidden=true;
  panel.setAttribute('aria-label','Sparring yard');
  panel.innerHTML=`<div class="sparring-vitals"><div class="sparring-caption" role="status"></div>
    <div class="sparring-health" role="meter" aria-label="Health" aria-valuemin="0" aria-valuemax="${healthLimit}">${'<i></i>'.repeat(healthLimit)}</div></div>
    <div class="sparring-combo"><span class="sparring-combo-marks" aria-hidden="true"></span><span class="sparring-combo-notice" role="status"></span></div>
    <div class="sparring-actions"><button type="button" data-spar="strike" aria-keyshortcuts="F">Strike <kbd>F</kbd></button>
      <button type="button" data-spar="dodge" aria-keyshortcuts="Space">Dodge <kbd>Space</kbd></button>
      <button type="button" data-spar="salve" aria-keyshortcuts="Q">Salve <span class="sparring-stock"></span></button></div>
    <button type="button" class="sparring-prize" hidden></button>`;
  hud.append(panel);
  const text=panel.querySelector('.sparring-caption'),health=panel.querySelector('.sparring-health');
  const chain=panel.querySelector('.sparring-combo'),marks=chain.firstElementChild,chainNotice=chain.lastElementChild;
  const moves=panel.querySelector('.sparring-actions'),strike=moves.children[0],dodge=moves.children[1],salve=moves.children[2],stock=salve.querySelector('span');
  const prize=panel.querySelector('.sparring-prize');
  let nearPrize=false,keysLive=false,lastStatus='',lastChain='';
  moves.addEventListener('click',event=>{
    const action=event.target.closest('[data-spar]');
    if(action&&!action.disabled)perform(action.dataset.spar);
  });
  prize.onclick=()=>nearPrize?perform('loot'):walkToPrize();
  function showChain(combo,active,available){
    const step=combo?combo.step+1:0,hits=combo?.hits??0,total=combo?.total||0,queued=Boolean(combo?.queued);
    const offer=Boolean(combo&&step<total&&available&&!queued);
    const onBeat=offer&&Boolean(combo?.onBeat);
    chain.hidden=!active;
    strike.toggleAttribute('data-chain-ready',active&&offer);
    strike.toggleAttribute('data-on-beat',active&&onBeat);
    const next=queued?'Follow-up queued':step>0&&step===total?'Finisher':onBeat?'Strike now':offer?'Strike again':'';
    const hint=hits?`${hits} of ${total}${next?' · '+next:''}`:next||'Strike again as the blow lands';
    const status=`${step}/${hits}/${total}/${hint}`;
    if(!active||status===lastChain)return;
    if(marks.children.length!==total){
      marks.replaceChildren(...Array.from({length:total},()=>document.createElement('i')));
    }
    chain.dataset.step=String(step);
    chain.dataset.hits=String(hits);
    chain.dataset.total=String(total);
    chain.toggleAttribute('data-queued',queued);
    [...marks.children].forEach((mark,index)=>{
      mark.toggleAttribute('data-complete',index<hits);
      mark.toggleAttribute('data-next',queued&&index===step);
      mark.toggleAttribute('data-on-beat',onBeat&&index===step);
    });
    if(chainNotice.textContent!==hint)chainNotice.textContent=hint;
    lastChain=status;
  }
  return {update({state,fighter,engaged,danger,nearReward,inReach,blocked,now,pending,combo,attackAvailable}){
    const reward=!engaged&&nearReward&&fighter.pack.reward;
    panel.hidden=blocked||(!engaged&&!reward);
    if(panel.hidden){lastStatus='';return;}
    panel.dataset.reward=String(reward);
    panel.toggleAttribute('data-danger',danger);
    const nextStatus=reward?'Yard prize':!fighter.hp?'You’re out for this bout.':danger?'Dodge the clay mark':state.phase==='between'?'Next bout in a moment':
      `${weapons[fighter.pack.weapon].name} · Bout ${state.wave} of ${waveCount}`;
    if(lastStatus!==nextStatus){text.textContent=nextStatus;lastStatus=nextStatus;}
    moves.hidden=reward;health.hidden=reward;prize.hidden=!reward;
    showChain(combo,!reward&&state.phase==='fighting'&&fighter.hp>0,attackAvailable&&combo?.inWindow);
    nearPrize=inReach;
    if(reward){
      const label=nearPrize?'Open prize chest':'Walk to prize chest';
      if(prize.textContent!==label)prize.textContent=label;
      return;
    }
    if(health.getAttribute('aria-valuenow')!==String(fighter.hp)){
      health.setAttribute('aria-valuenow',fighter.hp);
      [...health.children].forEach((cell,index)=>cell.toggleAttribute('data-empty',index>=fighter.hp));
    }
    for(const [button,enabled] of [[strike,attackAvailable],
      [dodge,now>=fighter.evadeReady&&!(fighter.strike?.hitAt>now)],
      [salve,fighter.hp<healthLimit&&fighter.pack.salves>0]]){
      button.disabled=!fighter.hp||!enabled||pending.has(button.dataset.spar);
    }
    const readyLabel=String(fighter.pack.salves);
    if(stock.textContent!==readyLabel)stock.textContent=readyLabel;
    const poised=now<fighter.evadeAt+dodgeDuration;
    if(keysLive!==poised){panel.toggleAttribute('data-dodging',poised);keysLive=poised;}
  },dispose(){panel.remove();}};
}
