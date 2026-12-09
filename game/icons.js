const paths = {
  sound:'<path d="M3 9h4l5-4v14l-5-4H3zM15 8q5 4 0 8M18 5q8 7 0 14"/>',
  people:'<circle cx="8" cy="8" r="3"/><path d="M2 19v-2a6 6 0 0 1 12 0v2M15 5a3 3 0 0 1 0 6M16 13a6 6 0 0 1 6 6"/>',
  book:'<path d="M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2zM12 6v15"/>',
  map:'<path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15M16 6v15"/>',
  settings:'<path d="M3 7h6m4 0h8M3 17h11m4 0h3"/><circle cx="11" cy="7" r="2.5"/><circle cx="16" cy="17" r="2.5"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>'
};
export function installIcons(root=document) {
  root.querySelectorAll('[data-icon]').forEach(el=>{
    el.innerHTML='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[el.dataset.icon]||'')+'</svg>';
  });
}
