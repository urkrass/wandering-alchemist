import './chapter.css';
import {icon,plate,specimens,stitching,collection,specimenSheet,mechanism,crossSection,rubbings,routeButton} from './quest-plates.js';
import {sites,nearestSite,objective,ingredients,ingredientIds,voices,gearActive} from '../shared/chapter.js';
import {baseChart,chartX,chartY} from './village-map.js';
import {chartWidth,chartHeight} from './art/chart-projection.js';
import {bindRiverMechanism,riverMechanism} from './river-mechanism.js';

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
const frontMatter=(label,title,body,buttons='',stage='')=>({label,title,body,buttons,stage});
const say=(who,id)=>`<blockquote class="wa-speech"><b>${who}</b><span>“${voices[id]}”</span></blockquote>`;
const pin=str=>`<p class="wa-pencilled">${str}</p>`;
const line=str=>`<p class="wa-instruction">${str}</p>`;
const ticket=(text,kind='')=>`<div class="wa-ticket ${kind}">${icon(kind==='wa-success'?'check':'info')}<span>${text}</span></div>`;
export function createChapter({mount,send,voice=()=>{},onEffect=()=>{},onBench=null,onTrack=null,onWalk=null,onGuide=()=>{}}) {
  const frame=document.createElement('section');
  frame.className='wa-chapter';
  frame.setAttribute('role','dialog');
  frame.setAttribute('aria-labelledby','wa-page-title');
  frame.hidden=true;
  frame.innerHTML=`<button type="button" class="wa-exit game-button game-button--quiet" aria-label="Close folio">${icon('close')}</button>
    <div class="wa-inner"><div class="wa-leaf">
      <header class="wa-leaf-head"><div class="wa-location"></div><h2 id="wa-page-title" tabindex="-1"></h2></header>
      <div class="wa-copy"></div><footer class="wa-page-actions"></footer>
    </div></div><div class="wa-message" role="status" hidden></div>`;
  mount.appendChild(frame);
  const location=frame.querySelector('.wa-location'), heading=frame.querySelector('h2');
  const copy=frame.querySelector('.wa-copy'), footer=frame.querySelector('.wa-page-actions'), note=frame.querySelector('.wa-message');
  const quietMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let state=null, opened='', tab='', memo='', selected='', restoreFocus=null, activeDrop='', sealTurn=0;
  let recordedNow=0, rendered=null, inspected='', reviewing=false, viewVersion=0;
  let stampDrag=null, ignoreStampClick=false, chestReveal=0;
  const route=(id,label)=>onTrack?routeButton(id,label):'';
  const sound=(id)=>voice(id,voices[id]);
  const near=()=>nearestSite(state?.player);
  const serverNow=()=>Number.isFinite(state?.clock)?state.clock*1000:Date.now();
  const solo=()=>!state?.players || (Array.isArray(state.players)?state.players.length:Object.keys(state.players).length)<2;
  const notify=(message='',kind='info')=>{
    const words=typeof message==='string'?message:'';
    note.dataset.kind=kind;note.textContent=words;note.hidden=!words;
  };
  function close() {
    viewVersion++; opened=''; memo=''; frame.hidden=true; notify('');
    stampDrag=null;ignoreStampClick=false;
    clearTimeout(chestReveal);chestReveal=0;
    if(restoreFocus?.isConnected) restoreFocus.focus({preventScroll:true});
    restoreFocus=null;
  }
  function show(id) {
    if(!state?.chapter) return;
    if(!opened) restoreFocus=document.activeElement;
    viewVersion++; opened=id; tab=''; selected=''; inspected=''; sealTurn=0; reviewing=false; memo=''; notify('');
    stampDrag=null;ignoreStampClick=false;
    clearTimeout(chestReveal);chestReveal=0;
    draw(true);
    frame.hidden=false;
    copy.scrollTop=0;
    heading.focus({preventScroll:true});
  }
  function openSite(id) {
    if(!Object.hasOwn(siteById,id) || !state?.player) return false;
    const s=siteById[id],p=state.player;
    if(Math.hypot(p.x-s.x,p.z-s.z)>2.65) return false;
    const c=state.chapter;
    if(!c) return false;
    if(!c.started && id!=='perfumer'){
      onTrack?.('perfumer');
      onGuide('Find Mara at the perfumery to start the chapter.');
      return true;
    }
    if(id==='fountain' && !c.bottled && !c.complete){
      onGuide('Bring First Ferry here once you’ve blended and stoppered it.');
      return true;
    }
    show(id);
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
      content=`<div class="wa-map-opening">${villageDetail(focus)}<div><h3>The village route</h3>${line(objective(c))}</div></div>`;
    }
    return frontMatter('Elise’s notes','The field folio','<nav class="wa-chapter-tabs" aria-label="Folio pages">'+controls+'</nav>'+content,'',tab||'map');
  }
  function seal(c,id,target,label,title,sampleText,packLabel) {
    const matched=c.seals.includes(id), collected=c.items.includes(id);
    const stage=collected?'collected':matched?'matched':'matching';
    const sampleNote=`<p class="wa-seal-note${id==='lavender'?' wa-pressed-wrap':''}">${stitching(id)}<span>${sampleText}</span></p>`;
    const sequence={orange:['lavender','vanilla','orange'],lavender:['vanilla','orange','lavender'],vanilla:['orange','vanilla','lavender']}[id];
    const index=(sealTurn%sequence.length+sequence.length)%sequence.length;
    const chosen=matched||collected?id:sequence[index], candidate=ingredients[chosen], value=candidate.molecule.toLowerCase();
    const clue={orange:'A ring, two C=C bonds and no oxygen.',lavender:'An open chain with an OH and a short branch on the same carbon.',vanilla:'A ring bearing CHO, OH and OCH₃.'}[id];
    const status=collected?`${ingredients[id].name} is in the shared case.`:matched?'Wax impression matched. Pack the sample.':'Turn the drum with the arrows or swipe the plate.';
    const stamp=`<span class="wa-drum-plate">${moleculeDrawing(chosen,sealViewboxes[chosen])}</span>`;
    const body=`<section class="wa-seal" data-seal-state="${stage}" aria-labelledby="wa-seal-title">
      <div class="wa-seal-heading">
        <h3 id="wa-seal-title" tabindex="-1">Match the structures</h3>
        <p>${stage==='matching'?'':icon('check')}${status}</p>
      </div>
      <div class="wa-comparator">
        <figure class="wa-rubbing-print">
          <figcaption>Paper impression</figcaption>
          ${moleculeDrawing(id,sealViewboxes[id],clue)}
        </figure>
        <figure class="wa-die">
          <span class="wa-diagram-title">Seal drum</span>
          ${stage==='matching'
            ?`<button type="button" class="wa-stamp-face" data-kind="action" data-type="imprint" data-target="${target}" data-value="${value}" aria-label="Stamp the ${candidate.molecule} impression">${stamp}</button>`
            :`<div class="wa-stamp-face wa-stamp-matched">${stamp}</div>`}
          <figcaption class="wa-stamp-caption">${candidate.molecule} · ${candidate.formula}</figcaption>
        </figure>
      </div>
      <div class="wa-seal-notes">
        <p class="wa-seal-clue">${clue}</p>
        ${sampleNote}
      </div>
    </section>`;
    const detents=sequence.map((_,stop)=>`<i${stop===index?' class="is-current"':''}></i>`).join('');
    const controls=`<div class="wa-drum-controls" role="group" aria-label="Rotate the seal drum">
      ${btn(icon('left'),'turn','data-value="-1" aria-label="Turn the seal drum left"')}
      <span class="wa-drum-index" role="img" aria-label="Stamp ${index+1} of ${sequence.length}"><span class="wa-drum-detents" aria-hidden="true">${detents}</span><span aria-hidden="true">${index+1} / ${sequence.length}</span></span>
      ${btn(icon('right'),'turn','data-value="1" aria-label="Turn the seal drum right"')}
    </div>`;
    const buttons=collected?local('Return to the village','close','','primary'):
      matched?action(packLabel,'collect',target,id):controls+action('Press the wax seal','imprint',target,value);
    return frontMatter(label,title,body,`<div class="wa-seal-tools">${buttons}</div>`,'seal');
  }
  function market(c){
    if(tab==='rind'||c.seals.includes('orange')||c.items.includes('orange'))return seal(c,'orange','market','Market square','The orange barrow','Oil from the rind · three orange stitches','Fold the peel into the case');
    const instruction={flesh:'Juice wets the paper. Elise’s red thread marks the skin.',pith:'The white pith bends without leaving an oil spot.'}[tab]||'Press a part of the fruit. Find where the fragrant oil beads on paper.';
    return frontMatter('Market square','The orange barrow',`<div class="wa-spread wa-fruit-task"><div class="wa-fruit-stage">${crossSection(tab)}</div><div class="wa-annotation"><h3>Where is the oil?</h3>${line(instruction)}</div></div>`);
  }
  function garden(c){
    if(tab==='rub'||c.seals.includes('lavender')||c.items.includes('lavender'))return seal(c,'lavender','garden','Kitchen garden','The lavender terrace','Rubbed flower head · two violet stitches','Wrap the flowering sprig');
    return frontMatter('Kitchen garden','The lavender terrace',specimenSheet('lavender','The marked sprig',say('Inès','ines_garden')),local('Rub the marked flower head','tab','rub','primary'));
  }
  function riverPicture(c,site,winding,opened,actionable){
    const wedged=winding&&Boolean(c.wheel?.wedged);
    const holdUntil=wedged?Date.now()+c.wheel.until-serverNow():0;
    return riverMechanism({site,winding,opened,actionable,wedged,holdUntil});
  }
  function station(c){
    const west=opened==='wheel',key=west?'wheel':'air',ready=west?c.tide==='open':c.bottled;
    const label=west?'River landing':'Mara’s workshop',name=west?'The sluice wheel':'The air treadle';
    const active=gearActive(c,key,serverNow()), first=west?'sluice':'treadle',second=west?'chest':'flask';
    const carrying=active&&solo()&&c[key]?.wedged;
    const blocked=!west&&c.blend.length<6;
    const control=!carrying&&!ready&&!blocked?{id:first,type:'engage',target:opened,label:west?'Turn the illustrated wheel':'Work the illustrated treadle'}:null;
    const picture=west?riverPicture(c,opened,active,ready,Boolean(control)):
      mechanism(first,second,active||ready,['Treadle','Keep air flowing','Flacon','Fit the stopper'],control);
    if(ready)return frontMatter(label,name,picture+line(west?'The ferry chest is open.':c.complete?'First Ferry has crossed the water.':'The stopper is fitted. First Ferry can travel.'),west?route('sluice','Trace the landing'):route('fountain','Trace the fountain'));
    if(blocked)return frontMatter(label,name,picture+line('Fill the flacon with six measures before working the treadle.'),route('still','Trace the workbench'));
    const instruction=west?(solo()?'The pawl holds the rope briefly so you can reach the chest.':'Stay by the winch once the rope is taut so your companion can lift the latch.'):(solo()?'Hang the weight from the treadle, then return to fit the stopper.':'Press the treadle and stay here while your companion fits the stopper.');
    const holding=c[key]?.id===state?.playerId;
    const status=active
      ?carrying?(west?'The pawl is holding. Head east to lift the latch.':'The weight is holding. Return to the bench and fit the stopper.')
        :holding?'Hold your place while your companion acts.':'Your companion is holding the mechanism.'
      :instruction;
    const main=carrying&&onWalk
      ?local(west?'Walk to the ferry chest':'Walk back to the blending bench','walk',west?'sluice':'still')
      :action(west?'Wind the wheel':'Press the treadle','engage',opened);
    return frontMatter(label,name,picture+`<p class="wa-mechanism-status${active?' is-ready':''}">${active?icon('check'):''}${status}</p>`,main);
  }
  function chest(c) {
    const isOpen=c.tide==='open';
    if(isOpen&&!chestReveal)return seal(c,'vanilla','sluice','River landing','The flood chest','Vanilla pod · one umber stitch','Pack the sealed jar');
    const winding=gearActive(c,'wheel',serverNow());
    const picture=riverPicture(c,'sluice',winding,isOpen,!isOpen);
    const instruction=isOpen?'The chest is open.':winding?'The rope is taut. Lift the latch to open the chest.':'Wind the sluice wheel to pull the rope taut.';
    const actions=isOpen?'':action('Lift the chest latch','unlatch','sluice')+(!winding?route('wheel','Trace the wheel'):'');
    return frontMatter('River landing','The flood chest',picture+line(instruction),actions);
  }
  function board(c) {
    const instruction=c.cedar?'Elise’s instructions are in your folio. Compare the strips at Mara’s bench.':'Press paper onto each carving to recover the words.';
    return frontMatter('Old ferry landing','The old ferry board',`<div class="wa-board-task">${line(instruction)}<span class="wa-count-note">${c.inscriptions.length} of 3 rubbings recovered</span></div>`+rubbings(c),c.cedar?route('still','Trace the blending bench')+local('Keep the rubbing','close'):'');
  }
  function finalBottle(words,caption='First Ferry'){
    return `<div class="wa-final-bottle">${plate('flask')}<div><h3>${caption}</h3>${words}</div></div>`;
  }
  const periods={fresh:'Morning',noon:'Noon',dusk:'Dusk'};
  function witnessRail(c,chosen){
    const controls=Object.entries(periods).map(([p,label])=>`<button type="button" class="wa-time game-button game-button--${p===chosen?'secondary is-selected':'quiet'}" data-kind="witness" data-value="${p}" aria-pressed="${p===chosen}"><i class="wa-sun-${p}" aria-hidden="true"></i><span>${label}</span>${c.observed.includes(p)?'<small aria-label="Filed">✓</small>':''}</button>`).join('');
    return `<div class="wa-times" role="group" aria-label="Time of day">${controls}</div>${strips(chosen)}`;
  }
  function bench(c) {
    if(c.items.length<3 || !c.cedar){
      const guide=c.items.length<3?'Bring all three samples before blending.':'The samples are ready. Bring Elise’s instructions from the ferry board.';
      return frontMatter('Mara’s workshop','The blending bench',line(guide)+fieldCollection(c),!c.cedar?route('cedar','Trace the ferry board'):'','workshop-lock');
    }
    const chosen=selected||Object.keys(periods).find(p=>!c.observed.includes(p))||'dusk';
    const reading=c.observed.length<3, filling=c.blend.length<6, stopper=!filling&&!c.bottled;
    const glassware=onBench?local('Handle the glassware','glassware','','secondary'):'';
    const review=btn(reviewing?'Hide paper witnesses':'Review paper witnesses','review-witnesses',`aria-expanded="${reviewing}" aria-controls="wa-witness-reference"`);
    let title,task,actions;
    if(c.bottled){
      title='First Ferry is ready';
      task=line(c.complete?'First Ferry crossed the water.':'Carry the stoppered flacon to the fountain.');
      actions=route('fountain','Trace the fountain');
    } else if(reading){
      title='Paper witnesses';
      task=line('Compare the scent left on each strip through the day.')+witnessRail(c,chosen);
      actions=c.observed.includes(chosen)?line('This witness is already filed.'):
        action(`File the ${periods[chosen].toLowerCase()} witness`,'observe','still',chosen);
    } else if(filling){
      title='Blend First Ferry';
      const bottles=ingredientIds.map(id=>`<button type="button" class="wa-sample" draggable="true" data-kind="action" data-type="dose" data-target="still" data-value="${id}" aria-label="Add one measure of ${ingredients[id].name}">${glass(id)}<span>${ingredients[id].name}</span>${stitching(id)}</button>`).join('');
      task=line('Start with the longest-lasting scent. The stitches tell you how many measures to pour.')+`<div class="wa-bottles">${bottles}</div>`;
      actions=review+glassware;
    } else {
      title='Fit the glass stopper';
      const aired=gearActive(c,'air',serverNow());
      const guide=aired?'The air treadle is working. Fit the stopper now.':solo()?'Hang the weight from the air treadle west of the bench, then return to fit the stopper.':'Have a companion work the air treadle west of the bench while you fit the stopper.';
      task=line(guide)+(aired?'':route('bellows','Trace the air treadle'));
      actions=glassware+action('Fit the stopper','stopper','still');
    }
    const measures=Array.from({length:6},(_,i)=>`<i style="--liquid:${colors[c.blend[i]]||'transparent'}"></i>`).join('');
    const flacon=c.bottled?plate('flask'):glass('blend',c.blend.length/6);
    const receiver=`<div class="wa-receiver" data-receiver="1">
      ${stopper?`<button type="button" class="wa-receiver-flask" data-kind="action" data-type="stopper" data-target="still" aria-label="Stopper the illustrated flacon">${flacon}</button>`:flacon}
      <div><strong>First Ferry</strong><span class="wa-measures" aria-hidden="true">${measures}</span><small>${c.blend.length} of 6 measures</small></div>
    </div>`;
    const reference=!reading&&filling?`<section class="wa-workbench-reference" id="wa-witness-reference" aria-labelledby="wa-reference-title" ${reviewing?'':'hidden'}><h3 id="wa-reference-title">Paper witnesses</h3>${reviewing?witnessRail(c,chosen):''}</section>`:'';
    const stage=reading?'witnesses':filling?'blend':stopper?'stopper':'bottled';
    const body=`<div class="wa-workbench" data-workbench-stage="${stage}"><section class="wa-workbench-task"><h3 tabindex="-1">${title}</h3>${task}</section>${receiver}${reference}</div>`;
    return frontMatter('Mara’s workshop','The blending bench',body,actions,stage);
  }
  function content(c) {
    if(opened==='journal')return journal(c);
    if(opened==='perfumer'){
      if(c.bottled||c.complete)return frontMatter('Mara’s perfumery','The last perfumer',finalBottle(say('Mara','mara_end')),route('fountain','Trace the fountain')+local('Return to the village','close'));
      const intro=!c.started?say('Mara','mara_start'):c.items.length<3?line('Collect a specimen from each of the three locations.'):c.cedar?say('Mara','mara_still'):line('Elise cut the missing instructions into the ferry board beneath the cedar.');
      return frontMatter('Mara’s perfumery','The last perfumer',intro+fieldCollection(c),c.started?(c.items.length===3?route(c.cedar?'still':'cedar',c.cedar?'Trace the workbench':'Trace the ferry board'):'')+local('Return to the village','close'):action('Take Elise’s field folio','accept','perfumer'));
    }
    if(opened==='market')return market(c);
    if(opened==='garden')return garden(c);
    if(opened==='wheel'||opened==='bellows')return station(c);
    if(opened==='sluice')return chest(c);
    if(opened==='cedar')return board(c);
    if(opened==='still')return bench(c);
    const formula=[...new Set(c.blend)].map(id=>{
      const count=c.blend.filter(sample=>sample===id).length;
      return `<li><span class="wa-formula-marker" style="--thread:${colors[id]}"></span><span>${specimens[id].title}</span><b>${count} ${count===1?'measure':'measures'}</b></li>`;
    }).join('');
    const record=`<div class="wa-homecoming">${plate('flask')}<div><h3>${c.complete?'The first ferry':'First Ferry'}</h3>
      ${c.complete?say('Mara','mara_end')+pin(voices.ending):line('Mara, Inès and Neri are waiting. Open the flacon for the crossing.')}
      <ul>${formula}</ul></div></div>`;
    return frontMatter('Village square','At the fountain',record,c.complete?local('Stay in the village','close','','primary'):action('Unstopper First Ferry','offer','fountain'));
  }
  function drawBody(body) {
    const current=copy.firstElementChild;
    if(rendered?.site!==opened||!current?.matches('.wa-seal, .wa-workbench, .wa-homecoming')){
      copy.innerHTML=body;
      return;
    }
    const template=document.createElement('template');
    template.innerHTML=body;
    const next=template.content.firstElementChild;
    if(current.matches('.wa-seal')&&next.matches('.wa-seal')){
      current.dataset.sealState=next.dataset.sealState;
      current.querySelector('.wa-seal-heading p').replaceWith(next.querySelector('.wa-seal-heading p'));
      current.querySelector('.wa-die').replaceWith(next.querySelector('.wa-die'));
    } else if(current.matches('.wa-workbench')&&next.matches('.wa-workbench')){
      current.dataset.workbenchStage=next.dataset.workbenchStage;
      const task=current.querySelector('.wa-workbench-task'), nextTask=next.querySelector('.wa-workbench-task');
      if(!task.isEqualNode(nextTask))task.replaceWith(nextTask);
      const receiver=current.querySelector('.wa-receiver'), nextReceiver=next.querySelector('.wa-receiver');
      if(!receiver.isEqualNode(nextReceiver))receiver.replaceChildren(...nextReceiver.childNodes);
      const reference=current.querySelector('.wa-workbench-reference'), nextReference=next.querySelector('.wa-workbench-reference');
      if(!reference?.isEqualNode(nextReference)){
        reference?.remove();
        if(nextReference)current.append(nextReference);
      }
    } else if(current.matches('.wa-homecoming')&&next.matches('.wa-homecoming')){
      current.lastElementChild.replaceWith(next.lastElementChild);
    } else {
      copy.replaceChildren(template.content);
    }
  }
  function draw(force=false) {
    if(!opened||!state?.chapter) return;
    const c=state.chapter;
    const fp=JSON.stringify([opened,tab,selected,inspected,sealTurn,reviewing,Boolean(chestReveal),c,solo(),gearActive(c,'wheel',serverNow()),gearActive(c,'air',serverNow())]);
    if(!force && fp===memo) return;
    memo=fp;
    const page=content(c);
    const active=document.activeElement;
    const bodyChanged=rendered?.body!==page.body, actionsChanged=rendered?.buttons!==page.buttons;
    const stageChanged=rendered?.site!==opened||rendered?.stage!==page.stage;
    const hadFocus=copy.contains(active)||footer.contains(active);
    const control=hadFocus&&active.matches('button')?JSON.stringify(active.dataset):null;
    const startingSeal=stageChanged&&page.stage==='seal';
    if(rendered?.label!==page.label)location.innerHTML=icon(opened==='journal'?'book':'location')+page.label;
    if(rendered?.title!==page.title)heading.textContent=page.title;
    if(bodyChanged)drawBody(page.body);
    if(actionsChanged){
      footer.innerHTML=page.buttons;
      footer.hidden=!page.buttons;
    }
    frame.classList.toggle('wa-seal-quest',page.stage==='seal');
    if(stageChanged)copy.scrollTop=0;
    if(hadFocus&&!active.isConnected){
      const buttons=[...copy.querySelectorAll('button'),...footer.querySelectorAll('button')];
      const next=(startingSeal&&copy.querySelector('#wa-seal-title'))
        ||(control&&buttons.find(b=>JSON.stringify(b.dataset)===control))
        ||footer.querySelector('button')||copy.querySelector('button')||heading;
      next.focus({preventScroll:true});
      if(copy.contains(next)){
        const bounds=next.getBoundingClientRect(), visible=copy.getBoundingClientRect();
        if(bounds.top<visible.top||bounds.bottom>visible.bottom)next.scrollIntoView({block:'nearest'});
      }
    }
    rendered={...page,site:opened};
  }
  async function act(type,target,value) {
    const origin=viewVersion;
    notify('');
    const out=await send({type,target,...(value?{value}:{})});
    if(viewVersion!==origin)return;
    if(out?.ok===false) {notify(out.reason,'error');return;}
    onEffect(({dose:'pour',engage:'grind',rubbing:'paper',observe:'paper',unlatch:'wood',collect:'glass',offer:'discovery',stopper:'glass',accept:'paper'})[type]||'glass');
    if(type==='observe' && opened==='still') {
      const next=Object.keys(periods).find(p=>p!==value && !state?.chapter?.observed.includes(p));
      if(next)selected=next;
    }
    if(type==='accept')notify('The village plan and sample case are in your field folio.','announcement');
    else if(type==='imprint')notify('Correct stamp. Choose the packing action.','announcement');
    else if(type==='collect')notify('Sample added to the case.','announcement');
    draw();
  }
  function turnSeal(direction) {
    const face=copy.querySelector('button.wa-stamp-face');
    if(!face||Math.abs(direction)!==1)return;
    const keepFocus=document.activeElement===face;
    const ghost=!quietMotion.matches&&typeof face.animate==='function'?face.querySelector('.wa-drum-plate').cloneNode(true):null;
    sealTurn+=direction;
    notify('');
    onEffect('grind');
    draw();
    const next=copy.querySelector('button.wa-stamp-face');
    if(keepFocus)next?.focus({preventScroll:true});
    if(ghost&&next){
      ghost.classList.add('wa-drum-ghost');
      ghost.setAttribute('aria-hidden','true');
      const incoming=next.querySelector('.wa-drum-plate');
      next.append(ghost);
      const turn={duration:250,easing:'cubic-bezier(.27,.68,.29,.99)'};
      const edge=sign=>`translateX(${sign*31}%) rotateY(${sign*-52}deg)`;
      incoming.animate([
        {transform:edge(direction),opacity:0},
        {opacity:0,offset:.25},
        {transform:'none',opacity:1}
      ],turn);
      const departing=ghost.animate([
        {transform:'none',opacity:1},
        {opacity:.08,offset:.50},
        {transform:edge(-direction),opacity:0}
      ],turn);
      departing.finished.then(()=>ghost.remove(),()=>ghost.remove());
    }
    notify(copy.querySelector('.wa-stamp-caption')?.textContent,'announcement');
  }
  function dispatch(e) {
    if(e.target.closest('.wa-exit')){close();return;}
    const b=e.target.closest('[data-kind]');
    if(!b)return;
    const {kind,value,type,target}=b.dataset;
    if(kind==='turn'){turnSeal(Number(value));return;}
    if(ignoreStampClick&&e.detail>0&&b.matches('button.wa-stamp-face')){ignoreStampClick=false;return;}
    if(kind==='action'){act(type,target,value).catch(()=>notify('The action did not reach the room. Try again.','error'));return;}
    if(kind==='close'){close();return;}
    if(kind==='track'){close();onTrack?.(value);return;}
    if(kind==='walk'){close();onWalk?.(value);return;}
    if(kind==='inspect-sample'){inspected=inspected===value?'':value;onEffect('paper');}
    if(kind==='glassware'){onBench?.();return;}
    if(kind==='witness') {selected=value;onEffect('paper');}
    if(kind==='review-witnesses') {reviewing=!reviewing;onEffect('paper');}
    if(kind==='tab'){tab=value;onEffect('paper');}
    const outcome=kind==='tab'?{flesh:'Juice from the flesh wets the paper.',pith:'The white pith leaves no oil spot.',rind:'Rind oil marks the wrap. Compare the two molecular structures.',rub:'The rubbed flower releases its scent. Compare the two molecular structures.'}[value]:'';
    notify(outcome,'announcement');draw();
    if(kind==='review-witnesses'&&reviewing)copy.querySelector('.wa-workbench-reference')?.scrollIntoView({block:'nearest'});
  }
  frame.addEventListener('click',dispatch);
  bindRiverMechanism(frame);
  frame.addEventListener('keydown',e=>{
    if(!e.target.matches('button.wa-stamp-face')||(e.key!=='ArrowLeft'&&e.key!=='ArrowRight'))return;
    e.preventDefault();
    turnSeal(e.key==='ArrowLeft'?-1:1);
  });
  frame.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    ignoreStampClick=false;
    const face=e.target.closest('button.wa-stamp-face');
    stampDrag=face?{id:e.pointerId,x:e.clientX,y:e.clientY,face,plate:face.querySelector('.wa-drum-plate')}:null;
  });
  frame.addEventListener('pointermove',e=>{
    if(stampDrag?.id!==e.pointerId)return;
    const {face,plate,x,y}=stampDrag, dx=e.clientX-x, dy=e.clientY-y;
    if(!face.isConnected){stampDrag=null;return;}
    if(Math.abs(dx)<12||Math.abs(dx)<1.25*Math.abs(dy))return;
    if(!face.hasPointerCapture(e.pointerId))face.setPointerCapture(e.pointerId);
    if(!quietMotion.matches)plate.style.transform=`translateX(${Math.max(-10,Math.min(10,dx*.13))}px)`;
  });
  frame.addEventListener('pointerup',e=>{
    if(stampDrag?.id!==e.pointerId)return;
    const {x,y,face,plate}=stampDrag, dx=e.clientX-x, dy=e.clientY-y;
    stampDrag=null;
    plate.style.removeProperty('transform');
    ignoreStampClick=Math.hypot(dx,dy)>12;
    if(face.isConnected&&Math.abs(dx)>=36&&Math.abs(dx)>1.25*Math.abs(dy))turnSeal(dx<0?1:-1);
  });
  function cancelStampDrag(e){
    if(stampDrag?.id!==e.pointerId)return;
    stampDrag.plate.style.removeProperty('transform');
    stampDrag=null;
  }
  frame.addEventListener('pointercancel',cancelStampDrag);
  frame.addEventListener('lostpointercapture',cancelStampDrag);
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
        if(prev.tide==='closed' && s.chapter.tide==='open' && opened==='sluice'){
          if(!quietMotion.matches){
            chestReveal=setTimeout(()=>{chestReveal=0;draw();},440);
          }
          sound('neri_open');
        }
        if(!prev.complete && s.chapter.complete){
          if(opened==='fountain')sound('ending');
          else onGuide('First Ferry has crossed the water.');
        }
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
