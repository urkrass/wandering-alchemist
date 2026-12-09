import './chapter.css';
import {plate,specimens,stitching,collection,specimenSheet,mechanism,crossSection,rubbings,routeButton} from './quest-plates.js';
import {sites,nearestSite,objective,ingredients,ingredientIds,voices,gearActive} from '../shared/chapter.js';

const homecomingImage=new URL('./plates/approach.webp',import.meta.url).href;
const siteById = Object.fromEntries(sites.map(s=>[s.id,s]));
const ink='#41392b';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(label,kind,args='')=>`<button type="button" class="wa-action" data-kind="${kind}" ${args.includes('aria-label=')?'':'aria-label="'+esc(label)+'"'} ${args}>${label}</button>`;
const action=(text,type,target,value)=>btn(text,'action',`data-type="${type}" data-target="${target}" ${value===undefined?'':`data-value="${value}"`}`);
const local=(text,name,value)=>btn(text,name,value?`data-value="${value}"`:'');
const inkSvg=(content,viewbox,label,cls='')=>`<svg viewBox="${viewbox}" role="img" aria-label="${esc(label)}" class="${cls}" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
const etch=(paths)=>`<g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${paths}</g>`;
const text=(x,y,str,size=12)=>`<text x="${x}" y="${y}" fill="currentColor" stroke="none" font-family="Georgia, serif" font-size="${size}">${str}</text>`;
const moleculePaths={
  orange:`<path d="M80 25L57 38L57 64L80 77L102 64L102 38Z M97 42V61 M102 38L124 25 M57 64L37 76L17 65 M37 76L37 99 M42 78L42 99"/>`,
  lavender:`<path d="M10 69L30 56L52 69L74 55L96 69L118 55L139 69L160 55 M12 73L32 60 M52 69V92 M52 69V47 M120 60L138 72 M139 69L139 92"/>${text(46,42,'OH',15)}`,
  vanilla:`<path d="M82 31L105 44L105 70L82 83L59 70L59 44Z M85 37L99 45 M98 71L83 78 M64 65V48 M82 31V18 M105 70L121 79 M82 83V96"/>${text(77,15,'CHO',14)}${text(122,85,'OCH₃',14)}${text(77,110,'OH',14)}`
};
export const moleculeDrawing=id=>inkSvg(etch(moleculePaths[id]),'0 0 175 116',ingredients[id].molecule+' skeletal structure','wa-molecule');
const colors={orange:'#b75e34',lavender:'#75648d',vanilla:'#6d4e38'};
function glass(id,fraction=0.65) {
  const color=colors[id]||'#a97b37';
  const level=73-(32*fraction);
  return inkSvg(`<path fill="#eadcbd" d="M30 13h16v13c0 8 15 17 15 25v25q0 6-6 6H21q-6 0-6-6V51c0-8 15-17 15-25z"/><path fill="${color}" opacity=".78" d="M17 ${level} Q32 ${level-3} 59 ${level}V75q0 5-5 5H22q-5 0-5-5Z"/>${etch('<path d="M30 13h16v13c0 8 15 17 15 25v25q0 6-6 6H21q-6 0-6-6V51c0-8 15-17 15-25z M27 12h22v5H27z M22 54v17 M54 47v7 M19 78h37"/>')}<path fill="#877052" stroke="${ink}" d="M31 4h14l-1 9H32z"/>`,'0 0 76 90','Stoppered glass flacon','wa-flacon');
}
function sketchMap() {
  const px=s=>[25+(s.x+15)*5.0,19+(s.z+14)*3.8];
  let map='<path d="M12 64q30-20 29-49M13 56q18-13 20-43" fill="none" stroke="#73948f" stroke-width="3"/><path d="M40 86L97 70 136 93 M96 70L139 44 M96 70L60 45 76 25 M95 70L84 111" fill="none" stroke="#ad9871" stroke-width="3"/>';
  const labels={perfumer:[-6,16,'Perfumery'],market:[2,13,'Market'],garden:[4,-6,'Garden'],sluice:[-26,15,'River'],cedar:[2,-6,'Cedar'],fountain:[0,-6,'Square']};
  for(const s of sites) if(labels[s.id]){const [x,y]=px(s),[dx,dy,l]=labels[s.id];map+=`<circle cx="${x}" cy="${y}" r="2.7" fill="${ink}"/>`+text(x+dx,y+dy,l,8.5);}
  return inkSvg(map,'0 0 188 122','Village map showing the river and cedar northwest, garden northeast, market southeast, and perfumery southwest','wa-map');
}
function entry(id) {
  const m=ingredients[id];
  const group={orange:'Two C=C bonds',lavender:'Alcohol · OH',vanilla:'Aldehyde · CHO'}[id];
  return `<div class="wa-anatomy"><div class="wa-trace">${moleculeDrawing(id)}<span>${m.formula}</span><i class="wa-artist-sign" aria-label="Signed by Elise">Elise</i></div><div><h4>${m.molecule}</h4><strong>${group}</strong><p>${m.description}</p><span class="wa-sewn-label">${stitching(id)} ${m.stitch}</span></div></div>`;
}
function strips(period) {
  const samples={fresh:[5,5,5],noon:[1,4,5],dusk:[0,1,4]};
  const readings=samples[period];
  return `<div class="wa-strip-rail" aria-label="Recorded scent strength">${ingredientIds.map((id,i)=>`<div class="wa-witness-row"><span>${specimens[id].title}</span><div class="wa-blotter" aria-hidden="true" style="--thread:${colors[id]}">${Array.from({length:5},(_,k)=>`<i class="${k<readings[i]?'inked':''}"></i>`).join('')}</div><b>${['gone','trace','faint','light','clear','strong'][readings[i]]}</b></div>`).join('')}</div>`;
}
function frontMatter(label,title,body,buttons='') {
  return `<div class="wa-leaf"><header class="wa-leaf-head"><div class="wa-signature">${label}</div><h2 tabindex="-1">${title}</h2></header><div class="wa-copy">${body}</div>${buttons?`<footer class="wa-page-actions">${buttons}</footer>`:''}</div>`;
}
const say=(who,id)=>`<blockquote class="wa-speech"><b>${who}</b><span>“${voices[id]}”</span></blockquote>`;
const pin=str=>`<p class="wa-pencilled">${str}</p>`;
const line=str=>`<p class="wa-instruction">${str}</p>`;
const ticket=(text,kind='')=>`<div class="wa-ticket ${kind}">${text}</div>`;
export function createChapter({mount,send,voice=()=>{},onEffect=()=>{},onBench=null,onTrack=null}) {
  const frame=document.createElement('section');
  frame.className='wa-chapter';
  frame.setAttribute('aria-label','Perfumer’s field folio');
  frame.hidden=true;
  frame.innerHTML='<button type="button" class="wa-exit" aria-label="Close folio">×</button><div class="wa-inner"></div><div class="wa-message" role="status"></div>';
  mount.appendChild(frame);
  const inner=frame.querySelector('.wa-inner'), note=frame.querySelector('.wa-message');
  let state=null, opened='', tab='', memo='', feedback='', selected='', restoreFocus=null, activeDrop='', sealTurn=0;
  let recordedNow=0, lastContent='', inspected='';
  const route=(id,label)=>onTrack?routeButton(id,label):'';
  const sound=(id)=>voice(id,voices[id]);
  const near=()=>nearestSite(state?.player);
  const serverNow=()=>Number.isFinite(state?.clock)?state.clock*1000:Date.now();
  const solo=()=>!state?.players || (Array.isArray(state.players)?state.players.length:Object.keys(state.players).length)<2;
  const notify=(message='')=>{feedback=typeof message==='string'?message:'';note.textContent=feedback;note.hidden=!feedback;};
  function close() {
    opened=''; tab=''; memo=''; selected=''; frame.hidden=true; notify('');
    if(restoreFocus?.isConnected) restoreFocus.focus({preventScroll:true});
    restoreFocus=null;
  }
  function show(id) {
    if(!state?.chapter) return;
    if(!opened) restoreFocus=document.activeElement;
    opened=id; tab=''; selected=''; inspected=''; sealTurn=0; memo=''; notify(''); frame.hidden=false;
    draw(true);
    frame.querySelector('h2')?.focus({preventScroll:true});
  }
  function openSite(id) {
    if(!Object.hasOwn(siteById,id) || !state?.player) return false;
    const s=siteById[id],p=state.player;
    if(Math.hypot(p.x-s.x,p.z-s.z)>2.65) return false;
    show(id);
    const c=state.chapter;
    if(id==='perfumer'){
      if(c.bottled||c.complete)sound('mara_end');
      else if(!c.started)sound('mara_start');
      else if(c.items.length===3 && c.cedar)sound('mara_still');
    }
    if(id==='garden' && c.started) sound('ines_garden');
    if(id==='sluice' && c.started) sound(c.tide==='open'?'neri_open':'neri_river');
    if(id==='still' && c.items.length===3 && c.cedar && !c.bottled) sound('mara_still');
    if(id==='cedar' && c.cedar) sound('elise_cedar');
    return true;
  }
  function openJournal() {
    if(opened==='journal'){close();return;}
    show('journal');
  }
  function interact() {
    if(opened){close();return;}
    const s=near();if(s) openSite(s.id);
  }
  function fieldCollection(c) {
    let body=collection(c,inspected);
    if(inspected){
      const s=specimens[inspected];
      body+=`<div class="wa-field-note"><div><h4>${s.who}</h4><p>${c.items.includes(inspected)?ingredients[inspected].description:s.hint}</p></div>${c.started&&!c.items.includes(inspected)?route(s.site,'Trace route'):''}</div>`;
    }
    return body;
  }
  function journal(c) {
    const controls=local('Village plan','tab','map')+local('Sample case · '+c.items.length,'tab','samples')+local('Paper witnesses','tab','leaves');
    let content;
    if(tab==='samples') {
      content=fieldCollection(c);
      if(inspected&&c.items.includes(inspected))content+=entry(inspected);
      if(!c.items.length && !inspected)content+=pin('Select a specimen to inspect its field note.');
    } else if(tab==='leaves'){
      content=c.cedar?say('Elise','elise_cedar'):line('Take a rubbing from the old ferry board to recover Elise’s words.')+route('cedar','Trace the ferry board');
      if(c.observed.length) content+=c.observed.map(p=>`<h4 class="wa-period-title">${{fresh:'Early morning',noon:'Noon',dusk:'Dusk'}[p]}</h4>${strips(p)}`).join('');
    } else {
      content=`<div class="wa-map-opening">${sketchMap()}<div><h3>The village route</h3>${line(objective(c))}</div></div>`+fieldCollection(c);
    }
    return frontMatter('Carnet de terrain · Elise','The field folio','<nav class="wa-chapter-tabs" aria-label="Folio pages">'+controls+'</nav>'+content);
  }
  function seal(c,id,target) {
    if(c.seals.includes(id))return ticket('Wax impression matched. Pack the sample.','wa-success');
    const sequence={orange:['lavender','vanilla','orange'],lavender:['vanilla','orange','lavender'],vanilla:['orange','vanilla','lavender']}[id];
    const chosen=sequence[(sealTurn%3+3)%3];
    const clue={orange:'A ring, two C=C bonds and no oxygen.',lavender:'An open chain with an OH and a short branch on the same carbon.',vanilla:'A ring bearing CHO, OH and OCH₃.'}[id];
    return `<div class="wa-seal"><div class="wa-subhead"><h3>Match the impression</h3><span>Brass seal drum</span></div><div class="wa-comparator"><figure class="wa-rubbing-print">${moleculeDrawing(id)}<figcaption>Elise’s paper wrap</figcaption></figure><div class="wa-versus" aria-hidden="true">⇄</div><figure class="wa-die"><div class="wa-die-face">${btn('‹','turn','data-value="-1" aria-label="Turn the seal drum left"')}<button type="button" class="wa-stamp-face" data-kind="action" data-type="imprint" data-target="${target}" data-value="${ingredients[chosen].molecule.toLowerCase()}" aria-label="Stamp the ${ingredients[chosen].molecule} impression">${moleculeDrawing(chosen)}</button>${btn('›','turn','data-value="1" aria-label="Turn the seal drum right"')}</div><figcaption>${ingredients[chosen].molecule} · ${ingredients[chosen].formula}</figcaption></figure></div>${pin(clue)}${action('Press the wax seal','imprint',target,ingredients[chosen].molecule.toLowerCase())}</div>`;
  }
  function filed(c,id,title,note,exit) {
    return frontMatter(note,title,`<div class="wa-filed-heading">${plate(id)}<div><span class="wa-mini-label">In the shared case</span><h3>${specimens[id].title}</h3></div></div>`+entry(id),local(exit,'close'));
  }
  function market(c){
    if(c.items.includes('orange'))return filed(c,'orange','The peel remembers','Marché · field specimen','Put away the folio');
    if(tab==='rind')return frontMatter('Marché · orange peel','The orange barrow',ticket(stitching('orange')+' Oil from the rind · three orange stitches')+seal(c,'orange','market'),c.seals.includes('orange')?action('Fold the peel into the case','collect','market','orange'):'');
    const instruction={flesh:'Juice wets the paper. Elise’s red thread marks the skin.',pith:'The white pith bends without leaving an oil spot.'}[tab]||'Press a part of the fruit. Find where the fragrant oil beads on paper.';
    return frontMatter('Marché · field specimen','The orange barrow',specimenSheet('orange','Where is the oil?',line(instruction)+crossSection(tab)));
  }
  function garden(c){
    if(c.items.includes('lavender'))return filed(c,'lavender','A double thread','Jardin · the terrace','Put away the folio');
    if(tab==='rub')return frontMatter('Jardin · flower wrap','The lavender terrace',ticket(stitching('lavender')+' Rubbed flower head · two violet stitches','wa-pressed-wrap')+seal(c,'lavender','garden'),c.seals.includes('lavender')?action('Wrap the flowering sprig','collect','garden','lavender'):'');
    return frontMatter('Jardin · Inès','The lavender terrace',specimenSheet('lavender','The marked sprig',say('Inès','ines_garden'),local('Rub the marked flower head','tab','rub')));
  }
  function station(c){
    const west=opened==='wheel',key=west?'wheel':'air',ready=west?c.tide==='open':c.bottled;
    const label=west?'Rivière · ironwork':'Atelier · brasswork',name=west?'The sluice wheel':'The air treadle';
    const active=gearActive(c,key,serverNow()), first=west?'sluice':'treadle',second=west?'chest':'flask';
    const destination=west?'sluice':'still';
    const control=!ready&&(west||c.blend.length===6)?{id:first,type:'engage',target:opened,label:west?'Turn the illustrated wheel':'Work the illustrated treadle'}:null;
    const picture=mechanism(first,second,active||ready,west?['Wheel','Hold the rope','Chest latch','Lift at the landing']:['Treadle','Keep air flowing','Flacon','Fit the stopper'],control);
    if(ready)return frontMatter(label,name,picture+ticket(west?'The catch is up. The ferry chest is open.':'The stopper is fitted. First Ferry can travel.','wa-success'),(west?route('sluice','Trace the landing'):route('fountain','Trace the fountain'))+local('Step back','close'));
    if(!west && c.blend.length<6)return frontMatter(label,name,picture+ticket('Fill the flacon with all six measures before working the treadle.'),route('still','Trace the workbench')+local('Step back','close'));
    const instruction=west?(solo()?'Set the iron pawl. While it holds, go east to lift the chest latch.':'Stay beside the wheel. A companion at the landing lifts the latch.'):(solo()?'Hang the weight from the treadle, then return to the bench to fit the stopper.':'Stay on the treadle. A companion at the bench fits the stopper.');
    const status=active?ticket(solo()?'The weight is holding. Reach the other end.':'You are holding the mechanism. Your companion can finish.','wa-success'):line(instruction);
    return frontMatter(label,name,picture+status,action(west?'Wind the wheel':'Press the treadle','engage',opened)+(active&&solo()?route(destination,'Trace the other end'):'')+local('Step back','close'));
  }
  function chest(c) {
    if(c.items.includes('vanilla'))return filed(c,'vanilla','A parcel from upriver','Rivière · the ferry chest','Close the chest');
    if(c.tide==='closed')return frontMatter('Rivière · Neri','The flood chest',mechanism('sluice','chest',gearActive(c,'wheel',serverNow()),['Sluice wheel','West of the landing','Flood chest','Lift the latch here'],{id:'chest',type:'unlatch',target:'sluice',label:'Lift the illustrated chest latch'})+say('Neri','neri_river'),action('Lift the chest latch','unlatch','sluice')+route('wheel','Trace the wheel')+local('Step back','close'));
    return frontMatter('Rivière · the opened parcel','Inside the ferry chest',ticket(stitching('vanilla')+' Vanilla pod · one umber stitch')+seal(c,'vanilla','sluice'),c.seals.includes('vanilla')?action('Pack the sealed jar','collect','sluice','vanilla'):'');
  }
  function board(c) {
    return frontMatter('Ancien débarcadère · Elise’s hand','The old ferry board',line('Press paper onto each carving to recover the words.')+rubbings(c)+`<div class="wa-count-note">${c.inscriptions.length} of 3 rubbings recovered</div>`,c.cedar?route('still','Trace the blending bench')+local('Keep the rubbing','close'):'');
  }
  function finalBottle(words,caption='First Ferry'){
    return `<div class="wa-final-bottle"><div class="wa-final-plate">${plate('flask')}${plate('lavender','pressed-sprig')}</div><div><span class="wa-mini-label">Mara &amp; Elise · Parfumerie</span><h3>${caption}</h3>${words}</div></div>`;
  }
  function bench(c) {
    if(c.bottled)return frontMatter('Atelier · flacon signé','First Ferry',finalBottle(line('Carry the stoppered flacon to the fountain.'),'The signed flacon'),route('fountain','Trace the fountain')+local('Carry the flacon','close'));
    if(c.items.length<3 || !c.cedar)return frontMatter('Atelier · Mara’s workbench','The drying cabinet',fieldCollection(c)+ticket(c.cedar?'The ferry-board rubbing is filed.':'Bring back a rubbing of Elise’s old ferry board.'),(!c.cedar?route('cedar','Trace the ferry board'):'')+local('Step back','close'));
    if(c.observed.length<3 || tab==='archive'){
      const chosen=selected||'fresh',labels={fresh:'Morning',noon:'Noon',dusk:'Dusk'};
      const controls=Object.entries(labels).map(([p,l])=>`<button type="button" class="wa-time ${p===chosen?'is-selected':''}" data-kind="witness" data-value="${p}" aria-pressed="${p===chosen}"><i class="wa-sun-${p}" aria-hidden="true"></i><span>${l}</span>${c.observed.includes(p)?'<small aria-label="Filed">✓</small>':''}</button>`).join('');
      return frontMatter('Atelier · cabinet des témoins','Paper witnesses',line('Compare the same three scent strips at each time of day.')+'<div class="wa-times">'+controls+'</div>'+strips(chosen)+(c.observed.includes(chosen)?ticket('This witness is in the folio.','wa-success'):''),!c.observed.includes(chosen)?action('File the '+labels[chosen].toLowerCase()+' witness','observe','still',chosen):c.observed.length===3?local('Return to the flacon','tab','mix'):'');
    }
    if(c.blend.length===6)return frontMatter('Atelier · dernière mesure','Fit the glass stopper',mechanism('treadle','flask',gearActive(c,'air',serverNow()),['Air treadle','West of the bench','Glass stopper','Fit here'],{id:'flask',type:'stopper',target:'still',label:'Stopper the illustrated flacon'})+line('All six measures are in the flacon.'),(onBench?local('Handle the glassware','glassware'):'')+action('Fit the stopper','stopper','still')+local('Leave the bench','close'));
    const bottles=ingredientIds.map(id=>`<button class="wa-sample" draggable="true" data-kind="action" data-type="dose" data-target="still" data-value="${id}" aria-label="Add one measure of ${ingredients[id].name}">${glass(id)}<span>${ingredients[id].name}</span>${stitching(id)}</button>`).join('');
    const measures=Array.from({length:6},(_,i)=>`<i style="--liquid:${colors[c.blend[i]]||'transparent'}"></i>`).join('');
    return frontMatter('Atelier · composition','Blend First Ferry',line('Add the longest-lasting sample first. Follow the stitch count on each wrap.')+`<div class="wa-bottles">${bottles}</div><div class="wa-receiver" data-receiver="1">${glass('vanilla',c.blend.length/6)}<div><strong>First Ferry</strong><span class="wa-measures">${measures}</span><small>${c.blend.length} of 6 measures</small></div></div>`,(onBench?local('Handle the glassware','glassware'):'')+local('Reopen the paper witnesses','tab','archive'));
  }
  function content(c) {
    if(opened==='journal')return journal(c);
    if(opened==='perfumer'){
      if(c.bottled||c.complete)return frontMatter('La parfumerie · Mara','The last perfumer',finalBottle(say('Mara','mara_end')),route('fountain','Trace the fountain')+local('Return to the village','close'));
      const intro=!c.started?say('Mara','mara_start'):c.items.length<3?line('Bring one specimen from each of these places. Select a specimen to see its field note.'):c.cedar?say('Mara','mara_still'):line('Elise cut the missing instructions into the ferry board beneath the cedar.');
      return frontMatter('La parfumerie · Mara','The last perfumer',intro+fieldCollection(c),c.started?(c.items.length===3?route(c.cedar?'still':'cedar',c.cedar?'Trace the workbench':'Trace the ferry board'):'')+local('Return to the village','close'):action('Take Elise’s field folio','accept','perfumer'));
    }
    if(!c.started)return frontMatter('Bourg des Saules',siteById[opened].name,'<div class="wa-map-opening">'+sketchMap()+line('Mara has your field folio. Find her west of the square.')+'</div>',route('perfumer','Trace the perfumery')+local('Return to the village','close'));
    if(opened==='market')return market(c);
    if(opened==='garden')return garden(c);
    if(opened==='wheel'||opened==='bellows')return station(c);
    if(opened==='sluice')return chest(c);
    if(opened==='cedar')return board(c);
    if(opened==='still')return bench(c);
    if(c.complete)return frontMatter('Fin du premier chapitre','The first ferry',`<figure class="wa-homecoming"><img src="${homecomingImage}" alt="The riverside village in daylight, seen from the path the travellers came by."><figcaption>First Ferry <span>Maison Mara &amp; Elise</span></figcaption></figure>`+say('Mara','mara_end')+pin(voices.ending),local('Stay in the village','close'));
    return frontMatter('Place du village','At the fountain',c.bottled?finalBottle(line('Mara, Inès and Neri are waiting. Open the flacon for the crossing.')):('<div class="wa-map-opening">'+sketchMap()+line('Bring the finished fragrance here for the ferry’s departure.')+'</div>'),c.bottled?action('Unstopper First Ferry','offer','fountain'):local('Leave the fountain','close'));
  }
  function draw(force=false) {
    if(!opened||!state?.chapter) return;
    const c=state.chapter;
    const fp=JSON.stringify([opened,tab,selected,inspected,sealTurn,c,solo(),gearActive(c,'wheel',serverNow()),gearActive(c,'air',serverNow())]);
    if(!force && fp===memo) return;
    memo=fp;
    const page=content(c);
    if(page!==lastContent){
      const active=document.activeElement;
      const hadFocus=active instanceof HTMLButtonElement && inner.contains(active);
      const previous=hadFocus?JSON.stringify(active.dataset):null;
      inner.innerHTML=page;lastContent=page;
      if(hadFocus){
        const buttons=[...inner.querySelectorAll('button')];
        const next=buttons.find(b=>JSON.stringify(b.dataset)===previous)||buttons[0]||inner.querySelector('h2');
        next?.focus({preventScroll:true});
      }
    }
    frame.classList.toggle('wa-workshop',opened==='still');
  }
  async function act(type,target,value) {
    notify('');
    const out=await send({type,target,...(value?{value}:{})});
    if(out?.ok===false) {notify(out.reason);return;}
    onEffect(({dose:'pour',engage:'grind',rubbing:'paper',observe:'paper',unlatch:'wood',collect:'glass',offer:'discovery',stopper:'glass',accept:'paper'})[type]||'glass');
    if(type==='observe' && opened==='still') {
      const next=['fresh','noon','dusk'].find(p=>p!==value && !state?.chapter?.observed.includes(p));
      if(next)selected=next;
    }
    if(type==='engage')notify(solo()?'The weight holds. Step back and reach the other end.':'Hold your place while your companion acts.');
    else if(type==='accept')notify('The village plan and sample case are in your field folio.');
    else if(type==='collect')notify('Added to the shared sample case.');
    draw();
  }
  function dispatch(e) {
    if(e.target.closest('.wa-exit')){close();return;}
    const b=e.target.closest('[data-kind]');
    if(!b)return;
    const {kind,value,type,target}=b.dataset;
    if(kind==='action'){act(type,target,value).catch(()=>notify('The action did not reach the room. Try again.'));return;}
    if(kind==='close'){close();return;}
    if(kind==='track'){close();onTrack?.(value);return;}
    if(kind==='inspect-sample'){inspected=inspected===value?'':value;onEffect('paper');}
    if(kind==='glassware'){onBench?.();return;}
    if(kind==='turn') {sealTurn+=Number(value);onEffect('grind');}
    if(kind==='witness') {selected=value;onEffect('paper');}
    if(kind==='tab'){tab=value;onEffect('paper');}
    const outcome=kind==='tab'?{flesh:'Juice from the flesh wets the paper.',pith:'The white pith leaves no oil spot.',rind:'Rind oil marks the wrap. Compare the two molecular structures.',rub:'The rubbed flower releases its scent. Compare the two molecular structures.'}[value]:'';
    notify(outcome);draw();
  }
  frame.addEventListener('click',dispatch);
  frame.addEventListener('dragstart',e=>{
    const b=e.target.closest('[draggable]');if(!b)return;
    activeDrop=b.dataset.value;e.dataTransfer.setData('text/plain',activeDrop);e.dataTransfer.effectAllowed='copy';
  });
  frame.addEventListener('dragover',e=>{if(e.target.closest('[data-receiver]') && activeDrop){e.preventDefault();}});
  frame.addEventListener('drop',e=>{if(e.target.closest('[data-receiver]') && ingredientIds.includes(activeDrop)){e.preventDefault();act('dose','still',activeDrop);activeDrop='';}});
  frame.addEventListener('dragend',()=>{activeDrop='';});
  return {
    update(s){
      const prev=state?.chapter;state=s;
      if(prev && s.chapter){
        if(!prev.cedar && s.chapter.cedar && opened==='cedar') sound('elise_cedar');
        if(prev.tide==='closed' && s.chapter.tide==='open' && opened==='sluice') sound('neri_open');
        if(!prev.complete && s.chapter.complete) {sound('ending');show('fountain');}
        if(prev.started&&!s.chapter.started)close();
      }
      const t=performance.now();
      if(prev!==s.chapter || t-recordedNow>250){recordedNow=t;draw();}
    },
    interact,openSite,openJournal,close,notify,
    get isOpen(){return Boolean(opened);},
    dispose(){close();frame.remove();}
  };
}
