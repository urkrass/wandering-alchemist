import './onboarding.css';

const completionKey = 'first-ferry:controls-complete:v1';
const cap = key => '<kbd>' + key + '</kbd>';
const steps = [
  {
    title: 'Walk the village',
    copy: 'Use ' + cap('WASD') + ' or the arrow keys. Click or tap a path to walk there.',
    // A pair of hobnailed soles on a winding, dotted footpath.
    drawing: `<path class="cc-line" stroke-dasharray="2 3.8" d="M10 66q-1-12 15-16t14-16Q39 21 60 14"/>
      <g transform="translate(21 45) rotate(-29)">
        <path class="cc-teal" d="M-5-9q-3-5-1-11t6-6q5 0 6 7t-3 13l-5 4z"/>
        <path class="cc-teal" d="m-3 1 6-3 1 5q1 3-2 5-4 2-5-2z"/>
        <path class="cc-cut" d="m-4-16 7-4m-7 8 8-5m-6 8 5-3"/>
      </g>
      <g transform="translate(46 35) rotate(21)">
        <path class="cc-rust" d="M-4-10q-4-6-2-12t6-6q5 0 6 8t-3 13l-4 3z"/>
        <path class="cc-rust" d="m-2 0 5-2 1 5q0 5-4 5-2 0-3-3z"/>
        <path class="cc-cut" d="m-4-19 8-3m-8 7 8-4m-6 8 5-3"/>
      </g>
      <path class="cc-line" d="m48 63 3-3m-1 4 4-2M8 30l3-1m-2-1 2-2M55 48l4 .4"/>`
  },
  {
    title: 'Look closer',
    copy: 'Approach a person or object. Press ' + cap('E') + ' or tap their name to inspect.',
    // An inspection glass enlarges a small pressed leaf.
    drawing: `<path class="cc-line" d="m5 44 7-1m-6 5 8-3m47-29 4-3m-6 0 2-5M8 15l4 3m1-10 2 4"/>
      <path class="cc-rust" d="m38 42 4-4 17 18q2 3 0 6-3 3-6 0z"/>
      <path class="cc-cut" d="m44 45 12 14m-3 0 2-2"/>
      <circle class="cc-teal" cx="29" cy="30" r="20"/><circle class="cc-paper" cx="29" cy="30" r="16.7"/>
      <path class="cc-line" d="M17 26q3-9 12-10m11 19q-2 5-5 7"/>
      <path class="cc-teal" d="M20 35q1-10 17-13-2 15-15 15z"/>
      <path class="cc-cut" d="m20 37 14-12m-9 8v-4m3 2 5 .2m-2-3v-2"/>
      <path class="cc-line" d="m19 38 5-4"/>`
  },
  {
    title: 'Find your way',
    copy: 'Open the village map with ' + cap('M') + ' or the field folio with ' + cap('J') + '. Both are at the top right.',
    // An unfolded survey showing a stream, ferryman’s route and destination.
    drawing: `<path class="cc-paper" d="m7 17 17-7 18 7 15-6 6 39-18 10-18-8-16 8z"/>
      <path class="cc-line" d="m24 10 3 42m15-35 3 43m-35-5 16-8m21 8 12-7"/>
      <path d="m11 42 8-7 6-1 9-5 7-1 7-7 10-3" fill="none" stroke="#749895" stroke-width="3.1"/>
      <path class="cc-line" stroke-dasharray="1.5 3" d="m15 48 6-5q5-5 12-4t10-9l7-7"/>
      <path class="cc-rust" d="m47 22 5-6 5 2-6 7z"/>
      <path class="cc-line" d="m14 22 5-2 1 4-5 2zm15 18 3-1 1 2-4 1zm6 4 4-1 1 3-4 2zm17-8 4-2 1 2-4 2z"/>
      <circle class="cc-rust" cx="15" cy="48" r="2"/>`
  }
];
function illustration(paths) {
  return '<svg viewBox="0 0 68 74" aria-hidden="true" focusable="false">' + paths + '</svg>';
}
function completed() {
  try { return localStorage.getItem(completionKey) === 'yes'; } catch { return false; }
}
export function createControlsCoach({mount,player}) {
  const card = document.createElement('aside');
  card.className = 'controls-coach';
  card.hidden = true;
  card.setAttribute('aria-label','Village controls');
  card.innerHTML = '<header><span>Village controls</span><span class="cc-count"></span></header>' +
    '<div class="cc-lesson"><div class="cc-figure" aria-hidden="true"></div>' +
    '<div class="cc-instructions" aria-live="polite" aria-atomic="true"><h3></h3><p></p></div></div>' +
    '<footer><button type="button" class="cc-skip">Skip guide</button><button type="button" class="cc-next"></button></footer>';
  mount.append(card);
  const find = selector => card.querySelector(selector);
  const heading = document.querySelector('#heading');
  const caption = document.querySelector('#caption');
  const toast = document.querySelector('#toasts');
  const sheet = document.querySelector('#sheet');
  const folioMount = document.querySelector('#chapter-root');
  const next = find('.cc-next');
  let stage = -1;
  let timer;
  let disposed = false;
  let originX, originZ, walkRequested;
  const inputs = new AbortController();
  const listen = {capture:true,signal:inputs.signal};
  document.querySelector('#village')?.addEventListener('pointerdown',e => {
    if (e.button === 0 && stage === 0) walkRequested = true;
  },listen);
  window.addEventListener('keydown',e => {
    if (stage === 0 && /^(Key[WASD]|Arrow(Up|Left|Down|Right))$/.test(e.code)) walkRequested = true;
  },listen);
  function render() {
    const lesson = steps[stage];
    find('.cc-count').textContent = (stage + 1) + ' / ' + steps.length;
    find('.cc-figure').innerHTML = illustration(lesson.drawing);
    find('h3').textContent = lesson.title;
    find('p').innerHTML = lesson.copy;
    next.textContent = stage === 2 ? 'Done' : 'Next';
    next.setAttribute('aria-label',stage === 2 ? 'Finish controls guide' : 'Next control');
  }
  function finish() {
    const heldFocus = card.contains(document.activeElement);
    stage = -1;
    card.hidden = true;
    clearInterval(timer);
    try { localStorage.setItem(completionKey,'yes'); } catch {}
    if (heldFocus) document.querySelector('#village')?.focus({preventScroll:true});
  }
  function advance() {
    if (stage < 0) return;
    if (stage === steps.length - 1) { finish(); return; }
    stage++;
    render();
  }
  function place() {
    if (heading) {
      const a = heading.getBoundingClientRect(), b = mount.getBoundingClientRect();
      card.style.left = Math.max(0,a.left - b.left) + 'px';
      card.style.top = Math.max(0,a.bottom - b.top + 7) + 'px';
    }
  }
  function overlaps(a,b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }
  function check() {
    if (stage < 0 || document.hidden) return;
    const folio = folioMount?.querySelector('.wa-chapter:not([hidden])');
    const journal = !!folio?.querySelector('.wa-chapter-tabs');
    const map = sheet?.open && sheet.querySelector('.map-wrap');
    const walking = player?.animation === 'walk' || player?.animation === 'run';
    if (stage === 0 && (walking || walkRequested) && Math.hypot(player.x-originX,player.z-originZ) >= .4) advance();
    if (stage === 1 && folio && !journal) advance();
    if (stage === 2 && (journal || map)) { finish(); return; }
    const blocked = !!(folio || sheet?.open || document.querySelector('.physical-bench:not([hidden]),dialog[open]'));
    card.hidden = blocked;
    if (!blocked) {
      const bounds = card.getBoundingClientRect();
      const occluded = (caption && !caption.hidden && overlaps(bounds,caption.getBoundingClientRect())) ||
        (toast?.textContent && overlaps(bounds,toast.getBoundingClientRect()));
      card.classList.toggle('cc-covered',!!occluded);
    }
  }
  function replay() {
    if (disposed) return;
    clearInterval(timer);
    stage = 0;
    walkRequested = false;
    originX = player?.x; originZ = player?.z;
    render();
    place();
    check();
    timer = setInterval(check,160);
  }
  find('.cc-skip').onclick = finish;
  next.onclick = () => { advance(); check(); };
  const size = new ResizeObserver(place);
  size.observe(mount);
  if (heading) size.observe(heading);
  const layers = new MutationObserver(check);
  if (sheet) layers.observe(sheet,{attributes:true,attributeFilter:['open']});
  if (folioMount) layers.observe(folioMount,{subtree:true,attributes:true,attributeFilter:['hidden']});
  if (!completed()) replay();
  return {replay,dispose(){
    disposed = true;
    clearInterval(timer);
    inputs.abort();
    size.disconnect();
    layers.disconnect();
    card.remove();
  }};
}
