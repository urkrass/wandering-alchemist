// Technical plates use explicit geometry, so the scientific labels stay legible at every zoom.
export const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
export const readable = value => String(value || '').replaceAll('-', ' ').replace(/^./, char => char.toUpperCase());

export function molecule(compound, accessibleName) {
  const drawing = compound?.drawing;
  if (!drawing) return `<span class="al-structure-text">${esc(compound?.structure || compound?.formula)}</span>`;
  return `<svg class="al-structure" viewBox="${esc(drawing.viewBox)}" role="img" aria-label="${esc(accessibleName || compound.name + ' structure: ' + compound.structure)}">
    <g stroke="currentColor" stroke-width="2.4" stroke-linecap="round">${drawing.bonds.map(b => `<line x1="${b.x1}" x2="${b.x2}" y1="${b.y1}" y2="${b.y2}"/>`).join('')}</g>
    <g fill="currentColor" font-family="system-ui" font-size="14" text-anchor="middle" dominant-baseline="central">${drawing.labels.map(l => `<text x="${l.x}" y="${l.y}">${esc(l.text)}</text>`).join('')}</g></svg>`;
}

const shapes = {
  stand: `<path d="m52 176 57-14 58 7-54 16z" fill="#63756e"/><path d="M77 168V31h5v136" fill="#929b87"/><path d="M79 59h56m-56 4h50" fill="none"/><circle cx="83" cy="61" r="4" fill="#b68445"/>`,
  flask: `<path d="M126 99v15c0 8-24 14-24 33 0 13 11 20 28 20s28-7 28-20c0-19-24-25-24-33V99z" fill="#dee7d9" fill-opacity=".72"/>
    <path class="al-liquid" d="M107 143q10-4 23 0t23 0c5 13-4 20-23 20s-27-8-23-20" fill="#d3a359" stroke="#ab834d"/>
    <path d="M111 148c0-8 7-16 11-19m5-23h6" fill="none" stroke="#fff9df" stroke-width="2.6"/>`,
  condenser: `<path d="M125 99V37h10v62" fill="#e8ecdb"/><path d="m124 47-10-6-2 4 11 7v30l-10 6 2 4 11-6h12V48z" fill="#b8d3c7" fill-opacity=".86"/>
    <path d="M128 45v48m5-45v36" fill="none" stroke="#719c98"/><path d="M124 37h12m-13 63h13" fill="none"/>`,
  'separating-funnel': `<path d="M123 47h14v8c17 10 20 21 13 33l-16 23v11h-8v-11l-16-23c-6-12-2-24 13-33z" fill="#dce7d9"/>
    <path d="M111 76h39c2 9-9 22-20 35-7-9-19-24-19-35z" fill="#97b6a9"/><path d="M111 74q19-3 40 0l-2-9h-37z" fill="#dab778" stroke="none"/>
    <path d="M122 46h16v-5h-16z" fill="#987350"/><path d="M119 119h22m-11 3v12" fill="none" stroke-width="3"/>`,
  receiver: `<path d="M112 141h36l-3 25h-30z" fill="#d7e5da"/><path d="M116 158q10-2 27 0l-1 6h-25z" fill="#caa35f" stroke="none"/>`,
};
export function apparatusPlate(parts, success = false) {
  const show = key => parts.includes(key) ? `<g class="al-apparatus-part">${shapes[key]}</g>` : '';
  return `<svg viewBox="30 15 180 180" class="al-rig" role="img" aria-label="${esc(parts.map(readable).join(', ') || 'Empty work surface')}">
    <path d="M36 171q67-9 161-1m-146 6 33-2m54 1 43-1" fill="none" stroke="#a7926e" opacity=".6" stroke-linecap="round"/>
    <g fill="none" stroke="#3b5754" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
    ${show('stand')}${show('flask')}${show('receiver')}${show('condenser')}${show('separating-funnel')}
    ${parts.length === 0 ? '<path d="M79 163V33m0 29h43m-20 102h55" stroke="#9f9b87" stroke-width="1.2" stroke-dasharray="3 5"/>' : ''}
    </g>${success ? '<g class="al-drops" fill="#9f763b"><ellipse cx="130" cy="100" rx="1.8" ry="3"/><ellipse cx="130" cy="112" rx="1.3" ry="2"/></g>' : ''}</svg>`;
}

// The coloured strips are the shop's paper labels. The solvents themselves are clear.
export function merchantShelf(id) {
  const paper = ['#a98754','#9b6249','#729d99','#9287a0'];
  const bottle=(x,y,i,name) => `<g transform="translate(${x} ${y})">
    <path d="M5 0h15v7c0 7 8 9 8 16v33q0 4-4 4H1q-4 0-4-4V23c0-7 8-9 8-16z" fill="#dce1cf" fill-opacity=".8"/>
    <path d="M-1 31q14-2 27 0v24q0 3-3 3H2q-3 0-3-3z" fill="#c1cdb9" stroke="none"/>
    <path d="M5-3h15v6H5z" fill="#9b7651"/><path d="M-1 33h27v14H-1z" fill="#f6e9ca"/><path d="M-1 34h27" stroke="${paper[i]}" stroke-width="3"/>
    <text x="12" y="43" font-family="Georgia,serif" font-size="6.5" text-anchor="middle" stroke="none" fill="#334c42">${name}</text>
    <path d="M0 25v5m0 19v5" stroke="#fff8df"/></g>`;
  let objects='';
  switch(id) {
    case 'supplier':objects=bottle(12,28,0,'EtOH')+bottle(57,22,1,'AcOH')+bottle(98,29,2,'H₂O')+bottle(141,26,3,'EtOAc');break;
    case 'glassblower':objects=`<g transform="translate(-29 -15) scale(.68)">${shapes.stand}${shapes.flask}${shapes.condenser}</g><g transform="translate(50 -7) scale(.6)">${shapes['separating-funnel']}${shapes.receiver}</g><path d="M156 42h21m-19 1 2 42h15l1-42" fill="#dce6d9"/><path d="M164 52h4m-4 8h4m-3 8h3" fill="none"/>`;break;
    case 'bookseller':objects=`<path d="m18 67 68-11 20 15-66 13z" fill="#617d6e"/><path d="m19 70 20 16 65-12v4L39 91 19 76z" fill="#d5c397"/><path d="m21 59 63-13 19 12-65 17z" fill="#9e654b"/><path d="m39 76 64-16v7L39 83z" fill="#e2d4ad"/><path d="M125 29l14-3 9 57-15 3z" fill="#a48353"/><path d="M149 35l11-4 17 49-13 5z" fill="#5d7a70"/>`;break;
    default:objects=bottle(34,27,0,'I')+bottle(79,20,1,'II')+bottle(123,29,3,'III');
  }
  return `<svg class="al-merchant-still" viewBox="0 0 200 105" role="img" aria-label="${esc(id==='glassblower'?'Glassware on Ada’s counter':id==='bookseller'?'Bound and stitched field books':'Labelled stock bottles on the counter')}"><path d="M4 88l153-5 38 5-151 8z" fill="#c5b590"/><g stroke="#586857" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round">${objects}</g></svg>`;
}
