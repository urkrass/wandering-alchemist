import './character-status.css';
import {installIcons} from './icons.js';

function meterMarkup(label,kind){
  return `<div class="character-status-meter" role="meter" aria-label="${label}" data-meter="${kind}">
    <span>${label}</span><span class="character-status-value"></span>
    <span class="character-status-track" aria-hidden="true"><i></i></span>
  </div>`;
}

function meterAt(parent,kind){
  const element=parent.querySelector(`[data-meter="${kind}"]`);
  const value=element.querySelector('.character-status-value'),fill=element.querySelector('i');
  let previous=null,previousMax=null;
  return {update(amount,max){
    const at=Math.max(0,Math.min(max,amount));
    const difference=previous===null?0:at-previous;
    if(at===previous&&max===previousMax)return 0;
    previous=at;previousMax=max;
    element.setAttribute('aria-valuemin','0');
    element.setAttribute('aria-valuemax',max);
    element.setAttribute('aria-valuenow',at);
    element.setAttribute('aria-valuetext',`${at} of ${max}`);
    value.textContent=`${at}/${max}`;
    fill.style.setProperty('--character-meter-level',String(at/max));
    return difference;
  }};
}

export function mountCharacterStatus(hud){
  const panel=document.createElement('section');
  panel.className='character-status';panel.hidden=true;panel.setAttribute('aria-label','Character status');
  panel.innerHTML=`<div class="character-status-portrait" aria-hidden="true">
    <i data-icon="imprint"></i><canvas width="120" height="120" hidden></canvas>
  </div><div class="character-status-vitals">
    ${meterMarkup('Health','health')}${meterMarkup('Armor','armor')}
  </div>`;
  installIcons(panel);
  const health=meterAt(panel,'health'),guard=meterAt(panel,'armor');
  const picture=panel.querySelector('canvas'),pen=picture.getContext('2d');
  const placeholder=panel.querySelector('[data-icon]');
  const party=hud.querySelector('#party');
  const layout=party?new ResizeObserver(()=>{
    hud.style.setProperty('--character-status-party-height',Math.ceil(party.getBoundingClientRect().height)+'px');
  }):null;
  layout?.observe(party);
  let reactionTimer=0;
  hud.append(panel);

  function clearReaction(){
    window.clearTimeout(reactionTimer);
    delete panel.dataset.reaction;
  }
  function react(kind){
    clearReaction();
    panel.dataset.reaction=kind;
    reactionTimer=window.setTimeout(clearReaction,360);
  }
  return {update({hp,maxHp,armor,maxArmor,visible=true}){
    const wasVisible=!panel.hidden;
    if(wasVisible!==visible)panel.hidden=!visible;
    const loss=health.update(hp,maxHp),armorChange=guard.update(armor,maxArmor);
    if(!visible){if(wasVisible)clearReaction();return;}
    if(!wasVisible)return;
    if(loss<0)react('hurt');
    else if(armorChange<0)react('guard');
    else if(armorChange>0)react('repair');
  },setPortrait(source){
    if(!source?.width||!source.height)return;
    pen.clearRect(0,0,picture.width,picture.height);
    pen.drawImage(source,0,0,picture.width,picture.height);
    picture.hidden=false;placeholder.hidden=true;
  },dispose(){
    clearReaction();layout?.disconnect();hud.style.removeProperty('--character-status-party-height');panel.remove();
  }};
}
