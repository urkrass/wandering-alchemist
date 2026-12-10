const paths = {
  chevron:'<path d="m9 6 6 6-6 6"/>',
  route:'<circle cx="6" cy="17" r="2.3"/><circle cx="18" cy="6" r="2.3"/><path d="M8.5 17H15a3 3 0 0 0 0-6H9a2.5 2.5 0 0 1 0-5h6"/>',
  touch:'<path d="M9 12V5a1.5 1.5 0 0 1 3 0v5h4.5a3 3 0 0 1 3 3v2a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-3.4-4.5a1.5 1.5 0 0 1 2.3-1.9L9 14"/>',
  music:'<path d="M9 16V6l11-2v10M9 10l11-2"/><ellipse cx="6.2" cy="17" rx="2.8" ry="2.3"/><ellipse cx="17.2" cy="15" rx="2.8" ry="2.3"/>',
  ambience:'<path d="m8 3-5 7h3l-4 5h12l-4-5h3zM8 15v5m9-16 4 6h-2l3 5h-6m1 0v5"/>',
  effects:'<path d="M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4"/>',
  voice:'<path d="M3 4h18v13h-9l-5 4v-4H3zM7 9h10m-10 4h6"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.3 1.8c-1.4 1-1.8 1.3-1.8 3m0 2v.25"/>',
  imprint:'<path d="M9 2h6m-5 1v5.3L4.8 16c-1.5 2.3.1 5 2.7 5h9c2.6 0 4.2-2.7 2.7-5L14 8.3V3M7.3 15c2.7-1 5.7 2 9.4 0M12 11.4v7M9 13l3 2 2.7-3"/>',
  external:'<path d="M5.5 18.5 18 6M6 6h12v12"/>',
  next:'<path d="M3 12h17m-6-6 6 6-6 6"/>',
  hanger:'<path d="M9.3 6a2.7 2.7 0 1 1 4.1 2.3c-1 .5-1.4.9-1.4 2.2v.6l8.5 5a1.5 1.5 0 0 1-.8 2.8H4.3a1.5 1.5 0 0 1-.8-2.8l8.5-5"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3zM15 8q5 4 0 8M18 5q8 7 0 14"/>',
  people:'<circle cx="8" cy="8" r="3"/><path d="M2 19v-2a6 6 0 0 1 12 0v2M15 5a3 3 0 0 1 0 6M16 13a6 6 0 0 1 6 6"/>',
  book:'<path d="M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2zM12 6v15"/>',
  pack:'<path d="M5 10a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M7 11l5 3 5-3m-5 3v3"/>',
  map:'<path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15M16 6v15"/>',
  settings:'<path d="M3 7h6m4 0h8M3 17h11m4 0h3"/><circle cx="11" cy="7" r="2.5"/><circle cx="16" cy="17" r="2.5"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>'
};
export function installIcons(root=document) {
  root.querySelectorAll('[data-icon]').forEach(el=>{
    el.innerHTML='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[el.dataset.icon]||'')+'</svg>';
  });
}
