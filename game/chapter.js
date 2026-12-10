import './chapter.css';
import {icon,plate,specimens,stitching,collection,specimenSheet,mechanism,crossSection,rubbings,routeButton} from './quest-plates.js';
import {sites,nearestSite,objective,ingredients,ingredientIds,voices,gearActive} from '../shared/chapter.js';
import {baseChart,chartX,chartY} from './village-map.js';
import {chartWidth,chartHeight} from './art/chart-projection.js';
import {bindRiverMechanism,riverMechanism} from './river-mechanism.js';
import {handAt,questStops} from './quest-directions.js';

const siteById = Object.fromEntries(sites.map(s=>[s.id,s]));
const walkLabels={
  perfumer:'Walk to Mara',
  market:'Walk to the orange barrow',
  garden:'Walk to the lavender terrace',
  wheel:'Walk to the sluice wheel',
  sluice:'Walk to the ferry chest',
  cedar:'Walk to the ferry board',
  still:'Walk to the blending bench',
  bellows:'Walk to the air treadle',
  fountain:'Walk to the fountain'
};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const actionStyles={action:'primary',glassware:'primary',walk:'primary'};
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
const specimenClues={orange:'Find where the fruit leaves an oil spot.',lavender:'Rub the violet-threaded flower.'};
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
  let state=null, opened='', tab='', memo='', selected='', restoreFocus=null, activeDrop='', sealChoice='';
  let recordedNow=0, rendered=null, inspected='', reviewing=false, viewVersion=0;
  let showingOpenedChest=false, openingChest=false;
  const route=(id,label)=>onTrack?routeButton(id,label):'';
  const walk=(id)=>id?(onWalk?local(walkLabels[id],'walk',id):route(id,walkLabels[id])):'';
  const sound=(id)=>voice(id,voices[id]);
  const near=()=>nearestSite(state?.player);
  const serverNow=()=>Number.isFinite(state?.clock)?state.clock*1000:Date.now();
  const party=()=>Array.isArray(state?.players)?state.players:Object.values(state?.players||{});
  const solo=()=>party().length<2;
  const mechanismHand=(c,key,site)=>handAt(c,key,site,state?.playerId,party(),serverNow());
  function nextStop(c,specimen=''){
    const stops=questStops(c,state?.playerId,party(),serverNow());
    return (stops.find(stop=>stop.key===specimen)||stops[0])?.id;
  }
  const notify=(message='',kind='info')=>{
    const words=typeof message==='string'?message:'';
    note.dataset.kind=kind;note.textContent=words;note.hidden=!words;
  };
  function close() {
    viewVersion++; opened=''; memo=''; frame.hidden=true; notify('');
    showingOpenedChest=false;openingChest=false;
    if(restoreFocus?.isConnected) restoreFocus.focus({preventScroll:true});
    restoreFocus=null;
  }
  function show(id) {
    if(!state?.chapter) return;
    if(!opened) restoreFocus=document.activeElement;
    viewVersion++; opened=id; tab=''; selected=''; inspected=''; sealChoice=''; reviewing=false; memo=''; notify('');
    showingOpenedChest=false;openingChest=false;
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
  function fieldCollection(c,withRoute=true) {
    let body=collection(c,inspected);
    if(inspected){
      const s=specimens[inspected];
      body+=`<div class="wa-field-note"><div><h4>${s.who}</h4><p>${c.items.includes(inspected)?ingredients[inspected].description:s.hint}</p></div>${withRoute&&c.started&&!c.items.includes(inspected)?walk(nextStop(c,inspected)):''}</div>`;
    }
    return body;
  }
  function specimenPrompt(c) {
    if(inspected){
      const compound=ingredients[inspected];
      if(c.items.includes(inspected))return `${compound.molecule} · ${compound.formula}`;
      if(inspected!=='vanilla')return specimenClues[inspected];
      if(c.tide==='open')return 'Find the parcel inside the ferry chest.';
      const hand=mechanismHand(c,'wheel','wheel');
      if(hand==='released')return 'Lift the latch while the rope is taut.';
      if(hand==='waiting')return 'Meet your companion at the ferry landing.';
      return 'Wind the sluice wheel.';
    }
    if(!c.started)return 'Help me remake First Ferry.';
    if(c.items.length<ingredientIds.length)return 'Gather three scents for First Ferry.';
    if(!c.cedar)return 'Read Elise’s old ferry board.';
    if(c.observed.length<3)return 'Compare the scent strips at the bench.';
    if(c.blend.length<6)return 'Blend First Ferry at the workbench.';
    return nextStop(c)==='bellows'?'Get air flowing at the treadle.':'Fit the stopper at the bench.';
  }
  function perfumer(c) {
    const label='Mara’s perfumery',title='The last perfumer',leave=local('Return to the village','close');
    if(c.bottled||c.complete)return frontMatter(label,title,finalBottle(say('Mara','mara_end')),c.complete?leave:walk('fountain'));
    const total=ingredientIds.length, collected=c.items.length;
    const count=c.started?`<span class="wa-specimen-count" role="img" aria-label="${collected} of ${total} specimens collected">${collected} / ${total}</span>`:'';
    const body=`<section class="wa-specimen-stage" aria-label="Elise’s specimens">
      ${collection(c,inspected,{summary:false})}
      <div class="wa-specimen-status"><p class="wa-specimen-prompt">${specimenPrompt(c)}</p>${count}</div>
    </section>`;
    const buttons=c.started?(walk(nextStop(c,inspected))||leave):action('Take Elise’s field folio','accept','perfumer');
    return frontMatter(label,title,body,buttons,'specimens');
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
      if(c.cedar)content=say('Elise','elise_cedar');
      else if(c.started)content=line('Rub the carvings on the old ferry board.')+walk('cedar');
      else content=line('Talk to Mara to begin.')+walk('perfumer');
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
    const plates={orange:['lavender','vanilla','orange'],lavender:['vanilla','orange','lavender'],vanilla:['orange','vanilla','lavender']}[id];
    const chosen=matched||collected?id:sealChoice||plates[0], candidate=ingredients[chosen], value=candidate.molecule.toLowerCase();
    const clue={orange:'A ring, two C=C bonds and no oxygen.',lavender:'An open chain with an OH and a short branch on the same carbon.',vanilla:'A ring bearing CHO, OH and OCH₃.'}[id];
    const status=collected?`${ingredients[id].name} is in the shared case.`:matched?'Wax impression matched. Pack the sample.':'Choose a plate, then press the seal.';
    const stamp=moleculeDrawing(chosen,sealViewboxes[chosen]);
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
          <span class="wa-diagram-title">Selected plate</span>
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
    const controls=`<div class="wa-seal-tray" role="group" aria-label="Engraved stamp plates">${plates.map(plateId=>{
      const name=ingredients[plateId].molecule;
      return `<button class="wa-seal-choice" type="button" data-kind="seal-choice" data-value="${plateId}" aria-pressed="${plateId===chosen}" aria-label="Select ${name} stamp">
        <span class="wa-seal-engraving" aria-hidden="true">${inkSvg(etch(moleculePaths[plateId]),sealViewboxes[plateId],name,'wa-choice-molecule')}</span>
        <span>${name}</span>
      </button>`;
    }).join('')}</div>`;
    const buttons=collected?(walk(nextStop(c))||local('Return to the village','close','','primary')):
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
  function riverPage(c,site,winding,lidOpen,actionable,status,actions){
    const wedged=winding&&Boolean(c.wheel?.wedged);
    const holdUntil=wedged?Date.now()+c.wheel.until-serverNow():0;
    const opening=site==='sluice'&&openingChest;
    const ready=lidOpen||winding&&(site==='wheel'||actionable);
    const controls=`<div class="wa-river-controls"><p role="status">${ready&&!opening?icon('check'):''}${status}</p>${actions?`<div class="wa-river-actions">${actions}</div>`:''}</div>`;
    const body=riverMechanism({site,winding,opened:lidOpen,opening,actionable,wedged,holdUntil,controls});
    return frontMatter('River landing',site==='wheel'?'The sluice wheel':'The flood chest',body,'','river');
  }
  function wheel(c){
    if(c.tide==='open')return riverPage(c,'wheel',false,true,false,'The ferry chest is open.',walk(nextStop(c,'vanilla')));
    const winding=gearActive(c,'wheel',serverNow());
    const latched=winding&&c.wheel?.wedged;
    const holding=winding&&c.wheel?.id===state?.playerId;
    const canWind=!winding||(!latched&&holding);
    const status=winding
      ?latched?'The pawl is holding. Head east to lift the latch.':holding?'Hold your place while your companion acts.':'Your companion has the wheel. Head to the chest.'
      :solo()?'The pawl holds the rope briefly so you can reach the chest.':'Stay by the winch once the rope is taut so your companion can lift the latch.';
    const actions=canWind?action('Wind the wheel','engage','wheel'):walk('sluice');
    return riverPage(c,'wheel',winding,false,canWind,status,actions);
  }
  function station(c){
    const label='Mara’s workshop',name='The air treadle';
    const active=gearActive(c,'air',serverNow());
    const carrying=active&&c.air?.wedged;
    const blocked=c.blend.length<6;
    const holding=active&&c.air?.id===state?.playerId;
    const canPress=(!active||(!carrying&&holding))&&!c.bottled&&!blocked;
    const control=canPress?{id:'treadle',type:'engage',target:'bellows',label:'Work the illustrated treadle'}:null;
    const picture=mechanism('treadle','flask',active||c.bottled,['Treadle','Keep air flowing','Flacon','Fit the stopper'],control);
    if(c.bottled)return frontMatter(label,name,picture+line(c.complete?'First Ferry has crossed the water.':'The stopper is fitted. First Ferry can travel.'),walk(nextStop(c)));
    if(blocked)return frontMatter(label,name,picture+line('Fill the flacon with six measures before working the treadle.'),walk(nextStop(c)));
    const instruction=solo()?'Hang the weight from the treadle, then return to fit the stopper.':'Press the treadle and stay here while your companion fits the stopper.';
    const status=active
      ?carrying?'The weight is holding. Return to the bench and fit the stopper.'
        :holding?'Hold your place while your companion acts.':'Your companion has the treadle. Fit the stopper at the bench.'
      :instruction;
    const main=canPress?action('Press the treadle','engage','bellows'):
      onWalk?local('Walk back to the blending bench','walk','still'):walk('still');
    return frontMatter(label,name,picture+`<p class="wa-mechanism-status${active?' is-ready':''}">${active?icon('check'):''}${status}</p>`,main);
  }
  function chest(c) {
    const isOpen=c.tide==='open';
    if(isOpen&&(!showingOpenedChest||tab==='parcel'))return seal(c,'vanilla','sluice','River landing','The flood chest','Vanilla pod · one umber stitch','Pack the sealed jar');
    const winding=gearActive(c,'wheel',serverNow());
    if(isOpen){
      const status=openingChest?'The latch releases.':'The vanilla parcel is inside.';
      const inspect=openingChest?'':btn('Inspect the seal','tab','data-value="parcel" data-river-inspect','primary');
      return riverPage(c,'sluice',winding,true,false,status,inspect);
    }
    const hand=mechanismHand(c,'wheel','wheel');
    if(hand==='released')return riverPage(c,'sluice',winding,false,true,
      'The rope is taut. Lift the latch to open the chest.',action('Lift the chest latch','unlatch','sluice'));
    if(hand==='waiting')return riverPage(c,'sluice',winding,false,false,'Wait here while your companion gets back to the wheel.','');
    return riverPage(c,'sluice',winding,false,false,'Wind the sluice wheel to pull the rope taut.',walk('wheel'));
  }
  function board(c) {
    const next=c.cedar?nextStop(c):'';
    const instruction=c.cedar
      ?next==='still'&&c.observed.length<3?'Compare the scent strips at Mara’s bench.':'Elise’s instructions are in your folio.'
      :'Tap each carving to take a rubbing.';
    return frontMatter('Old ferry landing','The old ferry board',`<div class="wa-board-task">${line(instruction)}<span class="wa-count-note">${c.inscriptions.length} of 3 rubbings recovered</span></div>`+rubbings(c),walk(next));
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
      return frontMatter('Mara’s workshop','The blending bench',line(guide)+fieldCollection(c,false),walk(nextStop(c,inspected)),'workshop-lock');
    }
    const nextReading=Object.keys(periods).find(p=>!c.observed.includes(p));
    const chosen=selected||nextReading||'dusk';
    const reading=c.observed.length<3, filling=c.blend.length<6, stopper=!filling&&!c.bottled;
    const airHand=stopper?mechanismHand(c,'air','bellows'):'free';
    const aired=airHand==='released';
    const glassware=onBench?local('Handle the glassware','glassware','','secondary'):'';
    const review=btn(reviewing?'Hide paper witnesses':'Review paper witnesses','review-witnesses',`aria-expanded="${reviewing}" aria-controls="wa-witness-reference"`);
    let title,task,actions;
    if(c.bottled){
      title='First Ferry is ready';
      task=line(c.complete?'First Ferry crossed the water.':'Carry the stoppered flacon to the fountain.');
      actions=walk(nextStop(c));
    } else if(reading){
      title='Paper witnesses';
      task=line(`Compare the scent strips. ${c.observed.length}/3 recorded.`)+witnessRail(c,chosen);
      actions=c.observed.includes(chosen)?local(`Read the ${periods[nextReading].toLowerCase()} strips`,'witness',nextReading,'primary'):
        action(`Record the ${periods[chosen].toLowerCase()} reading`,'observe','still',chosen);
    } else if(filling){
      title='Blend First Ferry';
      const bottles=ingredientIds.map(id=>`<button type="button" class="wa-sample" draggable="true" data-kind="action" data-type="dose" data-target="still" data-value="${id}" aria-label="Add one measure of ${ingredients[id].name}">${glass(id)}<span>${ingredients[id].name}</span>${stitching(id)}</button>`).join('');
      task=line('Add the longest-lasting scent first. Each stitch is one measure.')+`<div class="wa-bottles">${bottles}</div>`;
      actions=review+glassware;
    } else {
      title='Fit the glass stopper';
      let guide='Have a companion press the treadle and stay beside it. You fit the stopper.';
      if(aired)guide='The air is flowing. Fit the stopper now.';
      else if(solo())guide='Hang the workshop weight, then return to fit the stopper.';
      else if(airHand==='hold')guide='Stay at the treadle while your companion fits the stopper.';
      else if(airHand==='waiting')guide='Wait here for your companion to return to the treadle.';
      task=line(guide);
      actions=aired?action('Fit the stopper','stopper','still'):solo()||airHand==='hold'?walk('bellows'):'';
    }
    const measures=Array.from({length:6},(_,i)=>`<i style="--liquid:${colors[c.blend[i]]||'transparent'}"></i>`).join('');
    const flacon=c.bottled?plate('flask'):glass('blend',c.blend.length/6);
    const receiver=`<div class="wa-receiver" data-receiver="1">
      ${aired?`<button type="button" class="wa-receiver-flask" data-kind="action" data-type="stopper" data-target="still" aria-label="Stopper the illustrated flacon">${flacon}</button>`:flacon}
      <div><strong>First Ferry</strong><span class="wa-measures" aria-hidden="true">${measures}</span><small>${c.blend.length} of 6 measures</small></div>
    </div>`;
    const reference=!reading&&filling?`<section class="wa-workbench-reference" id="wa-witness-reference" aria-labelledby="wa-reference-title" ${reviewing?'':'hidden'}><h3 id="wa-reference-title">Paper witnesses</h3>${reviewing?witnessRail(c,chosen):''}</section>`:'';
    const stage=reading?'witnesses':filling?'blend':stopper?'stopper':'bottled';
    const body=`<div class="wa-workbench" data-workbench-stage="${stage}"><section class="wa-workbench-task"><h3 tabindex="-1">${title}</h3>${task}</section>${receiver}${reference}</div>`;
    return frontMatter('Mara’s workshop','The blending bench',body,actions,stage);
  }
  function content(c) {
    if(opened==='journal')return journal(c);
    if(opened==='perfumer')return perfumer(c);
    if(opened==='market')return market(c);
    if(opened==='garden')return garden(c);
    if(opened==='wheel')return wheel(c);
    if(opened==='bellows')return station(c);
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
    if(rendered?.site!==opened||!current?.matches('.wa-seal, .wa-workbench, .wa-homecoming, .wa-river-rig[data-river-state="open"]')){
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
    } else if(current.matches('.wa-river-rig[data-river-state="open"]')&&next.matches('.wa-river-rig[data-river-state="open"]')){
      current.querySelector('.wa-river-controls').replaceWith(next.querySelector('.wa-river-controls'));
    } else {
      copy.replaceChildren(template.content);
    }
  }
  function draw(force=false) {
    if(!opened||!state?.chapter) return;
    const c=state.chapter;
    const fp=JSON.stringify([opened,tab,selected,inspected,sealChoice,reviewing,showingOpenedChest,openingChest,c,solo(),mechanismHand(c,'wheel','wheel'),mechanismHand(c,'air','bellows')]);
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
    const messageSlot=page.stage==='seal'?copy.querySelector('.wa-seal-notes'):frame;
    if(note.parentElement!==messageSlot)messageSlot.append(note);
    if(actionsChanged){
      footer.innerHTML=page.buttons;
      footer.hidden=!page.buttons;
    }
    frame.classList.toggle('wa-seal-quest',page.stage==='seal');
    frame.classList.toggle('wa-river-quest',page.stage==='river');
    frame.classList.toggle('wa-specimen-quest',page.stage==='specimens');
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
    if(out?.ok===false) {
      const reason=type==='imprint'&&typeof out.reason==='string'
        ? out.reason.replace('Turn the seal drum and compare the carbon skeleton and oxygen marks.','Choose another stamp.') : out.reason;
      notify(reason,'error');
      return;
    }
    onEffect(({dose:'pour',engage:'grind',rubbing:'paper',observe:'paper',unlatch:'wood',collect:'glass',offer:'discovery',stopper:'glass',accept:'paper'})[type]||'glass');
    if(type==='observe' && opened==='still') {
      const next=Object.keys(periods).find(p=>p!==value && !state?.chapter?.observed.includes(p));
      if(next)selected=next;
    }
    if(type==='accept')notify('Field folio open.','announcement');
    else if(type==='imprint')notify('Correct stamp. Choose the packing action.','announcement');
    else if(type==='collect')notify('Sample added to the case.','announcement');
    draw();
  }
  function dispatch(e) {
    if(e.target.closest('.wa-exit')){close();return;}
    const b=e.target.closest('[data-kind]');
    if(!b)return;
    const {kind,value,type,target}=b.dataset;
    if(kind==='seal-choice'){
      sealChoice=value;
      notify(`${ingredients[value].molecule} selected.`,'announcement');
      draw();
      return;
    }
    if(kind==='action'){act(type,target,value).catch(()=>notify('The action did not reach the room. Try again.','error'));return;}
    if(kind==='close'){close();return;}
    if(kind==='track'){close();onTrack?.(value);return;}
    if(kind==='walk'){close();onWalk?.(value);return;}
    if(kind==='inspect-sample'){
      inspected=inspected===value?'':value;
      onEffect('paper');
      notify(opened==='perfumer'?specimenPrompt(state.chapter):'','announcement');
      draw();
      return;
    }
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
  frame.addEventListener('wa-river-lid-opened',()=>{
    if(opened!=='sluice'||!openingChest)return;
    openingChest=false;
    draw();
    notify('The seal is ready to inspect.','announcement');
  });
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
          showingOpenedChest=true;
          openingChest=!quietMotion.matches;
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
