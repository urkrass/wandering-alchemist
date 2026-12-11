// Locations are illustrated with stills of the actual cast and game scenery.
// Their HTML controls are shared by keyboard, touch and the offline edition.
import {ACQUISITION, batchMarketPrice, ITEMS, MANUSCRIPTS, MERCHANTS} from '../shared/alchemy.js';
import {esc} from './alchemy-plates.js';
import {icon} from './quest-plates.js';
import './alchemy-fieldwork.css';

const fieldImages = import.meta.glob('./art/fieldwork/*.webp', {eager:true,query:'?url',import:'default'});
const ferryImage = new URL('./art/loading-ferry.webp',import.meta.url).href;
const perfumeryImage = new URL('./art/chapter-village.webp',import.meta.url).href;
const shops = {
  market:['Market square','Ione beside her labelled reagent bottles'],
  glass:['Glass cart','Ada at the counter with her blown glass vessels'],
  library:['Reading stand','Lucia with a ledger open on her bookstall'],
  perfumer:['Mara’s perfumery','Mara meeting a traveller at her perfumery']
};
const fieldPlaces = {
  garden:['Kitchen garden','Elise’s leather satchel with lavender and her field notes'],
  cache:['Sparring yard','The prize chest beside the Wicker Yard'],
  ferry:['River landing','Neri’s boat moored at the landing beside the winch'],
  library:['Reading stand','The public atlas open in front of Lucia']
};
function studyImage(site,description) {
  const src = site==='perfumer' ? perfumeryImage : site==='ferry' ? ferryImage : fieldImages['./art/fieldwork/'+site+'.webp'];
  return `<img class="al-site-study" src="${src}" alt="${esc(description)}" draggable="false">`;
}
function options(entries,active) {
  return entries.map(([key,name])=>`<option value="${key}"${key===active?' selected':''}>${esc(name)}</option>`).join('');
}
function changePlace(kind,label,entries,selected) {
  return `<label class="al-place-select"><span>${esc(label)}</span><select data-change="${kind}">${options(entries,selected)}</select></label>`;
}

export function fieldExpedition(s,requested,at,route) {
  const site=Object.hasOwn(ACQUISITION,requested)?requested:'garden';
  const record=ACQUISITION[site], doc=MANUSCRIPTS[record.document];
  const [location,description]=fieldPlaces[site];
  const collected=s.discoveries.includes(site);
  const visit=at(site);
  const title=site==='cache'?'The expedition kit':doc.name;
  const observation=site==='cache'?'The chest holds a copy of Elise’s leaf, a clamp stand and a reaction flask.':doc.description;
  const condition=site==='cache'&&!collected?'Win a bout to open the chest.':site==='ferry'&&!collected?'Raise the catch on the ferry chest to release the cargo.':'';
  let action;
  if(collected) action=`<button class="al-primary" data-act="node" data-node="${doc.nodes[0]}">${icon('book')} Read the manuscript</button>`;
  else if(visit) action=`<button class="al-primary" data-act="discover" data-source="${site}">${site==='cache'?'Take field kit':site==='ferry'?'Take Neri’s notebook':'Collect manuscript'}</button>`;
  else action=route(site,'expedition');
  const places=Object.keys(ACQUISITION).map(id=>[id,fieldPlaces[id][0]]);
  return `<section class="al-fieldwork"><header class="al-section-title"><div><small>${esc(location)}</small><h2>${esc(title)}</h2></div></header>
    <div class="al-field-scene"><figure>${studyImage(site,description)}</figure>
      <article class="al-field-notes">
        ${changePlace('site','Field site',places,site)}
        <p>${esc(observation)}</p>
        ${condition?`<p class="al-field-condition">${esc(condition)}</p>`:''}
        <div class="al-field-action">${action}</div>
        <small class="al-author">${esc(doc.author)}</small>
      </article>
    </div></section>`;
}

function saleRow(id,price,model,present) {
  const item=ITEMS[id];
  const qty=model.quantity[id]||((id==='ethanol'||id==='acetic-acid')?6:1);
  const unit=item.unit==='piece'?'piece':item.unit==='copy'?'copy':'mmol';
  const hint=item.kind==='glassware'? ` title="${esc(item.description)}"`:'';
  return `<div class="al-counter-row"><span class="al-counter-item"${hint}><strong>${esc(item.name)}</strong>
    <small>${price} ${price===1?'coin':'coins'} / ${unit}</small></span>
    <label class="al-counter-qty"><input aria-label="${esc(item.name)} quantity" data-act="quantity" data-change="quantity" data-item="${id}" type="number" min="1" max="48" step="1" value="${qty}"></label>
    <button data-act="buy" data-item="${id}" ${present?'':'disabled'} aria-label="Buy ${esc(item.name)} for ${price*qty} coins">Buy · ${price*qty} c</button></div>`;
}
export function villageShop(s,player,merchant,model,at,route,link) {
  const m=MERCHANTS[merchant] || MERCHANTS.supplier, present=at(m.site);
  const [location,description]=shops[m.site];
  const merchants=Object.values(MERCHANTS).map(v=>[v.id,v.name.split(',')[0]]);
  const rows=Object.entries(m.sells);
  const sales=Object.entries(m.buys).filter(([id])=>s.stock[id]>0);
  let onward='';
  const required=['stand','flask','condenser'];
  if(m.id==='supplier' && (s.stock.ethanol||0)>=6 && (s.stock['acetic-acid']||0)>=6 && required.some(id=>!s.stock[id])) onward=route('glass','shop','Visit Ada for apparatus');
  if(m.id==='glassblower' && required.every(id=>s.stock[id])) onward=route('lab','lab','Visit the workshop');
  return `<section class="al-trading"><header class="al-section-title"><div><small>${esc(location)}</small><h2>${esc(m.name)}</h2></div></header>
    <div class="al-shop-scene"><div class="al-shopkeeper"><figure>${studyImage(m.site,description)}</figure>
      <blockquote>${esc(m.description)}</blockquote>
      ${present?onward:route(m.site,'shop')}
    </div><div class="al-counter">
      ${changePlace('merchant','Merchant',merchants,m.id)}
      ${rows.length ? rows.map(([id,price])=>saleRow(id,price,model,present)).join('') :
      `<p>Mara buys labelled samples and pays a premium for commissioned work.</p>${link('commission','Open commissions')}
      ${s.batches.filter(b=>b.characterized).map(b=>`<div class="al-counter-row"><span class="al-counter-item"><strong>${esc(ITEMS[b.target].name)}</strong><small>${b.amount} mmol · ${b.purity} mol%</small></span><button data-act="sell-batch" data-batch="${esc(b.id)}" ${present?'':'disabled'}>Sell · ${batchMarketPrice(b)} c</button></div>`).join('')}` }
      ${sales.length?`<details class="al-shop-extra"><summary>Sell from your stock</summary><div>${sales.map(([id,price])=>`<button data-act="sell" data-item="${id}" ${present?'':'disabled'}>Sell 1 ${esc(ITEMS[id].name)} · ${price} c</button>`).join('')}</div></details>`:''}
      ${m.id==='supplier'?`<button class="al-shop-note" data-page="analysis">${icon('paper')} Read Ione’s assay order</button>`:''}
      ${m.site==='market'&&!player.haul?`<details class="al-shop-extra"><summary>Courier work</summary><p>Carry Ione’s sealed parcel to Mara for 10 coins.</p>${present?'<button data-act="haul" data-stage="collect">Collect parcel</button>':route('market','shop')}</details>`:''}
      ${player.haul&&m.site==='perfumer'?`<button data-act="haul" data-stage="deliver" ${present?'':'disabled'}>Deliver carried parcel</button>`:''}
    </div></div></section>`;
}
