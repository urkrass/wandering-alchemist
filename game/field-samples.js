import {specimens,sampleId,productId,ruinChance} from '../shared/field-samples.js';
import {ITEMS} from '../shared/alchemy-trade.js';
import {esc} from './alchemy-plates.js';
import {icon} from './quest-plates.js';
import {packArt} from './pack-art.js';
import {mountStage} from './refine-stage.js';
import './field-samples.css';

const methodIcons={
  water:'<path d="M12 2C10 6 5 10 5 14a7 7 0 0 0 14 0c0-4-5-8-7-12Z"/><path d="M8 14q0 3 3 3"/>',
  magnet:'<path d="M4 4h5v9a3 3 0 0 0 6 0V4h5v9a8 8 0 0 1-16 0ZM4 8h5m6 0h5"/>',
  filter:'<path d="M2 4h20l-8 9v6l-4 2v-8ZM7 9h10"/>',
  crush:'<path d="M3 11h18a9 9 0 0 1-18 0ZM8 20h8m-5-9 6-8q3-2 3 2l-4 6"/>',
  liquid:'<path d="M4 3h16M6 4v14q0 3 3 3h6q3 0 3-3V4M6 12q3-2 6 0t6 0M6 7h4"/>',
  flask:'<path d="M8 3h8M10 4v5L4 19q-1 2 2 2h12q3 0 2-2L14 9V4M8 14h8"/>',
  crystal:'<path d="m4 6 8-4 8 4v11l-8 5-8-5Zm0 0 8 5 8-5m-8 5v11"/>',
  fibre:'<path d="M3 21 18 6M7 17C4 4 15 6 21 3c-1 9-3 16-14 14ZM11 13v-3M14 10h3"/>',
  steam:'<path d="M3 18h18l-3 3H6ZM7 14c-5-5 4-6 0-10m5 10c-5-5 4-6 0-12m5 12c-5-5 4-6 0-10"/>',
  test:'<path d="M3 3h7M4 3v15a2.5 2.5 0 0 0 5 0V3m5 0h7m-6 0v15a2.5 2.5 0 0 0 5 0V3M4 12h5m6-4h5"/>',
  dropper:'<path d="m16 4 4 4m-8 0 4 4-8 8-5 1 1-5Zm-1-1 6 6m-3-4 5-6c2-2 4 1 2 3l-5 5"/>',
  sieve:'<path d="M2 8h15a7.5 7.5 0 0 1-15 0Zm15 0 5-3M4 12h11M7 8l1 7m4-7-1 7"/>'
};
const methods={
  iron:['water','magnet','filter'],chalk:['crush','liquid','flask'],salt:['crystal','filter','sieve'],
  oak:['fibre','liquid','steam'],violet:['fibre','test','dropper'],mint:['steam','sieve','filter']
};
const lineIcon=paths=>`<svg class="wa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const replay=lineIcon('<path d="M3 5v6h6M3 11a9 9 0 1 1 2 7"/>');
const rotate=lineIcon('<path d="M7 8C4 9 2 10 2 12c0 3 4 5 10 5s10-2 10-5c0-2-3-4-8-4m2-3-3 3 3 3"/>');
const warning=lineIcon('<path d="m10 4-8 14q-1 2 2 2h16q3 0 2-2L14 4q-2-3-4 0ZM12 9v4m0 3v.1"/>');
const primary='class="game-button game-button--primary"';
const secondary='class="game-button game-button--secondary"';

// Keep the same canvas throughout selection, the operation and its result.
// Replays only move the model. A new stock transaction needs a fresh choice.
export function mountSamples(body,{model,getState,at,route,perform,sound,setTitle}){
  body.innerHTML=`<section class="field-samples">
    <div class="refine-theatre">
      <div class="refine-stage">
        <canvas tabindex="0" aria-label="Refinement bench. Drag or use arrow keys to rotate."></canvas>
        <button data-center aria-label="Reset viewing angle" title="Reset viewing angle">${rotate}</button>
        <div class="refine-progress" aria-hidden="true"></div>
      </div>
      <div class="refine-shelf" role="group" aria-label="Field samples">
        ${Object.entries(specimens).map(([id,s])=>`<button data-specimen="${id}" title="${s.name}">${packArt(sampleId(id))}<span></span></button>`).join('')}
      </div>
    </div>
    <article class="refine-copy"></article>
  </section>`;
  const root=body.firstElementChild,article=root.querySelector('article');
  const slots=[...root.querySelectorAll('[data-specimen]')];
  const stage=mountStage(root.querySelector('.refine-stage'),finish);
  let id,field,phase='choose',selected=null,result=null,active=true,stamp='',replaying=false;
  function finish(){
    if(!active)return;
    if(!replaying)sound?.(result==='success'?'discovery':result==='ruined'?'grind':'latch');
    phase='result';render();
  }
  function show(key){
    id=model.sample=key;field=specimens[id];selected=result=null;phase='choose';
    stage.show(id);setTitle(field.name,'Field samples · '+field.region);
    render();
  }
  function inputs(){
    return '1 portion'+(field.reagent?' + '+field.quantity+' mmol '+ITEMS[field.reagent].name.toLowerCase():'');
  }
  function available(stock){
    return !!stock[sampleId(id)]&&(!field.reagent||stock[field.reagent]>=field.quantity)&&at('lab');
  }
  function nextStep(stock){
    if(!stock[sampleId(id)])return at(id)?'<button data-act="gather" class="al-primary">Return to the field</button>':route(id,'gather','Visit '+field.site);
    if(field.reagent&&!(stock[field.reagent]>=field.quantity))return at('market')?
      '<button class="al-primary" data-act="choose-merchant" data-merchant="supplier">Buy supplies from Ione</button>':route('market','shop','Visit Ione for supplies');
    return route('lab','gather','Take to the workshop');
  }
  function sell(){
    return at('market')?'<button data-act="choose-merchant" data-merchant="supplier" class="al-primary">Trade with Ione</button>':route('market','shop','Visit Ione');
  }
  function quiz(){
    return `<div class="refine-cost">${esc(inputs())}${field.reagent?'':' · No reagent needed'}</div>
      <fieldset>
        <legend>${esc(field.question)}</legend>
        ${field.choices.map((choice,i)=>`<button data-choice="${i}" aria-pressed="${i===selected}">
          ${lineIcon(methodIcons[methods[id][i]])}<span>${esc(choice)}</span><i></i></button>`).join('')}
      </fieldset>
      <div class="refine-risk">${warning}<span>A wrong choice has a <b>${Math.round(ruinChance*100)}% chance</b> of ruining the batch.</span></div>
      <button ${primary} data-refine ${selected===null?'disabled':''}>Refine ${icon('arrow')}</button>`;
  }
  function detail(stock){
    const product=stock[productId(id)]||0,raw=stock[sampleId(id)]||0;
    if(phase==='choose'&&available(stock))return quiz();
    if(phase==='pending'||phase==='playing')return `
      <div class="refine-cost" role="status">${phase==='pending'?'Checking stock…':replaying?'Replay':'Refining…'}</div>
      <h3>${esc(field.choices[selected])}</h3>
      ${phase==='playing'?`<button class="game-button game-button--quiet" data-skip>Show result ${icon('arrow')}</button>`:''}`;
    if(phase==='result'){
      const success=result==='success',lost=result==='ruined';
      const text=success?field.observation:field.mistakes[selected];
      return `<div class="refine-receipt" role="status">
          ${success?packArt(productId(id)):packArt(sampleId(id))}
          <div><small>${success?'Refinement complete':'Refinement failed'}</small>
          <h3>${success?esc(field.product):lost?'Batch ruined':'Batch saved'}</h3></div>
        </div>
        <p>${esc(text)}</p>
        ${success&&field.equation?`<p class="refine-equation">${field.equation}</p>`:''}
        <div class="refine-balance">${success?'+1 in stock · Ione pays '+field.price+' coins each':lost?'Lost '+esc(inputs())+'. No product.':'You stopped in time. All materials recovered.'}</div>
        <div class="refine-actions">
          ${available(stock)?`<button ${primary} data-again>${success?'Refine another':'Try again'}</button>`:nextStep(stock)}
          ${success?sell():''}
        </div>
        <button class="game-button game-button--quiet" data-replay>${replay} Replay</button>`;
    }
    const needed=field.reagent&&!(stock[field.reagent]>=field.quantity);
    return `<div class="refine-cost">${esc(field.site)} · ${raw} in stock</div>
      <h3>${esc(field.product)}</h3>
      <p>${esc(field.clue)}</p>
      <div class="refine-balance">${!raw?'Gather one portion to refine.':needed?'Required for refinement · '+esc(inputs()):esc(inputs())+' per batch'}</div>
      ${product?`<p>${field.product} × ${product} · Ione pays ${field.price} coins each.</p>`:''}
      <div class="refine-actions">${nextStep(stock)}${product?sell():''}</div>`;
  }
  function render(){
    const stock=getState().stock,locked=phase==='pending'||phase==='playing';
    root.dataset.phase=phase;
    root.dataset.outcome=phase==='result'?result:'';
    for(const slot of slots){
      const key=slot.dataset.specimen,count=stock[sampleId(key)]||0;
      slot.disabled=locked;
      slot.toggleAttribute('data-empty',!count);
      slot.setAttribute('aria-pressed',String(id===key));
      slot.setAttribute('aria-label',specimens[key].name+', '+count+' in stock');
      slot.querySelector('span').textContent=count;
    }
    const markup=detail(stock);
    if(stamp===markup)return;
    article.innerHTML=stamp=markup;
    for(const btn of article.querySelectorAll('.al-primary'))btn.classList.add('game-button','game-button--primary');
    if(article.querySelectorAll('.refine-actions button').length>1){
      const last=article.querySelector('.refine-actions button:last-child');
      last.classList.replace('game-button--primary','game-button--secondary');
    }
    article.scrollTop=0;
  }
  function animate(again){
    replaying=again;phase='playing';render();
    if(!again)sound?.(id==='iron'?'stone':'pour');
    stage.play(result,selected);
  }
  async function click(e){
    const b=e.target.closest('button');
    if(!b||b.disabled||!root.contains(b)||!active)return;
    const d=b.dataset;
    if(d.skip!==undefined){stage.skip();return;}
    if(phase==='playing'||phase==='pending')return;
    if(d.specimen){if(id!==d.specimen)show(d.specimen);return;}
    if(d.again!==undefined){show(id);return;}
    if(d.replay!==undefined&&phase==='result'){animate(true);return;}
    if(d.choice!==undefined){
      selected=Number(d.choice);
      for(const option of article.querySelectorAll('[data-choice]'))option.setAttribute('aria-pressed',String(b===option));
      article.querySelector('[data-refine]').disabled=false;
      stamp=quiz();return;
    }
    if(d.refine===undefined||phase!=='choose'||selected===null)return;
    const revision=getState().revision;
    phase='pending';render();
    const receipt=await perform({type:'prepare',source:id,choice:selected,revision});
    if(!active)return;
    if(!receipt.ok){show(id);return;}
    result=receipt.outcome||'success';
    animate(false);
  }
  root.addEventListener('click',click);
  show(model.sample);
  return {
    update(){if(model.sample!==id)show(model.sample);else render();},
    pause:stage.setPaused,
    dispose(){active=false;stage.dispose();root.removeEventListener('click',click);}
  };
}
