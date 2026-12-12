import {specimens, sampleId, productId} from '../shared/field-samples.js';
import {ITEMS} from '../shared/alchemy-trade.js';
import {esc} from './alchemy-plates.js';
import './field-samples.css';

const pictures=import.meta.glob('./art/specimens/*.webp',{eager:true,query:'?url',import:'default'});

export function drawSamples(model,state,player,at,route) {
  const id=model.sample, field=specimens[id], stock=state.stock;
  const raw=stock[sampleId(id)]||0, product=stock[productId(id)]||0;
  const learned=player.awards.includes('prepare:'+id);
  const needed=field.reagent ? field.quantity+' mmol '+ITEMS[field.reagent].name.toLowerCase() : '';
  const missing=field.reagent&&(stock[field.reagent]||0)<field.quantity;
  const picture=pictures['./art/specimens/'+id+'.webp'];
  const options=Object.entries(specimens).map(([key,v])=>
    `<option value="${key}" ${key===id?'selected':''}>${esc(v.name)} · ${stock[sampleId(key)]||0}</option>`).join('');
  let work;
  if(!raw)work=at(id)?'<p>Equip the matching field tool and alternate keys on the beat. Each site recovers in 45 seconds.</p><button data-act="gather" class="al-primary">Return to the field</button>':route(id,'gather','Visit '+field.site);
  else if(missing)work=at('market')?'<button class="al-primary" data-act="choose-merchant" data-merchant="supplier">Buy supplies from Ione</button>':route('market','shop','Visit Ione for supplies');
  else if(!at('lab'))work=route('lab','gather','Take to the workshop');
  else work=`<fieldset><legend>${esc(field.question)}</legend>
    ${field.choices.map((choice,i)=>`<button data-act="prepare" data-choice="${i}">${esc(choice)}</button>`).join('')}
  </fieldset>`;
  return `<section class="field-samples">
    <header class="al-section-title"><div><small>Field samples · ${field.region}</small><h2>${field.name}</h2></div></header>
    <div class="sample-spread">
      <figure><img src="${picture}" alt="${field.site}"><figcaption>${field.site} · ${raw} in stock</figcaption></figure>
      <article>
        <label class="al-place-select"><span>Samples</span><select data-change="sample">${options}</select></label>
        <p>${esc(field.clue)}</p>
        ${learned?`<h3>${field.product}</h3><p>${esc(field.observation)}</p>${field.equation?`<p class="sample-equation">${field.equation}</p>`:''}`:''}
        ${raw?`<small>One portion${needed?' + '+esc(needed):' · no reagent needed'}</small>`:''}
        ${work}
        ${product?`<p>${field.product} × ${product} · Ione pays ${field.price} coins each.</p>${at('market')?'<button data-act="choose-merchant" data-merchant="supplier">Trade with Ione</button>':route('market','shop','Visit Ione')}`:''}
      </article>
    </div></section>`;
}
