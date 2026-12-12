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
  market:['Market square','Ione’s reagent stall','Ione beside her labelled reagent bottles'],
  glass:['Market square','Ada’s glass cart','Ada at the counter with her blown glass vessels'],
  library:['Reading stand','Lucia’s bookstall','Lucia with a ledger open on her bookstall'],
  perfumer:['Perfumery','Mara’s orders','Mara meeting a traveller at her perfumery']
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
  return `<label class="al-change-place"><span>${esc(label)}</span>${icon('right')}<select data-change="${kind}">${options(entries,selected)}</select></label>`;
}

export function fieldExpedition(s,requested,at,route) {
  const site=Object.hasOwn(ACQUISITION,requested)?requested:'garden';
  const doc=MANUSCRIPTS[ACQUISITION[site].document];
  const [location,description]=fieldPlaces[site];
  const collected=s.discoveries.includes(site);
  const title=site==='cache'?'The expedition kit':doc.name;
  const observation={
    cache:'Inside the chest are Elise’s notes, a clamp stand and a reaction flask.',
    garden:'Beside a sketch of a blossom, Elise drew the bonds that join an alcohol and a carboxylic acid.',
    library:'Inès pressed leaves beside her drawings to show how small groups fit into a larger molecule.',
    ferry:'Tide marks on two flasks show how liquids of different polarities can settle into layers.'
  }[site];
  const condition=!collected && {cache:'Win a bout to open the chest.',ferry:'Lift the latch on the ferry chest to release the cargo.'}[site];
  let action;
  if(collected) action=`<button class="al-primary" data-act="node" data-node="${doc.nodes[0]}">${icon('book')} Read the manuscript</button>`;
  else if(at(site)) action=`<button class="al-primary" data-act="discover" data-source="${site}">${site==='cache'?'Take field kit':site==='ferry'?'Take Neri’s notebook':'Collect manuscript'}</button>`;
  else action=route(site,'expedition','Walk to the '+location.toLowerCase());
  const places=Object.keys(ACQUISITION).map(id=>[id,fieldPlaces[id][0]]);
  return `<section class="al-fieldwork"><header class="al-section-title"><div><small>${esc(location)}</small><h2>${esc(title)}</h2></div></header>
    <figure>${studyImage(site,description)}</figure>
    <article class="al-field-notes">
      <p>${esc(observation)}</p>
      ${condition?`<p class="al-field-condition">${esc(condition)}</p>`:''}
      <div class="al-field-action">${action}${changePlace('site','Other field sites',places,site)}</div>
    </article></section>`;
}

const coins=n=>`${n} ${n===1?'coin':'coins'}`;

function saleRow(id,price,model,present) {
  const item=ITEMS[id];
  const qty=model.quantity[id]||((id==='ethanol'||id==='acetic-acid')?6:1);
  const unit=item.unit==='piece'||item.unit==='copy'?'each':'per mmol';
  const hint=item.kind==='glassware'? ` title="${esc(item.description)}"`:'';
  return `<div class="al-counter-row"><span class="al-counter-item"${hint}><strong>${esc(item.name)}</strong>
    <small>${coins(price)} ${unit}</small></span>
    <input aria-label="${esc(item.name)} quantity" data-act="quantity" data-change="quantity" data-item="${id}" type="number" min="1" max="48" step="1" value="${qty}">
    <b class="al-counter-total">${price*qty}</b>
    ${present?`<button data-act="buy" data-item="${id}" aria-label="Buy ${esc(item.name)} for ${coins(price*qty)}">Buy</button>`:''}</div>`;
}
export function villageShop(s,player,merchant,model,at,route,link) {
  const m=MERCHANTS[merchant] || MERCHANTS.supplier, present=at(m.site);
  const [location,title,description]=shops[m.site];
  const merchants=Object.values(MERCHANTS).map(v=>[v.id,v.name.split(',')[0]]);
  const rows=Object.entries(m.sells);
  const sales=Object.entries(m.buys).filter(([id])=>s.stock[id]>0);
  let onward='';
  const required=['stand','flask','condenser'];
  if(m.id==='supplier' && (s.stock.ethanol||0)>=6 && (s.stock['acetic-acid']||0)>=6 && required.some(id=>!s.stock[id])) onward=route('glass','shop','Visit Ada');
  if(m.id==='glassblower' && required.every(id=>s.stock[id])) onward=route('lab','lab','Go to workshop');
  const batches=s.batches.filter(b=>b.characterized);
  const action=present?onward:route(m.site,'shop','Visit '+m.name.split(',')[0]);
  return `<section class="al-trading${!rows.length&&!batches.length&&!player.haul?' al-shop-intro':''}"><header class="al-section-title"><div><small>${esc(location)}</small><h2>${esc(title)}</h2></div></header>
    <div class="al-shopkeeper">
      <figure>${studyImage(m.site,description)}</figure>
      <blockquote>${esc(m.description)}</blockquote>
    </div>
    <div class="al-counter${present?' al-counter-open':''}">
      ${rows.length ? `<div class="al-counter-head"><span>${{supplier:'Reagents',glassblower:'Apparatus',bookseller:'Manuscripts'}[m.id]}</span><span>Qty</span><span class="al-counter-total">Coins</span></div>
      ${rows.map(([id,price])=>saleRow(id,price,model,present)).join('')}` :
      `<p>Mara pays extra for samples that match her commissions.</p>
      ${present?link('commission','Open commissions'):'<button class="al-shop-note" data-page="commission">View commissions</button>'}
      ${batches.map(b=>`<div class="al-counter-row"><span class="al-counter-item"><strong>${esc(ITEMS[b.target].name)}</strong><small>${b.amount} mmol · ${b.purity} mol%</small></span><button data-act="sell-batch" data-batch="${esc(b.id)}" ${present?'':'disabled'}>Sell for ${coins(batchMarketPrice(b))}</button></div>`).join('')}` }
      ${sales.length?`<details class="al-shop-extra"><summary>Sell from your stock</summary><div>${sales.map(([id,price])=>`<button data-act="sell" data-item="${id}" ${present?'':'disabled'}>Sell 1 ${esc(ITEMS[id].name)} <b>${coins(price)}</b></button>`).join('')}</div></details>`:''}
      ${m.id==='supplier'?`<button class="al-shop-note" data-page="analysis">${icon('paper')} Ione’s assay order</button>`:''}
      ${m.site==='market'&&!player.haul?`<details class="al-shop-extra al-courier"><summary>Courier work</summary><p>Carry Ione’s sealed parcel to Mara for 10 coins.</p>${present?'<button data-act="haul" data-stage="collect">Collect parcel</button>':route('market','shop','Visit Ione')}</details>`:''}
      ${player.haul&&m.site==='perfumer'?`<button data-act="haul" data-stage="deliver" ${present?'':'disabled'}>Deliver carried parcel</button>`:''}
    </div>
    <div class="al-shop-actions">${action}${changePlace('merchant','Other shops',merchants,m.id)}</div>
  </section>`;
}
