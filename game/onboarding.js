import '@material/web/ripple/ripple.js';
import './onboarding.css';

const completionKey = 'first-ferry:controls-complete:v1';
const directions = [
  {
    title: 'Walk the village',
    copy: 'Tap a path, or use WASD or the arrow keys.',
    drawing: '<g stroke="currentColor" stroke-width="1.5" fill="none"><rect x="17" y="2" width="14" height="14" rx="3"/><rect x="1" y="18" width="14" height="14" rx="3"/><rect x="17" y="18" width="14" height="14" rx="3"/><rect x="33" y="18" width="14" height="14" rx="3"/></g><g fill="currentColor" text-anchor="middle" font-size="9" font-weight="650"><text x="24" y="12">W</text><text x="8" y="28">A</text><text x="24" y="28">S</text><text x="40" y="28">D</text></g>'
  },
  {
    title: 'Look closer',
    copy: 'Walk up to a person or object. Tap its name or press E.',
    drawing: '<path d="M4 7h28a5 5 0 0 1 5 5v1h-7a3 3 0 0 0-3 3v7H13l-7 5v-6a4 4 0 0 1-4-4v-7a4 4 0 0 1 2-4z" fill="none" stroke="currentColor" stroke-width="1.7"/><circle fill="currentColor" cx="11" cy="15" r="1.5"/><circle fill="currentColor" cx="17" cy="15" r="1.5"/><circle fill="currentColor" cx="23" cy="15" r="1.5"/><rect x="29" y="15" width="17" height="17" rx="4" fill="currentColor"/><text x="37.5" y="27.5" fill="var(--md-sys-color-primary-container)" text-anchor="middle" font-size="12" font-weight="650">E</text>'
  },
  {
    title: 'Find your way',
    copy: 'Open the village map or your field folio.',
    drawing: '<path d="m5 7 10-3 10 4 11-3v21l-10 4-11-4-10 3zM15 4v22m10-18v22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M40 14c0 3-4.2 7.4-4.2 7.4S31.5 17 31.5 14a4.25 4.25 0 1 1 8.5 0z" fill="currentColor" stroke="var(--md-sys-color-primary-container)" stroke-width="1.3"/><circle cx="35.75" cy="13.6" r="1.2" fill="var(--md-sys-color-primary-container)"/>'
  }
];
const svg = paths => '<svg viewBox="0 0 48 34" aria-hidden="true" focusable="false">' + paths + '</svg>';
function shortcut(label,key,target) {
  return '<button class="cc-shortcut" type="button" data-trigger="' + target + '" aria-label="Open ' + label.toLowerCase() + ' from guide">' + label + '<kbd>' + key + '</kbd><md-ripple></md-ripple></button>';
}
function completed() {
  try { return localStorage.getItem(completionKey) === 'yes'; } catch { return false; }
}
export function createControlsCoach({mount,player}) {
  const card = document.createElement('aside');
  card.className = 'controls-coach';
  card.hidden = true;
  card.setAttribute('aria-label','Village controls');
  card.innerHTML = '<header><div class="cc-figure" aria-hidden="true"></div><span class="cc-count"></span></header>' +
    '<div class="cc-instructions" aria-live="polite" aria-atomic="true"><h3></h3><p></p></div>' +
    '<div class="cc-shortcuts" hidden>' + shortcut('Map','M','#map-btn') + shortcut('Folio','J','#journal-btn') + '</div>' +
    '<footer><button type="button" class="cc-skip md-action">Skip guide<md-ripple></md-ripple></button>' +
    '<button type="button" class="cc-next md-action tonal"><span></span><md-ripple></md-ripple></button></footer>';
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
    const lesson = directions[stage];
    find('.cc-count').textContent = 'Step ' + (stage + 1) + ' of ' + directions.length;
    find('.cc-figure').innerHTML = svg(lesson.drawing);
    find('h3').textContent = lesson.title;
    find('p').textContent = lesson.copy;
    find('.cc-shortcuts').hidden = stage !== 2;
    next.querySelector('span').textContent = stage === 2 ? 'Done' : 'Next';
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
    if (stage === directions.length - 1) { finish(); return; }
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
  find('.cc-shortcuts').addEventListener('click',event => {
    const trigger = event.target.closest('button')?.dataset.trigger;
    if (trigger) document.querySelector(trigger)?.click();
  });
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
