import './chapter.css';
import {icon,plate,specimens,stitching,collection,specimenSheet,mechanism,crossSection,rubbings,routeButton} from './quest-plates.js';
import {sites,nearestSite,objective,ingredients,ingredientIds,voices,gearActive} from '../shared/chapter.js';
import {baseChart,chartX,chartY} from './village-map.js';
import {chartWidth,chartHeight} from './art/chart-projection.js';

const siteById = Object.fromEntries(sites.map(s=>[s.id,s]));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const actionStyles={action:'primary',glassware:'primary',walk:'primary',turn:'secondary'};
const btn=(label,kind,args='',variant=actionStyles[kind]||'quiet')=>`<button type="button" class="wa-action game-button game-button--${variant}" data-kind="${kind}" ${args.includes('aria-label=')?'':'aria-label="'+esc(label)+'"'} ${args}>${label}</button>`;
const craftActions=new Set(['imprint','engage','unlatch','stopper']);
const action=(text,type,target,value)=>btn(text,'action',`data-type="${type}" data-target="${target}" ${value===undefined?'':`data-value="${value}"`}`,craftActions.has(type)?'craft':'primary');
const local=(text,name,value,variant)=>btn(text,name,value?`data-value="${value}"`:'',variant);
const inkSvg=(content,viewbox,label,cls='')=>`<svg viewBox="${viewbox}" role="img" aria-label="${esc(label)}" class="${cls}" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
const etch=(paths)=>`<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</g>`;
const text=(x,y,str,size=12)=>`<text x="${x}" y="${y}" fill="currentColor" stroke="none" font-family="sans-serif" font-size="${size}">${str}</text>`;
const moleculePaths={
  orange:`<path d="M80 25L57 38L57 64L80 77L102 64L102 38Z M97 42V61 M102 38L124 25 M57 64L37 76L17 65 M37 76L37 99 M42 78L42 99"/>`,
  lavender:`<path d="M10 69L30 56L52 69L74 55L96 69L118 55L139 69L160 55 M12 73L32 60 M52 69V92 M52 69V47 M120 60L138 72 M139 69L139 92"/>${text(46,42,'OH',15)}`,
  vanilla:`<path d="M82 31L105 44L105 70L82 83L59 70L59 44Z M85 37L99 45 M98 71L83 78 M64 65V48 M82 31V18 M105 70L121 79 M82 83V96"/>${text(77,15,'CHO',14)}${text(122,85,'OCH₃',14)}${text(77,110,'OH',14)}`
};
const sealViewboxes={orange:'-12 5 165 116',lavender:'2 3 165 116',vanilla:'23 0 165 116'};
export const moleculeDrawing=(id,viewbox='0 0 175 116',label=ingredients[id].molecule+' skeletal structure')=>
  inkSvg(etch(moleculePaths[id]),viewbox,label,'wa-molecule');
const colors={orange:'#dc762d',lavender:'#856b9e',vanilla:'#765b48'};
function glass(id,fraction=0.65) {
  const color=colors[id]||'#64a38b';
  const level=77-32*fraction;
  const fluid=fraction>0?`<path fill="${color}" d="M19 ${level}h38v27H19z" clip-path="url(#fluid-${id})"/>`:'';
  const shape='M30 16h16v10c0 9 14 17 14 26v21q0 7-7 7H23q-7 0-7-7V52c0-9 14-17 14-26z';
  return inkSvg(`<defs><clipPath id="fluid-${id}"><path d="${shape}"/></clipPath></defs><path fill="#eaf5f0" d="${shape}"/>${fluid}<path fill="none" stroke="currentColor" stroke-width="2.2" d="${shape}"/><path fill="#83aa97" stroke="currentColor" stroke-width="2" d="M29 8h18v9H29z"/><path d="M23 52v17" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"/>`,'0 0 76 90','Glass flacon','wa-flacon');
}
function villageDetail(focus) {
  const clues={perfumer:['Perfumery',1,25],market:['Market',15,6],garden:['Garden',13,25],sluice:['River',-16,-14],cedar:['Cedar',15,7],fountain:['Square',15,7]};
  const marks=Object.entries(clues).map(([id,[name,dx,dy]])=>{
    const place=siteById[id],active=focus.includes(id);
    return `<g class="wa-map-clue${active?' wa-map-clue-active':''}" transform="translate(${chartX(place.x)} ${chartY(place.z)})"><circle r="${active?10:6}"/><text x="${dx}" y="${dy}" text-anchor="${dx<0?'end':'start'}">${name}</text></g>`;
  }).join('');
  const featured=focus.map(id=>clues[id][0]).join(', ');
  const label=`Village map showing the river and cedar northwest, garden northeast, market southeast, and perfumery southwest. Highlighted: ${featured}.`;
  const inset=32;
  return inkSvg(baseChart()+marks,`0 ${inset} ${chartWidth} ${chartHeight-2*inset}`,label,'wa-map');
}
function entry(id) {
  const m=ingredients[id];
  const group={orange:'Two C=C bonds',lavender:'Alcohol · OH',vanilla:'Aldehyde · CHO'}[id];
  return `<div class="wa-anatomy"><div class="wa-trace">${moleculeDrawing(id)}<span>${m.formula}</span></div><div><h4>${m.molecule}</h4><strong>${group}</strong><p>${m.description}</p><span class="wa-sewn-label">${stitching(id)} ${m.stitch}</span></div></div>`;
}
function strips(period) {
  const samples={fresh:[5,5,5],noon:[1,4,5],dusk:[0,1,4]};
  const readings=samples[period];
  return `<div class="wa-strip-rail" aria-label="Recorded scent strength">${ingredientIds.map((id,i)=>`<div class="wa-witness-row"><span>${specimens[id].title}</span><div class="wa-blotter" aria-hidden="true" style="--thread:${colors[id]}">${Array.from({length:5},(_,k)=>`<i class="${k<readings[i]?'inked':''}"></i>`).join('')}</div><b>${['gone','trace','faint','light','clear','strong'][readings[i]]}</b></div>`).join('')}</div>`;
}
function frontMatter(label,title,body,buttons='') {
  return `<div class="wa-leaf"><header class="wa-leaf-head"><div class="wa-location">${icon(label==='Elise’s notes'?'book':'location')}${label}</div><h2 tabindex="-1">${title}</h2></header><div class="wa-copy">${body}</div>${buttons?`<footer class="wa-page-actions">${buttons}</footer>`:''}</div>`;
}
const say=(who,id)=>`<blockquote class="wa-speech"><b>${who}</b><span>“${voices[id]}”</span></blockquote>`;
const pin=str=>`<p class="wa-pencilled">${str}</p>`;
const line=str=>`<p class="wa-instruction">${str}</p>`;
const ticket=(text,kind='')=>`<div class="wa-ticket ${kind}">${icon(kind==='wa-success'?'check':'info')}<span>${text}</span></div>`;
export function createChapter({mount,send,voice=()=>{},onEffect=()=>{},onBench=null,onTrack=null,onWalk=null}) {
  const frame=document.createElement('section');
  frame.className='wa-chapter';
  frame.setAttribute('aria-label','Perfumer’s field folio');
  frame.hidden=true;
  frame.innerHTML=`<button type="button" class="wa-exit game-button game-button--quiet" aria-label="Close folio">${icon('close')}</button><div class="wa-inner"></div><div class="wa-message" role="status"></div>`;
  mount.appendChild(frame);
  const inner=frame.querySelector('.wa-inner'), note=frame.querySelector('.wa-message');
  let state=null, opened='', tab='', memo='', feedback='', selected='', restoreFocus=null, activeDrop='', sealTurn=0;
  let recordedNow=0, lastContent='', inspected='';
  const route=(id,label)=>onTrack?routeButton(id,label):'';
  const sound=(id)=>voice(id,voices[id]);
  const near=()=>nearestSite(state?.player);
  const serverNow=()=>Number.isFinite(state?.clock)?state.clock*1000:Date.now();
  const solo=()=>!state?.players || (Array.isArray(state.players)?state.players.length:Object.keys(state.players).length)<2;
  const notify=(message='',kind='info')=>{
    feedback=typeof message==='string'?message:'';
    note.dataset.kind=kind;note.textContent=feedback;note.hidden=!feedback;
  };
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
    inner.scrollTop=0;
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
    const pages=[['map','Village plan'],['samples','Sample case · '+c.items.length],['leaves','Paper witnesses']];
    const controls=pages.map(([id,label])=>btn(label,'tab',`data-value="${id}" aria-pressed="${(tab||'map')===id}"`,(tab||'map')===id?'secondary':'quiet')).join('');
    let content;
    if(tab==='samples') {
      content=fieldCollection(c);
      if(inspected&&c.items.includes(inspected))content+=entry(inspected);
      if(!c.items.length && !inspected)content+=pin('Select a specimen to inspect its field note.');
    } else if(tab==='leaves'){
      content=c.cedar?say('Elise','elise_cedar'):line('Take a rubbing from the old ferry board to recover Elise’s words.')+route('cedar','Trace the ferry board');
      if(c.observed.length) content+=c.observed.map(p=>`<h4 class="wa-period-title">${{fresh:'Early morning',noon:'Noon',dusk:'Dusk'}[p]}</h4>${strips(p)}`).join('');
    } else {
      let focus=['perfumer'];
      if(c.bottled)focus=['fountain'];
      else if(c.started && c.items.length<3)focus=ingredientIds.filter(id=>!c.items.includes(id)).map(id=>specimens[id].site);
      else if(c.started && !c.cedar)focus=['cedar'];
      content=`<div class="wa-map-opening">${villageDetail(focus)}<div><h3>The village route</h3>${line(objective(c))}</div></div>`+fieldCollection(c);
    }
    return frontMatter('Elise’s notes','The field folio','<nav class="wa-chapter-tabs" aria-label="Folio pages">'+controls+'</nav>'+content);
  }
  function seal(c,id,target,sampleText) {
    const sampleNote=`<p class="wa-seal-note${id==='lavender'?' wa-pressed-wrap':''}">${stitching(id)}<span>${sampleText}</span></p>`;
    if(c.seals.includes(id))return ticket('Wax impression matched. Pack the sample.','wa-success')+sampleNote;
    const sequence={orange:['lavender','vanilla','orange'],lavender:['vanilla','orange','lavender'],vanilla:['orange','vanilla','lavender']}[id];
    const index=(sealTurn%sequence.length+sequence.length)%sequence.length;
    const chosen=sequence[index], candidate=ingredients[chosen], value=candidate.molecule.toLowerCase();
    const clue={orange:'A ring, two C=C bonds and no oxygen.',lavender:'An open chain with an OH and a short branch on the same carbon.',vanilla:'A ring bearing CHO, OH and OCH₃.'}[id];
    return `<section class="wa-seal" aria-labelledby="wa-seal-title">
      <div class="wa-seal-heading">
        <h3 id="wa-seal-title" tabindex="-1">Match the structures</h3>
        <p>Use the arrows to find the matching seal.</p>
      </div>
      <div class="wa-comparator">
        <figure class="wa-rubbing-print">
          <figcaption>Paper impression</figcaption>
          ${moleculeDrawing(id,sealViewboxes[id],clue)}
        </figure>
        <figure class="wa-die">
          <span class="wa-diagram-title">Seal drum</span>
          <button type="button" class="wa-stamp-face" data-kind="action" data-type="imprint" data-target="${target}" data-value="${value}" aria-label="Stamp the ${candidate.molecule} impression">
            ${moleculeDrawing(chosen,sealViewboxes[chosen])}
          </button>
          <figcaption class="wa-stamp-caption">${candidate.molecule} · ${candidate.formula}</figcaption>
        </figure>
      </div>
      <div class="wa-seal-footer">
        <div class="wa-seal-tools">
          <div class="wa-drum-controls" role="group" aria-label="Rotate the seal drum">
            ${btn(icon('left'),'turn','data-value="-1" aria-label="Turn the seal drum left"')}
            <span class="wa-drum-index" aria-label="Stamp ${index+1} of ${sequence.length}">${index+1} / ${sequence.length}</span>
            ${btn(icon('right'),'turn','data-value="1" aria-label="Turn the seal drum right"')}
          </div>
          ${action('Press the wax seal','imprint',target,value)}
        </div>
        <div class="wa-seal-notes">
          <p class="wa-seal-clue">${clue}</p>
          ${sampleNote}
        </div>
      </div>
    </section>`;
  }
  function filed(c,id,title,note,exit) {
    return frontMatter(note,title,`<div class="wa-filed-heading">${plate(id)}<div><span class="wa-mini-label">In the shared case</span><h3>${specimens[id].title}</h3></div></div>`+entry(id),local(exit,'close'));
  }
  function market(c){
    if(c.items.includes('orange'))return filed(c,'orange','The peel remembers','Market square','Put away the folio');
    if(tab==='rind')return frontMatter('Market square','The orange barrow',seal(c,'orange','market','Oil from the rind · three orange stitches'),c.seals.includes('orange')?action('Fold the peel into the case','collect','market','orange'):'');
    const instruction={flesh:'Juice wets the paper. Elise’s red thread marks the skin.',pith:'The white pith bends without leaving an oil spot.'}[tab]||'Press a part of the fruit. Find where the fragrant oil beads on paper.';
    return frontMatter('Market square','The orange barrow',specimenSheet('orange','Where is the oil?',line(instruction)+crossSection(tab)));
  }
  function garden(c){
    if(c.items.includes('lavender'))return filed(c,'lavender','A double thread','Kitchen garden','Put away the folio');
    if(tab==='rub')return frontMatter('Kitchen garden','The lavender terrace',seal(c,'lavender','garden','Rubbed flower head · two violet stitches'),c.seals.includes('lavender')?action('Wrap the flowering sprig','collect','garden','lavender'):'');
    return frontMatter('Kitchen garden','The lavender terrace',specimenSheet('lavender','The marked sprig',say('Inès','ines_garden'),local('Rub the marked flower head','tab','rub','primary')));
  }
  function station(c){
    const west=opened==='wheel',key=west?'wheel':'air',ready=west?c.tide==='open':c.bottled;
    const label=west?'River landing':'Mara’s workshop',name=west?'The sluice wheel':'The air treadle';
    const active=gearActive(c,key,serverNow()), first=west?'sluice':'treadle',second=west?'chest':'flask';
    const returning=Boolean(!west&&active&&solo()&&c.air?.wedged&&onWalk);
    const control=!returning&&!ready&&(west||c.blend.length===6)?{id:first,type:'engage',target:opened,label:west?'Turn the illustrated wheel':'Work the illustrated treadle'}:null;
    const picture=mechanism(first,second,active||ready,west?['Wheel','Hold the rope','Chest latch','Lift at the landing']:['Treadle','Keep air flowing','Flacon','Fit the stopper'],control);
    if(ready)return frontMatter(label,name,picture+ticket(west?'The catch is up. The ferry chest is open.':'The stopper is fitted. First Ferry can travel.','wa-success'),(west?route('sluice','Trace the landing'):route('fountain','Trace the fountain'))+local('Step back','close'));
    if(!west && c.blend.length<6)return frontMatter(label,name,picture+ticket('Fill the flacon with all six measures before working the treadle.'),route('still','Trace the workbench')+local('Step back','close'));
    const instruction=west?(solo()?'Set the iron pawl. While it holds, go east to lift the chest latch.':'Stay beside the wheel. A companion at the landing lifts the latch.'):(solo()?'Hang the weight from the treadle, then return to the bench to fit the stopper.':'Stay on the treadle. A companion at the bench fits the stopper.');
    const holding=c[key]?.id===state?.player?.id;
    const activeStatus=solo()
      ?(west?'The weight is holding. Reach the other end.':'The weight is holding the treadle. Return to the bench and fit the stopper.')
      :holding?'You are holding the mechanism. Your companion can finish.':'Your companion is holding the mechanism. Work the other end.';
    const status=active?ticket(activeStatus,'wa-success'):line(instruction);
    const main=returning
      ?local('Walk back to the blending bench','walk','still')
      :action(west?'Wind the wheel':'Press the treadle','engage',opened);
    return frontMatter(label,name,picture+status,main+(west&&active&&solo()?route('sluice','Trace the other end'):'')+local('Step back','close'));
  }
  function chest(c) {
    if(c.items.includes('vanilla'))return filed(c,'vanilla','A parcel from upriver','River landing','Close the chest');
    if(c.tide==='closed')return frontMatter('River landing','The flood chest',mechanism('sluice','chest',gearActive(c,'wheel',serverNow()),['Sluice wheel','West of the landing','Flood chest','Lift the latch here'],{id:'chest',type:'unlatch',target:'sluice',label:'Lift the illustrated chest latch'})+say('Neri','neri_river'),action('Lift the chest latch','unlatch','sluice')+route('wheel','Trace the wheel')+local('Step back','close'));
    return frontMatter('River landing','Inside the ferry chest',seal(c,'vanilla','sluice','Vanilla pod · one umber stitch'),c.seals.includes('vanilla')?action('Pack the sealed jar','collect','sluice','vanilla'):'');
  }
  function board(c) {
    return frontMatter('Old ferry landing','The old ferry board',line('Press paper onto each carving to recover the words.')+rubbings(c)+`<div class="wa-count-note">${c.inscriptions.length} of 3 rubbings recovered</div>`,c.cedar?route('still','Trace the blending bench')+local('Keep the rubbing','close'):'');
  }
  function finalBottle(words,caption='First Ferry'){
    return `<div class="wa-final-bottle">${plate('flask')}<div><h3>${caption}</h3>${words}</div></div>`;
  }
  function bench(c) {
    if(c.bottled)return frontMatter('Mara’s workshop','First Ferry',finalBottle(line('Carry the stoppered flacon to the fountain.'),'The signed flacon'),route('fountain','Trace the fountain')+local('Carry the flacon','close'));
    if(c.items.length<3 || !c.cedar)return frontMatter('Mara’s workshop','The drying cabinet',fieldCollection(c)+ticket(c.cedar?'The ferry-board rubbing is filed.':'Bring back a rubbing of Elise’s old ferry board.'),(!c.cedar?route('cedar','Trace the ferry board'):'')+local('Step back','close'));
    if(c.observed.length<3 || tab==='archive'){
      const chosen=selected||'fresh',labels={fresh:'Morning',noon:'Noon',dusk:'Dusk'};
      const controls=Object.entries(labels).map(([p,l])=>`<button type="button" class="wa-time game-button game-button--${p===chosen?'secondary is-selected':'quiet'}" data-kind="witness" data-value="${p}" aria-pressed="${p===chosen}"><i class="wa-sun-${p}" aria-hidden="true"></i><span>${l}</span>${c.observed.includes(p)?'<small aria-label="Filed">✓</small>':''}</button>`).join('');
      return frontMatter('Mara’s workshop','Paper witnesses',line('Compare how much scent remains on each strip through the day.')+'<div class="wa-times">'+controls+'</div>'+strips(chosen)+(c.observed.includes(chosen)?ticket('This witness is in the folio.','wa-success'):''),!c.observed.includes(chosen)?action('File the '+labels[chosen].toLowerCase()+' witness','observe','still',chosen):c.observed.length===3?local('Return to the flacon','tab','mix'):'');
    }
    if(c.blend.length===6)return frontMatter('Mara’s workshop','Fit the glass stopper',mechanism('treadle','flask',gearActive(c,'air',serverNow()),['Air treadle','West of the bench','Glass stopper','Fit here'],{id:'flask',type:'stopper',target:'still',label:'Stopper the illustrated flacon'})+line('All six measures are in the flacon.'),(onBench?local('Handle the glassware','glassware','','secondary'):'')+action('Fit the stopper','stopper','still')+local('Leave the bench','close'));
    const bottles=ingredientIds.map(id=>`<button class="wa-sample" draggable="true" data-kind="action" data-type="dose" data-target="still" data-value="${id}" aria-label="Add one measure of ${ingredients[id].name}">${glass(id)}<span>${ingredients[id].name}</span>${stitching(id)}</button>`).join('');
    const measures=Array.from({length:6},(_,i)=>`<i style="--liquid:${colors[c.blend[i]]||'transparent'}"></i>`).join('');
    return frontMatter('Mara’s workshop','Blend First Ferry',line('Add the longest-lasting sample first. Follow the stitch count on each wrap.')+`<div class="wa-bottles">${bottles}</div><div class="wa-receiver" data-receiver="1">${glass('blend',c.blend.length/6)}<div><strong>First Ferry</strong><span class="wa-measures">${measures}</span><small>${c.blend.length} of 6 measures</small></div></div>`,(onBench?local('Handle the glassware','glassware'):'')+local('Reopen the paper witnesses','tab','archive'));
  }
  function content(c) {
    if(opened==='journal')return journal(c);
    if(opened==='perfumer'){
      if(c.bottled||c.complete)return frontMatter('Mara’s perfumery','The last perfumer',finalBottle(say('Mara','mara_end')),route('fountain','Trace the fountain')+local('Return to the village','close'));
      const intro=!c.started?say('Mara','mara_start'):c.items.length<3?line('Collect a specimen from each of the three locations.'):c.cedar?say('Mara','mara_still'):line('Elise cut the missing instructions into the ferry board beneath the cedar.');
      return frontMatter('Mara’s perfumery','The last perfumer',intro+fieldCollection(c),c.started?(c.items.length===3?route(c.cedar?'still':'cedar',c.cedar?'Trace the workbench':'Trace the ferry board'):'')+local('Return to the village','close'):action('Take Elise’s field folio','accept','perfumer'));
    }
    if(!c.started)return frontMatter('Bourg des Saules',siteById[opened].name,'<div class="wa-map-opening">'+villageDetail(['perfumer'])+line('Mara has your field folio. Find her west of the square.')+'</div>',route('perfumer','Trace the perfumery')+local('Return to the village','close'));
    if(opened==='market')return market(c);
    if(opened==='garden')return garden(c);
    if(opened==='wheel'||opened==='bellows')return station(c);
    if(opened==='sluice')return chest(c);
    if(opened==='cedar')return board(c);
    if(opened==='still')return bench(c);
    if(c.complete){
      const formula=[...new Set(c.blend)].map(id=>{
        const count=c.blend.filter(sample=>sample===id).length;
        return `<li><span class="wa-formula-marker" style="--thread:${colors[id]}"></span><span>${specimens[id].title}</span><b>${count} ${count===1?'measure':'measures'}</b></li>`;
      }).join('');
      const record=`<div class="wa-homecoming">${plate('flask')}<div><h3>First Ferry</h3><ul>${formula}</ul></div></div>`;
      return frontMatter('Village square','The first ferry',record+say('Mara','mara_end')+pin(voices.ending),local('Stay in the village','close'));
    }
    return frontMatter('Village square','At the fountain',c.bottled?finalBottle(line('Mara, Inès and Neri are waiting. Open the flacon for the crossing.')):('<div class="wa-map-opening">'+villageDetail(['fountain'])+line('Bring the finished fragrance here for the ferry’s departure.')+'</div>'),c.bottled?action('Unstopper First Ferry','offer','fountain'):local('Leave the fountain','close'));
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
      inner.innerHTML=page;
      lastContent=page;
      const sealHeading=inner.querySelector('#wa-seal-title');
      const enteringSeal=sealHeading && !frame.classList.contains('wa-seal-quest');
      frame.classList.toggle('wa-seal-quest',Boolean(sealHeading));
      if(enteringSeal){
        inner.scrollTop=0;
        if(hadFocus)sealHeading.focus({preventScroll:true});
      } else if(hadFocus){
        const buttons=[...inner.querySelectorAll('button')];
        const next=buttons.find(b=>JSON.stringify(b.dataset)===previous)
          ||buttons.find(b=>b.dataset.kind==='walk')||buttons[0]||inner.querySelector('h2');
        next?.focus({preventScroll:true});
      }
    }
    frame.classList.toggle('wa-workshop',opened==='still');
  }
  async function act(type,target,value) {
    notify('');
    const out=await send({type,target,...(value?{value}:{})});
    if(out?.ok===false) {notify(out.reason,'error');return;}
    onEffect(({dose:'pour',engage:'grind',rubbing:'paper',observe:'paper',unlatch:'wood',collect:'glass',offer:'discovery',stopper:'glass',accept:'paper'})[type]||'glass');
    if(type==='observe' && opened==='still') {
      const next=['fresh','noon','dusk'].find(p=>p!==value && !state?.chapter?.observed.includes(p));
      if(next)selected=next;
    }
    if(type==='engage'&&(target!=='bellows'||!solo()))notify(solo()?'The weight holds. Step back and reach the other end.':'Hold your place while your companion acts.');
    else if(type==='accept')notify('The village plan and sample case are in your field folio.');
    else if(type==='collect')notify('Added to the shared sample case.');
    draw();
  }
  function dispatch(e) {
    if(e.target.closest('.wa-exit')){close();return;}
    const b=e.target.closest('[data-kind]');
    if(!b)return;
    const {kind,value,type,target}=b.dataset;
    if(kind==='action'){act(type,target,value).catch(()=>notify('The action did not reach the room. Try again.','error'));return;}
    if(kind==='close'){close();return;}
    if(kind==='track'){close();onTrack?.(value);return;}
    if(kind==='walk'){close();onWalk?.(value);return;}
    if(kind==='inspect-sample'){inspected=inspected===value?'':value;onEffect('paper');}
    if(kind==='glassware'){onBench?.();return;}
    if(kind==='turn') {sealTurn+=Number(value);onEffect('grind');}
    if(kind==='witness') {selected=value;onEffect('paper');}
    if(kind==='tab'){tab=value;onEffect('paper');}
    const outcome=kind==='tab'?{flesh:'Juice from the flesh wets the paper.',pith:'The white pith leaves no oil spot.',rind:'Rind oil marks the wrap. Compare the two molecular structures.',rub:'The rubbed flower releases its scent. Compare the two molecular structures.'}[value]:'';
    notify(outcome,'announcement');draw();
    if(kind==='turn')notify(inner.querySelector('.wa-stamp-caption')?.textContent,'announcement');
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
