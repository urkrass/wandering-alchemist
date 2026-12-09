const paths = {
  imprint:'<path d="M9 2h6m-5 1v5.3L4.8 16c-1.5 2.3.1 5 2.7 5h9c2.6 0 4.2-2.7 2.7-5L14 8.3V3M7.3 15c2.7-1 5.7 2 9.4 0M12 11.4v7M9 13l3 2 2.7-3"/>',
  external:'<path d="M5.5 18.5 18 6M6 6h12v12"/>',
  next:'<path d="M3 12h17m-6-6 6 6-6 6"/>',
  hanger:'<path d="M9.3 6a2.7 2.7 0 1 1 4.1 2.3c-1 .5-1.4.9-1.4 2.2v.6l8.5 5a1.5 1.5 0 0 1-.8 2.8H4.3a1.5 1.5 0 0 1-.8-2.8l8.5-5"/>',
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
