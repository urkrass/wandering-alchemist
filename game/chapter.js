import './chapter.css';
import flaconArt from './art/quest/flask.svg?raw';
import {icon,plate,specimens,stitching,collection,mechanism,crossSection,rubbings,routeButton} from './quest-plates.js';
import {sites,nearestSite,objective,ingredients,ingredientIds,voices,gearActive} from '../shared/chapter.js';
import {baseChart,chartX,chartY} from './village-map.js';
import {chartWidth,chartHeight} from './art/chart-projection.js';
import {bindRiverMechanism,riverMechanism,updateRiverMechanism} from './river-mechanism.js';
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
const sealViewboxes={orange:'7 17 127 90',lavender:'2 31 166 70',vanilla:'43 1 129 115'};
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
  const insetX=45,insetY=85;
  return inkSvg(baseChart()+marks,`${insetX} ${insetY} ${chartWidth-2*insetX} ${chartHeight-2*insetY}`,label,'wa-map');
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
const frontMatter=(label,title,body,buttons='',stage='',instruction='')=>({label,title,body,buttons,stage,instruction});
const commandKey=({dataset:{kind,type,target,value}})=>kind?[kind,type,target,value].join('|'):'';
const say=(who,id)=>`<blockquote class="wa-speech"><b>${who}</b><span>“${voices[id]}”</span></blockquote>`;
const pin=str=>`<p class="wa-pencilled">${str}</p>`;
const line=str=>`<p class="wa-instruction">${str}</p>`;
const ticket=(text,kind='')=>`<div class="wa-ticket ${kind}">${icon(kind==='wa-success'?'check':'info')}<span>${text}</span></div>`;
export function createChapter({mount,send,voice=()=>{},onEffect=()=>{},onBench=null,onTrack=null,onWalk=null,onAlchemy=null,onGuide=()=>{},enable3d=true}) {
  const frame=document.createElement('section');
  frame.className='wa-chapter';
  frame.setAttribute('role','dialog');
  frame.setAttribute('aria-modal','true');
  frame.setAttribute('aria-labelledby','wa-page-title');
  frame.hidden=true;
  frame.innerHTML=`<button type="button" class="wa-exit game-button game-button--quiet" aria-label="Close folio">${icon('close')}</button>
    <div class="wa-inner"><div class="wa-leaf">
      <header class="wa-leaf-head"><div class="wa-location"></div><h2 id="wa-page-title" tabindex="-1"></h2></header>
      <div class="wa-copy"></div>
      <footer class="wa-page-actions" hidden>
        <div class="wa-action-guide"><p class="wa-action-hint" id="wa-action-hint"></p><p class="wa-message" role="status" hidden></p></div>
        <div class="wa-action-buttons" hidden></div>
      </footer>
    </div></div>`;
  mount.appendChild(frame);
  const location=frame.querySelector('.wa-location'), heading=frame.querySelector('h2');
  const copy=frame.querySelector('.wa-copy'), footer=frame.querySelector('.wa-page-actions'), note=frame.querySelector('.wa-message');
  const guide=footer.querySelector('.wa-action-guide'), instruction=footer.querySelector('.wa-action-hint');
  const buttonsSlot=footer.querySelector('.wa-action-buttons');
  const quietMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let state=null, opened='', tab='', memo='', selected='', restoreFocus=null, activeDrop='', sealChoice='', rejectedSeal='';
  let recordedNow=0, rendered=null, inspected='', reviewing=false, viewVersion=0;
  let showingOpenedChest=false, openingChest=false, pendingView=null;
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
  function syncFooter(){
    const visibleNote=!note.hidden&&note.dataset.kind!=='announcement';
    instruction.hidden=!instruction.textContent||visibleNote;
    guide.hidden=instruction.hidden&&note.hidden;
    footer.hidden=(instruction.hidden&&!visibleNote)&&buttonsSlot.hidden;
  }
  const notify=(message='',kind='info')=>{
    const words=typeof message==='string'?message:'';
    note.dataset.kind=kind;note.textContent=words;note.hidden=!words;
    syncFooter();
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
    viewVersion++; opened=id; tab=''; selected=''; inspected=''; sealChoice=''; rejectedSeal=''; reviewing=false; memo=''; notify('');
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
  function fieldCollection(c) {
    const journalPage=opened==='journal';
    const body=collection(c,inspected,{summary:!journalPage});
    if(!inspected)return body;
    const s=specimens[inspected], collected=c.items.includes(inspected);
    if(journalPage&&collected)return body+entry(inspected);
    return body+`<div class="wa-field-note"><h4>${s.who}</h4><p>${collected?ingredients[inspected].description:s.hint}</p></div>`;
  }
  function specimenGoal(c) {
    const stops=questStops(c,state?.playerId,party(),serverNow());
    return stops.find(stop=>stop.key===inspected)||stops[0];
  }
  function specimenPrompt(c,goal=specimenGoal(c)) {
    if(inspected){
      const compound=ingredients[inspected];
      if(c.items.includes(inspected))return `${compound.molecule} · ${compound.formula}`;
      if(!c.started&&inspected==='vanilla')return 'Wind the sluice wheel.';
      if(inspected!=='vanilla'&&!c.seals.includes(inspected))return specimenClues[inspected];
    }
    return c.started&&goal?`${goal.task}.`:'Gather three scents to remake First Ferry.';
  }
  function perfumer(c) {
    const label='Mara’s perfumery',title='The last perfumer',leave=local('Return to the village','close');
    if(c.bottled||c.complete)return frontMatter(label,title,finalBottle(c.complete?'The first ferry':'First Ferry', '', c.complete),c.complete?leave:walk('fountain'),'fountain',c.complete?'First Ferry has crossed the water.':'Bring the finished perfume to the fountain.');
    const total=ingredientIds.length, collected=c.items.length;
    const goal=specimenGoal(c);
    const count=`<span class="wa-specimen-count" role="img" aria-label="${collected} of ${total} specimens collected">${collected} of ${total} scents collected</span>`;
    const body=`<section class="wa-specimen-stage" aria-label="Elise’s specimens">
      ${collection(c,inspected,{summary:false,lead:goal?.key})}<div class="wa-specimen-status">${count}</div>
    </section>`;
    const buttons=c.started?(walk(goal?.id)||leave):action('Start collecting scents','accept','perfumer');
    return frontMatter(label,title,body,buttons,'specimens',specimenPrompt(c,goal));
  }
  function journal(c) {
    const pages=[['map','Village plan'],['samples','Samples ('+c.items.length+')'],['leaves','Witnesses']];
    const controls=pages.map(([id,label])=>btn(label,'tab',`data-value="${id}" aria-pressed="${(tab||'map')===id}"`)).join('');
    let content,buttons='';
    if(tab==='samples') {
      content=fieldCollection(c);
      if(!inspected)content+=pin('Choose a specimen to read its field notes.');
      else if(c.started&&!c.items.includes(inspected))buttons=walk(nextStop(c,inspected));
    } else if(tab==='leaves'){
      if(c.cedar)content=say('Elise','elise_cedar');
      else {
        const site=c.started?'cedar':'perfumer';
        const hint=c.started?'Rub the carvings on the old ferry board.':'Talk to Mara to begin.';
        content=`<div class="wa-map-opening">${villageDetail([site])}${line(hint)}</div>`;
        buttons=walk(site);
      }
      if(c.observed.length) content+=c.observed.map(p=>`<h4 class="wa-period-title">${{fresh:'Early morning',noon:'Noon',dusk:'Dusk'}[p]}</h4>${strips(p)}`).join('');
    } else {
      const next=questStops(c,state?.playerId,party(),serverNow())[0];
      const district={wheel:'sluice',still:'perfumer',bellows:'perfumer'};
      const focus=c.started&&c.items.length<3
        ?ingredientIds.filter(id=>!c.items.includes(id)).map(id=>specimens[id].site)
        :[district[next?.id]||next?.id||'fountain'];
      content=`<div class="wa-map-opening">${villageDetail(focus)}<div><h3>The village route</h3>${line(next?.task||objective(c))}</div></div>`;
      if(next&&(!next.wait||near()?.id!==next.id))buttons=walk(next.id);
    }
    if(onAlchemy)buttons=btn('Alchemical journal','alchemy','id="alchemy-btn" aria-keyshortcuts="C"')+buttons;
    return frontMatter('Elise’s notes','The field folio','<nav class="wa-chapter-tabs" aria-label="Folio pages">'+controls+'</nav>'+content,buttons,tab||'map');
  }
  function seal(c,id,target,label,title,packLabel) {
    const matched=c.seals.includes(id), collected=c.items.includes(id);
    const stage=collected?'collected':matched?'matched':'matching';
    const plates={orange:['lavender','vanilla','orange'],lavender:['vanilla','orange','lavender'],vanilla:['orange','vanilla','lavender']}[id];
    const chosen=matched||collected?id:sealChoice, candidate=ingredients[chosen];
    const candidateValue=candidate?.molecule.toLowerCase();
    const rejected=candidateValue===rejectedSeal;
    const clue={orange:'A ring, two C=C bonds and no oxygen.',lavender:'An open chain with an OH and a short branch on the same carbon.',vanilla:'A ring bearing CHO, OH and OCH₃.'}[id];
    const exposed={orange:'Rind oil left a print. Pick its plate.',lavender:'The flower left a print. Pick its plate.',vanilla:'Pick the plate that matches the parcel’s print.'}[id];
    const status=collected?`${ingredients[id].name} is in the shared case.`
      :matched?'Wax impression matched. Pack the sample.'
      :rejected?'Choose a different plate.'
      :candidate?'Press the wax to test this plate.':exposed;
    const controls=`<div class="wa-seal-tray" role="group" aria-label="Engraved stamp plates">${plates.map(plateId=>{
      const name=ingredients[plateId].molecule;
      const missed=name.toLowerCase()===rejectedSeal;
      return `<button class="wa-seal-choice" type="button" data-kind="seal-choice" data-value="${plateId}" aria-pressed="${plateId===chosen}" aria-label="Select ${name} stamp"${missed?' data-rejected aria-description="Does not match the impression"':''}>
        <span class="wa-seal-engraving" aria-hidden="true">${inkSvg(etch(moleculePaths[plateId]),sealViewboxes[plateId],name,'wa-choice-molecule')}</span>
        <span>${name}</span>
        ${missed?'<span class="wa-stamp-rejection" aria-hidden="true">×</span>':''}
      </button>`;
    }).join('')}</div>`;
    const rack=stage==='matching'?controls:`<div class="wa-stamp-receipt">${plate(id)}<strong>${specimens[id].title}</strong>${stitching(id)}</div>`;
    const stamp=candidate?moleculeDrawing(chosen,sealViewboxes[chosen]):`<span class="wa-stamp-await">${icon('paper')}<span>No plate selected</span></span>`;
    const body=`<section class="wa-seal" data-seal-state="${stage}" aria-labelledby="wa-seal-title">
      <h3 id="wa-seal-title" tabindex="-1">${stage==='matching'?'Match the structures':stage==='matched'?'Seal matched':'Sample collected'}</h3>
      <div class="wa-comparator">
        <figure class="wa-rubbing-print">
          <figcaption>Paper impression${stitching(id)}</figcaption>
          ${moleculeDrawing(id,sealViewboxes[id],clue)}
        </figure>
        <figure class="wa-die">
          <figcaption><strong>${candidate?.molecule||'Wax press'}</strong>${candidate?`<span>${candidate.formula}</span>`:''}</figcaption>
          <div class="wa-stamp-face${matched||collected?' wa-stamp-matched':candidate?'':' is-empty'}">${stamp}</div>
        </figure>
        <p class="wa-seal-clue">${clue}</p>
        <div class="wa-stamp-rack">${rack}</div>
      </div>
    </section>`;
    const buttons=collected?(walk(nextStop(c))||local('Return to the village','close','','primary')):
      matched?action(packLabel,'collect',target,id):
      candidateValue&&!rejected?action('Press the wax seal','imprint',target,candidateValue):
        btn('Press the wax seal','action','disabled','craft');
    return frontMatter(label,title,body,buttons,'seal',status);
  }
  function market(c){
    if(tab==='rind'||c.seals.includes('orange')||c.items.includes('orange'))return seal(c,'orange','market','Market square','The orange barrow','Fold the peel into the case');
    const instruction={flesh:'Juice wets the paper. Try another layer.',pith:'The white pith leaves no oil spot. Try another layer.'}[tab]||'Press a layer to test for oil.';
    const body=`<div class="wa-fruit-task"><div class="wa-fruit-stage">
      ${crossSection(tab)}
      <p class="wa-fruit-cue wa-instruction">${instruction}</p>
    </div></div>`;
    return frontMatter('Market square','The orange barrow',body,'','fruit');
  }
  function garden(c){
    if(tab==='rub'||c.seals.includes('lavender')||c.items.includes('lavender'))return seal(c,'lavender','garden','Kitchen garden','The lavender terrace','Wrap the flowering sprig');
    const art=`<div class="wa-lavender-stage"><button type="button" class="wa-rub-flower" aria-label="Rub the illustrated lavender sprig" data-kind="tab" data-value="rub">${plate('lavender')}<span class="wa-lavender-mark" aria-hidden="true"></span></button></div>`;
    return frontMatter('Kitchen garden','The lavender terrace',art,local('Rub the marked flower head','tab','rub','primary'),'flower','Elise tied a violet thread around this sprig.');
  }
  function riverPage(c,site,{winding=false,lidOpen=false,actionable=false,title,hint,instruction,actions}){
    const now=serverNow();
    const holdUntil=gearActive(c,'wheel',now)?Date.now()+c.wheel.until-now:0;
    const opening=site==='sluice'&&openingChest;
    const task=`<div class="wa-river-stops"><h3>${title}</h3>${hint?`<p>${hint}</p>`:''}</div>`;
    const body=riverMechanism({site,winding,opened:lidOpen,opening,actionable,holdUntil,task});
    return frontMatter('River landing',site==='wheel'?'The sluice wheel':'The flood chest',body,actions,'river',instruction);
  }
  function wheel(c){
    if(c.tide==='open')return riverPage(c,'wheel',{
      lidOpen:true,title:'The chest is open',hint:'The rope has done its work.',
      instruction:c.items.includes('vanilla')?'The vanilla is packed.':'The vanilla parcel is inside.',
      actions:walk(nextStop(c,'vanilla'))||local('Return to the village','close','','primary')
    });
    const winding=gearActive(c,'wheel',serverNow());
    if(!winding)return riverPage(c,'wheel',{
      actionable:true,title:'Wind the wheel',hint:'Drag the wooden handle around the hub.',
      instruction:solo()?'The catch will hold the rope while you reach the chest.':'One player winds the wheel and stays here. The other lifts the latch.',
      actions:action('Wind the wheel','engage','wheel')
    });
    if(!c.wheel.wedged&&c.wheel.id===state?.playerId)return riverPage(c,'wheel',{
      winding,actionable:true,title:'Stay at the wheel',hint:'Your companion can lift the chest latch.',
      instruction:'Hold your place while your companion acts.',
      actions:btn('Renew the hold','action','data-type="engage" data-target="wheel"','secondary')
    });
    return riverPage(c,'wheel',{
      winding,title:'Go to the flood chest',hint:c.wheel.wedged?'The catch is holding the rope.':'Your companion wound the wheel.',
      instruction:c.wheel.wedged?'Lift the latch before the timer runs out.':'Lift the latch while your companion stays at the wheel.',
      actions:walk('sluice')
    });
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
    let title,guide,main;
    if(c.bottled){
      title='The flacon is sealed';
      guide=c.complete?'First Ferry has crossed the water.':'Carry First Ferry to the fountain.';
      main=c.complete?local('Return to the village','close','','primary'):walk('fountain');
    }else if(blocked){
      title='The flacon needs six measures';
      guide=c.cedar?'Finish the blend before pressing the treadle.':'Follow the village route to prepare the blend.';
      main=walk(nextStop(c));
    }else if(!active){
      title='Send air to the flacon';
      guide=solo()?'Press the treadle. Its weight will hold it down while you return to the bench.':'Press the treadle and stay here while your partner fits the stopper.';
      main=action('Press the treadle','engage','bellows');
    }else if(carrying||!holding){
      title='Air is flowing';
      guide=carrying?'The weight is holding. Return to the bench and fit the stopper.':'Your partner is holding the treadle. Return to the bench and fit the stopper.';
      main=onWalk?local('Walk back to the blending bench','walk','still'):walk('still');
    }else{
      title='Keep the air flowing';
      guide='Stay beside the treadle while your partner fits the stopper. Press again to renew the airflow.';
      main=action('Press the treadle','engage','bellows');
    }
    return frontMatter(label,name,`<section class="wa-air-task"><h3>${title}</h3>${picture}</section>`,main,'treadle',guide);
  }
  function chest(c) {
    const isOpen=c.tide==='open';
    if(isOpen&&(!showingOpenedChest||tab==='parcel'))return seal(c,'vanilla','sluice','River landing','The flood chest','Pack the sealed jar');
    const winding=gearActive(c,'wheel',serverNow());
    if(isOpen){
      return riverPage(c,'sluice',{
        lidOpen:true,title:openingChest?'Lifting the lid…':'The chest is open',
        hint:openingChest?'':'The vanilla parcel is inside.',
        instruction:openingChest?'The latch has released.':'Compare the parcel’s impression with the engraved stamps.',
        actions:btn('Inspect the seal','tab',`data-value="parcel" data-river-inspect ${openingChest?'disabled':''}`,'primary')
      });
    }
    const hand=mechanismHand(c,'wheel','wheel');
    if(hand==='released')return riverPage(c,'sluice',{
      winding,actionable:true,title:'Lift the latch',hint:'Drag the brass latch upward.',
      instruction:'The rope is taut. The latch can now open.',
      actions:action('Lift the chest latch','unlatch','sluice')
    });
    if(hand==='waiting')return riverPage(c,'sluice',{
      title:'Wait by the chest',hint:'Your companion stepped away from the wheel.',
      instruction:'The latch will be ready when they return.',actions:''
    });
    return riverPage(c,'sluice',{
      title:hand==='hold'?'Return to the wheel':c.wheel?'The rope went slack':'The latch is locked',
      hint:hand==='hold'?'You were holding the rope.':'The rope must be taut to lift the latch.',
      instruction:hand==='hold'?'Stay at the wheel while your companion lifts the latch.':'Wind the wheel at the other end of the landing.',
      actions:walk('wheel')
    });
  }
  function board(c) {
    const carving=['rain','paper','spark'].find(mark=>!c.inscriptions.includes(mark));
    const instruction=c.cedar?'Elise’s clues are revealed.':'Rub the three carvings to reveal Elise’s clues.';
    const progress=`<div class="wa-rubbing-progress"><span role="img" aria-label="${c.inscriptions.length} of 3 carvings revealed">${c.inscriptions.length} of 3 carvings revealed</span></div>`;
    const body=`<section class="wa-rubbing-stage" aria-label="Ferry board carvings">${rubbings(c,carving)}${progress}</section>`;
    const commands=carving?action('Take a rubbing','rubbing','cedar',carving):walk(nextStop(c))||local('Return to the village','close','','primary');
    return frontMatter('Old ferry landing','The old ferry board',body,commands,'board',instruction);
  }
  function finalBottle(caption,formula='',completed=false,canOpen=false){
    return `<div class="wa-homecoming" data-fountain-state="${completed?'complete':'ready'}">
      <div class="wa-homecoming-art">
        <div class="wa-homecoming-flacon" role="img" aria-label="First Ferry perfume flacon">${flaconArt}</div>
        ${canOpen?'<button type="button" class="wa-flacon-hit" data-kind="action" data-type="offer" data-target="fountain" aria-label="Open the illustrated flacon"></button>':''}
        <span class="wa-homecoming-seal">${icon('check')}</span>
      </div>
      <div class="wa-homecoming-caption"><h3>${caption}</h3>${formula}</div>
    </div>`;
  }
  function fountain(c) {
    const formula=[...new Set(c.blend)].map(id=>{
      const count=c.blend.filter(sample=>sample===id).length;
      return `<li><span class="wa-formula-marker" style="--thread:${colors[id]}"></span><span>${specimens[id].title}</span><b>${count} ${count===1?'measure':'measures'}</b></li>`;
    }).join('');
    const body=finalBottle(c.complete?'The first ferry':'First Ferry',`<ul aria-label="Blend recipe">${formula}</ul>`,c.complete,!c.complete);
    const commands=c.complete?local('Return to the village','close','','primary'):action('Unstopper First Ferry','offer','fountain');
    const instruction=c.complete?'First Ferry has crossed the water.':'Open the flacon to send First Ferry across.';
    return frontMatter('Village square','At the fountain',body,commands,'fountain',instruction);
  }
  const periods={fresh:'Morning',noon:'Noon',dusk:'Dusk'};
  const witnessNotes={fresh:'All three strips start strong.',noon:'Orange has nearly faded. Lavender and vanilla remain.',dusk:'Vanilla lasts longest. Lavender is faint and orange is gone.'};
  function witnessRail(c,chosen){
    const controls=Object.entries(periods).map(([id,label])=>{
      const current=id===chosen,recorded=c.observed.includes(id);
      return '<button type="button" class="wa-time game-button game-button--'+(current?'secondary is-selected':'quiet')+'" data-kind="witness" data-value="'+id+'" aria-pressed="'+current+'"><i class="wa-sun-'+id+'" aria-hidden="true"></i><span>'+label+'</span>'+(recorded?'<small aria-label="Recorded">✓</small>':'')+'</button>';
    }).join('');
    return '<div class="wa-times" role="group" aria-label="Time of day">'+controls+'</div>'+strips(chosen);
  }
  function bench(c) {
    if(c.items.length<3||!c.cedar){
      const guide=c.items.length<3?'Collect the three scent samples before blending.':'Read Elise’s three carvings at the ferry board before blending.';
      return frontMatter('Mara’s workshop','The blending bench',fieldCollection(c),walk(nextStop(c,inspected)),'workshop-lock',guide);
    }
    const nextReading=Object.keys(periods).find(id=>!c.observed.includes(id));
    const chosen=selected||nextReading||'dusk',n=c.blend.length;
    const stage=c.bottled?'bottled':nextReading?'witnesses':n<6?'blend':'stopper';
    const airHand=stage==='stopper'?mechanismHand(c,'air','bellows'):'free';
    const aired=airHand==='released';
    let title,task,actions,guide;
    if(stage==='witnesses'){
      title='Paper witnesses';
      task='<div class="wa-lab-lead">Compare the '+periods[chosen].toLowerCase()+' strips</div>'+
        witnessRail(c,chosen)+'<p class="wa-reading-note">'+witnessNotes[chosen]+'</p>';
      guide=c.observed.length+' of 3 readings recorded. '+(c.observed.includes(chosen)?'This reading is already in your folio.':'Record this reading to continue.');
      actions=c.observed.includes(chosen)?local('Read the '+periods[nextReading].toLowerCase()+' strips','witness',nextReading,'primary'):
        action('Record the '+periods[chosen].toLowerCase()+' reading','observe','still',chosen);
    }else if(stage==='blend'){
      title='Blend First Ferry';
      const bottles=ingredientIds.map(id=>{
        return '<button type="button" class="wa-sample" draggable="true" data-kind="action" data-type="dose" data-target="still" data-value="'+id+'" aria-label="Add one measure of '+ingredients[id].name+'">'+glass(id)+'<span>'+ingredients[id].name+'</span>'+stitching(id)+'<small class="wa-pour-label">Pour</small></button>';
      }).join('');
      task='<div class="wa-lab-lead">Pour one measure</div><div class="wa-bottles">'+bottles+'</div>';
      guide=n?ingredients[c.blend[n-1]].name+' added. Pour once per stitch, from the longest-lasting scent to the quickest to fade.':'Start with the scent that stayed strongest at dusk. Tap its bottle to pour.';
      actions=btn(reviewing?'Hide paper witnesses':'Review paper witnesses','review-witnesses','aria-expanded="'+reviewing+'" aria-controls="wa-witness-reference"')+
        (onBench?local('Handle the glassware','glassware','','secondary'):'');
    }else if(stage==='stopper'){
      title='Fit the glass stopper';
      const lead=aired?'Seal the full flacon':solo()?'Press the air treadle':airHand==='hold'?'Stay at the air treadle':'Your partner operates the treadle';
      task='<div class="wa-lab-lead">'+lead+'</div>';
      if(aired)guide='Air is flowing. Fit the stopper before the treadle releases.';
      else if(solo())guide='All six measures are in. Press the treadle, then return to this flacon.';
      else if(airHand==='hold')guide='Your partner can fit the stopper while you stay beside the treadle.';
      else guide='Stay at the bench. The stopper becomes available when your partner presses the treadle beside you.';
      actions=aired?action('Fit the stopper','stopper','still'):solo()||airHand==='hold'?walk('bellows'):'';
    }else{
      title='First Ferry is ready';
      task='<div class="wa-lab-lead">'+(c.complete?'The ferry has crossed':'The flacon is sealed')+'</div>';
      guide=c.complete?'The finished perfume is in your folio.':'Take First Ferry to the fountain for the crossing.';
      actions=c.complete?local('Return to the village','close','','primary'):walk('fountain');
    }
    const measures=Array.from({length:6},(_,i)=>'<i style="--liquid:'+(colors[c.blend[i]]||'transparent')+'"></i>').join('');
    const flacon=c.bottled?plate('flask'):glass('blend',n/6);
    const vessel=aired?'<button type="button" class="wa-receiver-flask" data-kind="action" data-type="stopper" data-target="still" aria-label="Stopper the illustrated flacon">'+flacon+'</button>':flacon;
    const reference=stage==='blend'?'<aside class="wa-workbench-reference" id="wa-witness-reference" aria-label="Recorded paper witnesses" '+(reviewing?'':'hidden')+'><strong>At dusk</strong><span>Vanilla · clear</span><span>Lavender · trace</span><span>Orange · gone</span></aside>':'';
    const receiver='<div class="wa-receiver" data-receiver="1" '+(stage==='witnesses'?'hidden':'')+'><div class="wa-vessel-art" '+(stage==='blend'&&reviewing?'hidden':'')+'>'+vessel+'</div>'+reference+'<div class="wa-fill-label"><strong>First Ferry</strong><span class="wa-measures" aria-hidden="true">'+measures+'</span><small>'+n+' of 6 measures</small></div></div>';
    const body='<div class="wa-workbench" data-workbench-stage="'+stage+'"><section class="wa-workbench-task"><h3 tabindex="-1">'+title+'</h3>'+task+'</section>'+receiver+'</div>';
    return frontMatter('Mara’s workshop','The blending bench',body,actions,stage,guide);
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
    return fountain(c);
  }
  function drawBody(body) {
    const current=copy.firstElementChild;
    if(rendered?.site!==opened||!current?.matches('.wa-seal, .wa-workbench, .wa-homecoming, .wa-river-rig')){
      copy.innerHTML=body;
      return;
    }
    const template=document.createElement('template');
    template.innerHTML=body;
    const next=template.content.firstElementChild;
    if(current.matches('.wa-seal')&&next.matches('.wa-seal')){
      current.dataset.sealState=next.dataset.sealState;
      current.querySelector('#wa-seal-title').textContent=next.querySelector('#wa-seal-title').textContent;
      for(const selector of ['.wa-die','.wa-stamp-rack']){
        const previous=current.querySelector(selector), replacement=next.querySelector(selector);
        if(!previous.isEqualNode(replacement))previous.replaceWith(replacement);
      }
    } else if(current.matches('.wa-workbench')&&next.matches('.wa-workbench')){
      current.dataset.workbenchStage=next.dataset.workbenchStage;
      const task=current.querySelector('.wa-workbench-task'), nextTask=next.querySelector('.wa-workbench-task');
      if(!task.isEqualNode(nextTask))task.replaceWith(nextTask);
      const receiver=current.querySelector('.wa-receiver'), nextReceiver=next.querySelector('.wa-receiver');
      receiver.hidden=nextReceiver.hidden;
      if(!receiver.isEqualNode(nextReceiver))receiver.replaceChildren(...nextReceiver.childNodes);
    } else if(current.matches('.wa-homecoming')&&next.matches('.wa-homecoming')){
      current.dataset.fountainState=next.dataset.fountainState;
      if(!next.querySelector('.wa-flacon-hit'))current.querySelector('.wa-flacon-hit')?.remove();
      current.lastElementChild.replaceWith(next.lastElementChild);
    } else if(current.matches('.wa-river-rig')&&next.matches('.wa-river-rig')){
      updateRiverMechanism(current,next);
    } else {
      copy.replaceChildren(template.content);
    }
  }
  function draw(force=false) {
    if(!opened||!state?.chapter) return;
    const c=state.chapter;
    const fp=JSON.stringify([opened,tab,selected,inspected,sealChoice,rejectedSeal,reviewing,showingOpenedChest,openingChest,c,solo(),mechanismHand(c,'wheel','wheel'),mechanismHand(c,'air','bellows')]);
    if(!force && fp===memo) return;
    memo=fp;
    const page=content(c);
    const active=document.activeElement;
    const bodyChanged=rendered?.body!==page.body, actionsChanged=rendered?.buttons!==page.buttons;
    const stageChanged=rendered?.site!==opened||rendered?.stage!==page.stage;
    const hadFocus=copy.contains(active)||footer.contains(active);
    const control=hadFocus&&active.matches('button')?commandKey(active):'';
    const startingSeal=stageChanged&&page.stage==='seal';
    if(rendered?.label!==page.label)location.textContent=page.label;
    if(rendered?.title!==page.title)heading.textContent=page.title;
    if(bodyChanged)drawBody(page.body);
    if(instruction.textContent!==page.instruction){
      if(note.dataset.kind==='error')notify('');
      instruction.textContent=page.instruction;
      if(page.instruction)frame.setAttribute('aria-describedby',instruction.id);
      else frame.removeAttribute('aria-describedby');
    }
    if(actionsChanged){
      buttonsSlot.innerHTML=page.buttons;
      buttonsSlot.hidden=!page.buttons;
    }
    syncFooter();
    frame.classList.toggle('wa-seal-quest',page.stage==='seal');
    frame.classList.toggle('wa-river-quest',page.stage==='river');
    frame.classList.toggle('wa-specimen-quest',page.stage==='specimens');
    if(stageChanged)copy.scrollTop=0;
    if(hadFocus&&!active.isConnected){
      const buttons=[...copy.querySelectorAll('button:not(:disabled)'),...footer.querySelectorAll('button:not(:disabled)')]
        .filter(button=>button.getClientRects().length);
      const failedStamp=active.dataset.type==='imprint'&&active.dataset.value===rejectedSeal;
      const next=(startingSeal&&copy.querySelector('#wa-seal-title'))
        ||(control&&buttons.find(button=>commandKey(button)===control))
        ||(failedStamp&&buttons.find(button=>button.matches('.wa-seal-choice:not([data-rejected])')))
        ||buttons.find(button=>button.matches('.wa-action:is(.game-button--primary,.game-button--craft)'))
        ||(stageChanged&&copy.querySelector('h3[tabindex="-1"]'))||buttons[0]||heading;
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
    if(pendingView===origin)return;
    pendingView=origin;
    const waiting=setTimeout(()=>{
      if(viewVersion===origin)notify('Waiting for the room…');
    },350);
    let out;
    try{
      out=await send({type,target,...(value?{value}:{})});
    }catch{
      out={ok:false,reason:'The room did not receive the action. Try again.'};
    }finally{
      clearTimeout(waiting);
      if(pendingView===origin)pendingView=null;
    }
    if(viewVersion!==origin)return;
    if(out?.ok===false) {
      if(type==='imprint'&&typeof out.reason==='string'&&out.reason.startsWith('The impression misses the cut lines.')){
        rejectedSeal=value;
        draw();
      }
      const reason=type==='imprint'&&typeof out.reason==='string'
        ? out.reason.replace('Turn the seal drum and compare the carbon skeleton and oxygen marks.','Choose another stamp.') : out.reason;
      const missed=type==='dose'&&target==='still'&&reason?.includes('blotter');
      notify(missed?'The blotter caught that drop. Compare the dusk readings for order and count the stitches for each scent.':reason,'error');
      return;
    }
    notify('');
    onEffect(({dose:'pour',engage:'grind',rubbing:'paper',observe:'paper',unlatch:'wood',collect:'glass',offer:'discovery',stopper:'glass',accept:'paper'})[type]||'glass');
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
    if(kind==='action'){act(type,target,value);return;}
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
    if(kind==='alchemy'){onAlchemy?.();return;}
    if(kind==='glassware'){onBench?.();return;}
    if(kind==='witness') {selected=value;onEffect('paper');}
    if(kind==='review-witnesses') {reviewing=!reviewing;onEffect('paper');}
    if(kind==='tab'){tab=value;onEffect('paper');}
    const outcome=kind==='tab'?{flesh:'Juice from the flesh wets the paper.',pith:'The white pith leaves no oil spot.',rind:'Rind oil marks the wrap. Compare the two molecular structures.',rub:'The rubbed flower releases its scent. Compare the two molecular structures.'}[value]:'';
    notify(outcome,'announcement');draw();
  }
  frame.addEventListener('click',dispatch);
  frame.addEventListener('keydown',event=>{
    if(event.key!=='Tab')return;
    const enabled=[...frame.querySelectorAll('button:not(:disabled),a[href]')].filter(element=>element.tabIndex>=0&&element.getClientRects().length);
    const first=enabled[0],last=enabled.at(-1);
    if(event.shiftKey&&event.target===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&event.target===last){event.preventDefault();first.focus();}
  });
  const landing=bindRiverMechanism(frame,{enable3d});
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
        if(opened==='still'&&!prev.observed.includes(selected)&&s.chapter.observed.includes(selected))selected='';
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
    get hasLiveScene(){return landing.active;},
    dispose(){close();landing.dispose();frame.remove();}
  };
}
