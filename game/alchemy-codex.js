import {NODES} from '../shared/alchemy-content.js';
import {MANUSCRIPTS} from '../shared/alchemy.js';
import {drawPractice} from './alchemy-practice.js';
import {esc, readable} from './alchemy-plates.js';

export function revealedNodes(state) {
  return new Set(state.documents.flatMap(id => MANUSCRIPTS[id]?.nodes || []));
}

export function drawCodex(model, state, player) {
  const all = Object.values(NODES);
  const revealed = revealedNodes(state);
  const first = all.find(n => revealed.has(n.id) && !player.knowledge[n.id] && n.prerequisites.every(p => player.knowledge[p]));
  const selected = NODES[model.node] || first || all[0];
  model.node = selected.id;
  const branch = selected.branch;
  const branches = [...new Set(all.map(n => n.branch))];
  const own = all.filter(n => n.branch === branch);
  const ids = new Set(own.map(n => n.id));
  const depth = new Map();
  function tier(n) {
    if (!depth.has(n.id)) depth.set(n.id, 1 + Math.max(-1, ...n.prerequisites.filter(k => ids.has(k)).map(k => tier(NODES[k]))));
    return depth.get(n.id);
  }
  const rows = new Map();
  const positions = {};
  for (const n of own) {
    const col = tier(n);
    const row = rows.get(col) || 0;
    rows.set(col, row + 1);
    positions[n.id] = {x: 18 + col * 176, y: 20 + row * 67};
  }
  const width = Math.max(320, 42 + rows.size * 176);
  const height = 26 + Math.max(...rows.values()) * 67;
  function stateOf(id) { return player.knowledge[id] || (revealed.has(id) ? 'discovered' : 'undiscovered'); }
  const lines = own.flatMap(n => n.prerequisites.filter(k => ids.has(k)).map(k => {
    const a=positions[k], b=positions[n.id];
    const x=a.x+146, y=a.y+22, ex=b.x, ey=b.y+22;
    const mid=(x+ex)/2;
    return `<path d="M${x} ${y} C${mid} ${y},${mid} ${ey},${ex} ${ey}" class="${n.id===selected.id?'is-path':''}"/>`;
  })).join('');
  const note = stateOf(selected.id);
  const unmet = selected.prerequisites.filter(id => !player.knowledge[id]);
  const doc = Object.values(MANUSCRIPTS).find(m => m.nodes.includes(selected.id));
  const known = note !== 'undiscovered';
  const next = doc?.nodes.map(id=>NODES[id]).find(n=>n && n.id!==selected.id && !player.knowledge[n.id] && n.prerequisites.every(id=>player.knowledge[id]));
  return `<div class="al-codex">
    <header class="al-section-title"><div><small>Personal manuscript</small><h2>The Alchemical Codex</h2></div><span>${Object.keys(player.knowledge).length} / ${all.length} studied</span></header>
    <div class="al-codex-spread"><div class="al-graph-panel">
      <label class="al-control">Branch<select data-change="branch">${branches.map(b=>`<option value="${esc(b)}"${b===branch?' selected':''}>${esc(readable(b))}</option>`).join('')}</select></label>
      <div class="al-graph-tools"><button data-act="zoom-out" aria-label="Zoom out">−</button><span>${Math.round(model.zoom*100)}%</span><button data-act="zoom-in" aria-label="Zoom in">+</button></div>
      <div class="al-graph-viewport" aria-label="Knowledge tree. Drag to pan or focus a concept." tabindex="0"><div style="width:${width*model.zoom}px;height:${height*model.zoom}px"><div class="al-graph-sheet" style="width:${width}px;height:${height}px;transform:scale(${model.zoom})"><svg width="${width}" height="${height}" aria-hidden="true">${lines}</svg>
      ${own.map(n=>`<button data-act="node" data-node="${n.id}" aria-pressed="${selected.id===n.id}" class="al-node" data-level="${stateOf(n.id)}" style="left:${positions[n.id].x}px;top:${positions[n.id].y}px"><i aria-hidden="true">${stateOf(n.id)==='mastered'?'✦':stateOf(n.id)==='studied'?'✓':''}</i>${esc(n.name)}</button>`).join('')}
      </div></div></div></div>
      <article class="al-reading"><small>${esc(readable(note))}</small><h3>${esc(selected.name)}</h3>
      ${known?`<div class="al-notation">${esc(selected.diagram)}</div><p>${esc(selected.explanation)}</p><p class="al-example">${esc(selected.example)}</p>`:`<p>Find ${esc(doc?.name || 'a relevant manuscript')} to reveal this entry.</p>`}
      ${selected.prerequisites.length?`<div class="al-prereq"><small>Builds on</small>${selected.prerequisites.map(k=>`<button data-act="node" data-node="${k}">${player.knowledge[k]?'✓ ':''}${esc(NODES[k]?.name || readable(k))}</button>`).join('')}</div>`:''}
      ${note==='discovered'?(unmet.length?`<button class="al-primary" data-act="node" data-node="${unmet[0]}">Read ${esc(NODES[unmet[0]]?.name)}</button>`:`<button class="al-primary" data-act="study" data-node="${selected.id}">Study ${esc(selected.name)}</button>`):''}
      ${['studied','mastered'].includes(note)?`<small>In practice</small><p>${esc(selected.application)}</p>`:''}
      ${drawPractice(selected.id,note)}
      ${['studied','mastered'].includes(note)&&next?`<button class="al-primary" data-act="node" data-node="${next.id}">Read ${esc(next.name)} →</button>`:''}
      ${['studied','mastered'].includes(note)&&!next?'<button class="al-primary" data-page="journal">Continue the commission →</button>':''}
      ${note==='undiscovered'?'<button data-page="expedition">Find manuscripts</button>':''}</article>
    </div></div>`;
}

export function bindGraphPan(el) {
  if (!el) return;
  let pointer;
  el.onpointerdown = e => {
    if (e.target.closest('button') || e.pointerType === 'touch') return;
    pointer = {id:e.pointerId,x:e.clientX,y:e.clientY,left:el.scrollLeft,top:el.scrollTop};
    el.setPointerCapture(e.pointerId);
  };
  el.onpointermove = e => {
    if (pointer?.id !== e.pointerId) return;
    el.scrollLeft = pointer.left + pointer.x - e.clientX;
    el.scrollTop = pointer.top + pointer.y - e.clientY;
  };
  el.onpointerup = el.onpointercancel = () => { pointer = null; };
}
