const el = id => document.getElementById(id);
let secret = '', refreshTimer = null;
async function request(path, payload) {
  const options = {headers:{Authorization:'Bearer ' + secret},cache:'no-store'};
  if (payload) {
    options.method = 'POST';
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(payload);
  }
  const response = await fetch('/api/teacher' + path, options);
  const value = await response.json();
  if (!response.ok) throw new Error(value.error || 'The service did not respond.');
  return value;
}
function message(error) { el('status').textContent = error?.message || ''; }
function show({gate, rooms, health}) {
  el('login').hidden = true;
  el('console').hidden = false;
  el('gate-state').textContent = gate.open ? 'Open' : 'Paused';
  el('gate-state').dataset.open = String(gate.open);
  el('gate').textContent = gate.open ? 'Share this class key privately with students who will host games.' : 'New rooms and invitations are paused. Current players can continue.';
  el('class-code').textContent = gate.accessCode;
  el('expires').textContent = gate.open ? 'Class entry closes at ' + new Date(gate.expires).toLocaleTimeString() + '.' : '';
  el('open').textContent = gate.open ? 'Rotate class key' : 'Open class';
  el('pause').disabled = !gate.open;
  el('empty').hidden = rooms.length > 0;
  el('table').hidden = rooms.length === 0;
  const rows = rooms.map(room => {
    const row = document.createElement('tr');
    for (const text of [room.code,room.game,room.players + ' / 4']) {
      const cell = document.createElement('td');
      cell.textContent = text; row.append(cell);
    }
    const cell = document.createElement('td'), button = document.createElement('button');
    button.className='quiet'; button.textContent='Close';
    button.setAttribute('aria-label','Close room ' + room.code);
    button.onclick = async () => {
      if (!confirm('Close room ' + room.code + ' and end this session for its players?')) return;
      try {await request('/close',{code:room.code}); await refresh();} catch(e) {message(e);}
    };
    cell.append(button); row.append(cell); return row;
  });
  el('rooms').replaceChildren(...rows);
  el('health').textContent = 'Service online · ' + health.sockets + ' sockets · ' + Math.round(health.rss/1048576) + ' MiB process memory.';
}
async function refresh() {
  const result = await request('');
  if (secret) show(result);
}
el('login').onsubmit = async e => {
  e.preventDefault();
  secret = el('key').value;
  try {
    await refresh(); el('key').value=''; message(null);
    clearInterval(refreshTimer); refreshTimer=setInterval(()=>refresh().catch(message),5000);
  } catch(err) {secret='';message(err);}
};
el('logout').onclick = () => {
  secret=''; clearInterval(refreshTimer); el('login').hidden=false; el('console').hidden=true;
  el('class-code').textContent=''; el('rooms').replaceChildren(); message(null); el('key').focus();
};
for (const [id, open] of [['open',true],['pause',false]]) {
  el(id).onclick = async () => {
    try {show(await request('/access',{open}));message(null);} catch(e){message(e);}
  };
}
