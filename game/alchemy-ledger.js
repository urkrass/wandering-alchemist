import {COMMISSIONS, ITEMS, MANUSCRIPTS, MERCHANTS} from '../shared/alchemy.js';
import {COMPOUNDS} from '../shared/alchemy-content.js';
import {esc, molecule, readable} from './alchemy-plates.js';
import {coin, icon} from './quest-plates.js';
import {packArt} from './pack-art.js';
import './alchemy-ledger.css';

const ferryStill = new URL('./art/loading-ferry.webp', import.meta.url).href;
const perfumeStill = new URL('./art/chapter-still.webp', import.meta.url).href;
const fractionStill = new URL('./art/worktable/split-sample.webp', import.meta.url).href;
const marketStill = new URL('./art/fieldwork/market.webp', import.meta.url).href;

const letters = {
  'ferry-essence': {
    image: perfumeStill, alt: 'Elise’s perfume bottle beside a curl of orange peel and lavender.',
    text: 'Save me a little ester from your first reaction. Label the bottle with what you found.'
  },
  'clear-fraction': {
    image: fractionStill, alt: 'The separating funnel with the two receiving vessels at the workshop.',
    text: 'This time, send the ester-rich fraction. I want the sample you collected in the receiver.'
  },
  'recovery-note': {
    image: ferryStill, alt: 'The ferry at its wooden landing by the sluice wheel.',
    text: 'For the return voyage I need the acid you recovered from the ester. Send a labelled sample.'
  }
};
const itemName = id => ITEMS[id]?.name || readable(id);
const quantity = (id, n) => {
  const unit = ITEMS[id]?.unit;
  if (unit === 'portion') return n + (n === 1 ? ' portion' : ' portions');
  if (unit === 'piece') return n + (n === 1 ? ' piece' : ' pieces');
  if (unit === 'copy') return n + (n === 1 ? ' copy' : ' copies');
  return n + ' ' + esc(unit);
};
const option = (id, name, value) => `<option value="${esc(id)}"${id === value ? ' selected' : ''}>${esc(name)}</option>`;

function orderAction(order, state, at, route, offerBatch) {
  if (state.commissions.includes(order.id)) return '';
  if (order.requires && !state.commissions.includes(order.requires)) {
    return `<button class="al-primary" data-act="order" data-order="${order.requires}">First complete ‘${esc(COMMISSIONS[order.requires].name)}’</button>`;
  }
  const batches = state.batches.filter(batch => batch.characterized);
  if (!batches.length) return '<button class="al-primary" data-page="experiment">Prepare a sample</button>';
  if (state.inspection !== state.layoutRevision) {
    return at('lab') ? '<button class="al-primary" data-act="inspect">Inspect workshop</button>' : route('lab', 'commission', 'Visit the plot for inspection');
  }
  const merchant = MERCHANTS[order.merchant];
  if (!at(merchant.site)) return route(merchant.site, 'commission', 'Take the sample to Mara');
  if (batches.length === 1) {
    const [batch] = batches;
    return `<button class="al-primary" data-act="deliver" data-batch="${esc(batch.id)}" data-order="${order.id}">Offer ${esc(itemName(batch.target))} · ${batch.amount} mmol · ${batch.purity} mol%</button>`;
  }
  return `<label class="commission-batch">Sample to offer
    <select data-change="offer-batch">${batches.map((batch, i) => option(batch.id, (i+1)+'. '+itemName(batch.target)+' · '+batch.amount+' mmol · '+batch.purity+' mol%', offerBatch)).join('')}</select>
  </label><button class="al-primary" data-act="deliver" data-order="${order.id}">Offer sample</button>`;
}

export function drawOrders(selectedOrder, state, at, route, offerBatch) {
  const order = COMMISSIONS[selectedOrder] || Object.values(COMMISSIONS)[0];
  const letter = letters[order.id] || {image:perfumeStill, alt:'The perfumer’s flacon', text:order.description};
  const done = state.commissions.includes(order.id);
  return `<section class="commission-leaf">
    <header class="al-section-title"><div><small>Mara’s order desk</small><h2>${esc(order.name)}</h2></div></header>
    <div class="commission-spread">
      <figure class="commission-letter">
        <img class="commission-scene${letter.image===perfumeStill?' commission-flacon':''}" src="${letter.image}" alt="${esc(letter.alt)}">
        <figcaption>“${esc(letter.text)}”</figcaption>
      </figure>
      <article class="commission-request">
        <div class="commission-target"><h3>${esc(itemName(order.target))}</h3><p>${esc(readable(order.process))}</p></div>
        <dl class="commission-terms">
          <div><dt>Minimum amount</dt><dd>${order.minimum} mmol</dd></div>
          <div><dt>Minimum mole fraction</dt><dd>${order.purity} mol%</dd></div>
          <div class="commission-pay"><dt>Base payment</dt><dd>${coin} ${order.price} coins</dd></div>
        </dl>
        <div class="commission-actions">${done ? `<strong class="commission-signed">${icon('check')} Delivered to Mara</strong>` : orderAction(order, state, at, route, offerBatch)}</div>
      </article>
    </div>
    <details class="commission-index">
      <summary><span>Other commissions</span><span>Back to this order</span>${icon('right')}</summary>
      <nav aria-label="Available commissions">${Object.values(COMMISSIONS).filter(other => other.id !== order.id).map(other => `
        <button data-act="order" data-order="${other.id}"><img src="${letters[other.id].image}" alt=""><span>${esc(other.name)}<small>${esc(readable(other.process))}</small></span>
          ${state.commissions.includes(other.id) ? `<small>Delivered</small>${icon('check')}` : `<small>${coin} ${other.price} coins</small>${icon('right')}`}</button>`).join('')}
        <button data-page="analysis"><img src="${marketStill}" alt=""><span>Ione’s unlabelled consignment<small>Assay</small></span>${icon('right')}</button>
      </nav>
    </details>
  </section>`;
}

function stockRows(entries, atLab, direction) {
  const action = direction === 'withdraw' ? 'Carry 1' : 'Store 1';
  return entries.map(([id, n]) => {
    const name = esc(itemName(id));
    const label = `<span>${name}</span><b>${quantity(id, n)}</b>`;
    return `<li class="stock-entry">
      ${packArt(id)}
      ${COMPOUNDS[id] ? `<button class="stock-entry-name" data-act="compound" data-id="${id}">${label}</button>` : `<span class="stock-entry-name">${label}</span>`}
      ${atLab && ITEMS[id]?.kind !== 'document' ? `<button data-act="transfer" data-direction="${direction}" data-item="${id}" aria-label="${action} ${name}">${action}</button>` : ''}
    </li>`;
  }).join('');
}

function stockExtras(state, player, chapter, atLab) {
  const carried = Object.entries(player.satchel || {}).filter(([,count]) => count > 0);
  const waste = Object.entries(state.waste || {}).filter(([,count]) => count > 0);
  const specimens = (chapter?.items || []).filter(id => ['orange','lavender','vanilla'].includes(id));
  const groups = ['alkenes','alcohols','aldehydes','ethers','phenols'];
  return `
    ${carried.length ? `<h3>Your satchel</h3><ul class="stock-list">${stockRows(carried, atLab, 'deposit')}</ul>` : ''}
    ${state.batches.length ? `<h3>Sealed batches</h3><ul>${state.batches.map(batch => `<li class="stock-entry stock-batch"><span>${batch.characterized ? esc(itemName(batch.target)) : 'Unidentified sample'}</span><b>${batch.amount} mmol</b>
      ${batch.characterized ? `<button data-page="commission">Orders</button><button data-act="discard" data-batch="${esc(batch.id)}">Send to waste</button>` : '<button data-act="observe">Examine</button>'}</li>`).join('')}</ul>` : ''}
    ${state.documents.length ? `<details><summary>Manuscript shelf</summary><ul>${state.documents.map(id => `<li><button data-act="node" data-node="${esc(MANUSCRIPTS[id]?.nodes[0])}">${packArt(id)}${esc(MANUSCRIPTS[id]?.name)}</button></li>`).join('')}</ul></details>` : ''}
    ${player.journal?.length ? `<details><summary>Recorded observations</summary>${player.journal.map(entry => `<p>${esc(readable(entry.process))} · ${esc(itemName(entry.target))} · ${entry.amount} mmol · ${entry.purity} mol%</p>`).join('')}</details>` : ''}
    ${waste.length ? `<details><summary>Waste ledger</summary>${waste.map(([id,n]) => `<p>${esc(itemName(id))} · ${n} mmol</p>`).join('')}</details>` : ''}
    ${specimens.length && player.knowledge['functional-groups'] ? `<details><summary>Field specimens</summary>${specimens.map(id => `<label class="al-control">${esc(readable(id))}<select data-change="identify" data-sample="${id}"><option value="">Identify a group</option>${groups.map(k => option(k,readable(k),'')).join('')}</select></label>`).join('')}</details>` : ''}`;
}

function referenceSlip(compound) {
  return `<div class="stock-reference">
    <figure class="reference-plate">${molecule(compound)}<figcaption>${esc(compound.formula)}</figcaption></figure>
    <article class="reference-copy">
      <div><h3>${esc(compound.classification)}</h3><p>${esc(compound.property)}</p></div>
      <details><summary>Handling &amp; storage</summary><p>${esc([].concat(compound.hazards || []).join('. '))}. ${esc(compound.storage)}</p></details>
      <details><summary>Structure &amp; sources</summary><p>${esc(compound.structure)}<br>SMILES <code>${esc(compound.smiles)}</code></p>${compound.groups?.length ? `<p>${esc(compound.groups.join(' · '))}</p>` : ''}
      <div class="al-reference-links">${(compound.sources || []).map(url => {
        const domain = new URL(url).hostname;
        const source = domain.includes('nist.gov') ? 'NIST Chemistry WebBook' : domain.includes('cdc.gov') ? 'NIOSH Pocket Guide' : domain.includes('pubchem') ? 'PubChem' : domain;
        return `<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(source)}</a>`;
      }).join('')}</div></details>
      <select class="reference-lookup" data-change="compound" aria-label="Find a compound">
        <option value="" selected disabled hidden>Find another compound</option>
        ${Object.values(COMPOUNDS).map(c => option(c.id,c.name,'')).join('')}
      </select>
    </article></div>`;
}

export function drawStock(model, state, player, chapter, at, route) {
  const reference = model.stockLeaf === 'reference';
  const compound = COMPOUNDS[model.compound] || Object.values(COMPOUNDS)[0];
  const holdings = Object.entries(state.stock).filter(([,count]) => count > 0);
  const atLab = at('lab');
  const extras = stockExtras(state, player, chapter, atLab).trim();
  const contents = holdings.length ? `<h3>Materials &amp; glassware</h3><ul class="stock-list">${stockRows(holdings, atLab, 'withdraw')}</ul>`
    : `<h3>The shelves are empty</h3><p>Ione keeps measured reagents at her market stall.</p>${at('market') ? '<button class="al-primary" data-act="choose-merchant" data-merchant="supplier">Speak to Ione</button>' : route('market', 'shop', 'Visit Ione’s stall')}`;
  return `<section class="stockroom-leaf">
    <header class="al-section-title"><div><small>${reference ? 'Stockroom' : 'The workshop'}</small><h2>${reference ? esc(compound.name) : 'Stockroom'}</h2></div></header>
    <nav class="stock-leaves" aria-label="Stockroom pages"><button data-act="stock-leaf" data-leaf="shelves" aria-pressed="${!reference}">Shelves</button>
      <button data-page="gather">Field samples</button>
      <button data-act="stock-leaf" data-leaf="reference" aria-pressed="${reference}">Compounds</button></nav>
    ${reference ? referenceSlip(compound) : `<div class="stock-spread ${holdings.length ? 'is-stocked' : 'is-empty'}">
      ${holdings.length ? '' : `<img class="stores-picture" src="${marketStill}" alt="Ione at her reagent stall">`}
      <article class="store-manifest">${contents}</article>
      ${extras ? `<aside class="store-manifest store-extras">${extras}</aside>` : ''}
    </div>`}
  </section>`;
}
