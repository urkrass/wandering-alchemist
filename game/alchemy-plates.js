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
