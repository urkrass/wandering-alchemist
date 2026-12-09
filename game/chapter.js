import './chapter.css';
import {sites,nearestSite,objective,ingredients,ingredientIds,voices,gearActive} from '../shared/chapter.js';

const siteById = Object.fromEntries(sites.map(s=>[s.id,s]));
const ink='#41392b';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(label,kind,args='')=>`<button type="button" class="wa-action" data-kind="${kind}" ${args}>${label}</button>`;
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
function orangePrint() {
  let flecks='';
  for(let i=0;i<55;i++){ const a=i*2.4,r=41*Math.sqrt(i/55), x=70+r*Math.cos(a),y=63+r*Math.sin(a); flecks+=`<path d="M${x.toFixed(1)} ${y.toFixed(1)}l1.8 .9" />`;}
  return inkSvg(`<path fill="#cf8550" d="M74 21C36 10 15 36 23 72s59 54 88 15S112 21 74 21Z"/>${etch('<path d="M74 21C36 10 15 36 23 72s59 54 88 15S112 21 74 21Z M70 24q3-12 12-16 M68 21q-23 2-32-13 24-4 32 13Z"/>'+flecks)}<path fill="#e8ad69" stroke="currentColor" d="M106 41q50 3 72 57-56 17-72-57Z"/>${etch('<path d="M109 44q14 62 66 52 M145 69l-27-15 M145 69l-21 1 M145 69l-11 15 M145 69l9 23 M145 69l16 15"/>')}`,'0 0 195 125','Engraving of a whole orange beside a cut wedge','wa-natural');
}
function herbPrint() {
  let flower='';
  for(let i=0;i<7;i++) {
    const x=55+i*9,y=32+Math.abs(i-3)*7;
    flower+=`<path d="M79 112Q${72+i*4} 65 ${x} ${y}" fill="none" stroke="#535f48"/>`;
    for(let j=0;j<7;j++) {
      const xx=x+(80-x)*j*.023,yy=y+j*2.7;
      flower+=`<ellipse cx="${xx+(j%2===0?-2:2)}" cy="${yy}" rx="2.9" ry="4.6" transform="rotate(${j%2===0?-32:32} ${xx} ${yy})" fill="${j%3===0?'#715779':'#948299'}" stroke="#4d4447" stroke-width=".55"/>`;
    }
  }
  return inkSvg(`${flower}${etch('<path d="M79 100q-20-2-32-18 19 6 32 18 M78 91q8-12 31-17-16 14-31 17"/>')}<path d="M71 93q8 5 15 0M71 96q9 6 16-1" fill="none" stroke="#79647c" stroke-width="2"/>`,'26 20 107 99','Engraved lavender sprig with a double thread','wa-natural');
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
  return `<article class="wa-specimen">${moleculeDrawing(id)}<div><small>${m.formula}</small><h4>${m.molecule}</h4><p>${m.description}</p><em>${m.stitch}.</em></div></article>`;
}
function strips(period) {
  const samples={fresh:[5,5,5],noon:[1,4,5],dusk:[0,1,4]};
  const readings=samples[period];
  return `<div class="wa-strip-rail" aria-label="Recorded scent strength">${ingredientIds.map((id,i)=>`<div><span>${ingredients[id].name}</span><i style="--ink:${colors[id]};--extent:${readings[i]*17}%"></i><b>${['gone','trace','faint','light','clear','strong'][readings[i]]}</b></div>`).join('')}</div>`;
}
function frontMatter(label,title,body,buttons='',illustration='') {
  return `<div class="wa-leaf"><div class="wa-signature">${label}</div><h2 tabindex="-1">${title}</h2>${illustration}<div class="wa-copy">${body}</div><div class="wa-page-actions">${buttons}</div></div>`;
}
const say=(who,id)=>`<p class="wa-speech"><b>${who}</b> “${voices[id]}”</p>`;
const pin=(str)=>`<p class="wa-pencilled">${str}</p>`;
export function createChapter({mount,send,voice=()=>{},onEffect=()=>{},onBench=null}) {
  const frame=document.createElement('section');
  frame.className='wa-chapter';
  frame.setAttribute('aria-label','Perfumer’s field folio');
  frame.hidden=true;
  frame.innerHTML='<button type="button" class="wa-exit" aria-label="Close folio">×</button><div class="wa-inner"></div><div class="wa-message" role="status"></div>';
  mount.appendChild(frame);
  const inner=frame.querySelector('.wa-inner'), note=frame.querySelector('.wa-message');
  let state=null, opened='', tab='', memo='', feedback='', selected='', restoreFocus=null, activeDrop='', sealTurn=0;
  let recordedNow=0, lastContent='';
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
    opened=id; tab=''; selected=''; sealTurn=0; memo=''; notify(''); frame.hidden=false;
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
  function journal(c) {
    let content='',controls='';
    if(tab==='samples'){
      content=c.items.length?c.items.map(entry).join(''):'<p>The sample case is empty. Find Mara under the perfumery awning.</p>';
    } else if(tab==='leaves'){
      content=c.cedar?say('Elise','elise_cedar'):pin('Find the ferry board beneath the cedar, north of the river landing.');
      if(c.observed.length) content+=c.observed.map(p=>`<h4>${{fresh:'Early morning',noon:'Noon',dusk:'Dusk'}[p]}</h4>${strips(p)}`).join('');
    } else {
      content=`<p>${objective(c)}</p>${sketchMap()}`;
      if(c.started) content+='<p>Elise stitched the quantities in coloured thread. The outer peel at the market, the lavender in the garden and a sealed parcel by the water each carry part of the formula.</p>';
      if(c.complete) content+=say('Mara','mara_end');
    }
    controls=local('Village plan','tab','map')+local('Sample case · '+c.items.length,'tab','samples')+local('Paper witnesses','tab','leaves');
    return frontMatter('Carnet de terrain','The field folio',content,controls);
  }
  function seal(c,id,target) {
    if(c.seals?.includes(id)) return '<p class="wa-pencilled">The wax has taken the maker’s mark. The wrap can go into the field case.</p>';
    const sequence={orange:['lavender','vanilla','orange'],lavender:['vanilla','orange','lavender'],vanilla:['orange','vanilla','lavender']}[id];
    const plate=sequence[(sealTurn%3+3)%3];
    const details={
      orange:'A six-carbon ring bears two crooked branches. There are two double bonds and no oxygen letters.',
      lavender:'An open chain has two double bonds. The OH and a short branch meet at the same carbon.',
      vanilla:'A six-sided ring bears three different groups, CHO, OH and OCH₃.'
    };
    return `<div class="wa-seal"><h4>The brass seal drum</h4><p>Elise cut a pattern in this sample wrap. ${details[id]} Turn the drum until the engraving fits, then press the wax.</p><div class="wa-seal-drum">${btn('‹','turn','data-value="-1" aria-label="Turn the seal drum left"')}${moleculeDrawing(plate)}${btn('›','turn','data-value="1" aria-label="Turn the seal drum right"')}</div><div class="wa-seal-caption">${ingredients[plate].molecule} · ${ingredients[plate].formula}</div>${action('Press the wax seal','imprint',target,ingredients[plate].molecule.toLowerCase())}</div>`;
  }
  function market(c){
    if(c.items.includes('orange')) return frontMatter('Marché · the orange barrow','The peel remembers',entry('orange'),local('Put away the folio','close'));
    const drawer={
      flesh:pin('Juice beads on the paper. The red thread loops around the coloured skin, away from the flesh.'),
      pith:pin('The white pith bends softly. Turn the fruit over and look for the tiny dots in the coloured skin.'),
      rind:'<p>A bead of oil has marked the paper. Sewn into the crate lining are three orange stitches.</p>'+seal(c,'orange','market')
    };
    const sample=tab==='rind'?(c.seals?.includes('orange')?action('Fold the peel into the case','collect','market','orange'):''):local('Press the flesh','tab','flesh')+local('Press the pith','tab','pith')+local('Flex the coloured rind','tab','rind');
    return frontMatter('Marché · field specimen','The orange barrow',drawer[tab]||'<p>A fruit lies half-peeled on a square of paper. Elise’s red thread curls around its dimpled surface. Draw a bead from the part she marked.</p>',sample,orangePrint());
  }
  function garden(c){
    if(c.items.includes('lavender')) return frontMatter('Jardin · the terrace','A double thread',entry('lavender'),local('Put away the folio','close'));
    const sample=tab==='rub'?(c.seals?.includes('lavender')?action('Wrap the flowering sprig','collect','garden','lavender'):''):local('Rub the marked flower head','tab','rub');
    const body=tab==='rub'?'<p>The little violet flowers scent the page. Two stitches close the paper wrap. Inès gives you Elise’s tracing of one fragrant molecule in the oil.</p>'+seal(c,'lavender','garden'):say('Inès','ines_garden');
    return frontMatter('Jardin · Inès','The lavender terrace',body,sample,herbPrint());
  }
  function station(c){
    const west=opened==='wheel', key=west?'wheel':'air', ready=west?c.tide==='open':c.bottled;
    const name=west?'The sluice wheel':'The air treadle';
    if(ready) return frontMatter(west?'Rivière · ironwork':'Atelier · brasswork',name,`<p>${west?'The catch is up. The ferry chest stands open at the landing.':'The flacon is stoppered. Carry it to the village fountain.'}</p>`,local('Step back','close'));
    if(!west && c.blend.length<6) return frontMatter('Atelier · brasswork',name,'<p>A leather foot-bellows leads to the blending bench. Use it after all six measures are in the flacon.</p>',local('Step back','close'));
    const running=gearActive(c,key,serverNow());
    const title=west?'Wind the wheel':'Press the treadle';
    const instruction=west?(solo()?'The iron pawl can hold the crank briefly. Set it, step east to the landing, then lift the chest latch.':'One traveller winds the crank and stays here. A companion at the river landing lifts the chest latch while the rope holds.'):(solo()?'Hang the workshop weight from this treadle. Return to the near end of the bench and stopper the flacon.':'One traveller stays on the air treadle. A companion at the blending bench fits the stopper.');
    const body=`<p>${instruction}</p>${running?pin(solo()?'The mechanism is holding. Close the folio and move to the other end.':'The mechanism is holding. Stay beside it while your companion finishes.'):''}`;
    return frontMatter(west?'Rivière · ironwork':'Atelier · brasswork',name,body,action(title,'engage',opened)+local('Step back','close'));
  }
  function chest(c) {
    if(c.items.includes('vanilla')) return frontMatter('Rivière · the ferry chest','A parcel from upriver',entry('vanilla'),local('Close the chest','close'));
    if(c.tide==='closed')return frontMatter('Rivière · Neri','The flood chest',say('Neri','neri_river')+'<p>The wheel stands a little farther west. When its rope pulls tight, this latch will lift.</p>',action('Lift the chest latch','unlatch','sluice')+local('Step back','close'));
    return frontMatter('Rivière · Neri','Inside the ferry chest',say('Neri','neri_open')+'<p>A brown pod curls inside a jar. One umber stitch holds the label to its neck.</p>'+seal(c,'vanilla','sluice'),c.seals?.includes('vanilla')?action('Pack the sealed jar','collect','sluice','vanilla'):'');
  }
  function board(c) {
    const marks={rain:'The rain',paper:'The paper',spark:'The spark'};
    const passages={rain:'Begin with what the rain could not wash away.',paper:'Lay the three papers out from dawn to dusk.',spark:'Finish with the spark that vanishes first.'};
    const lines=Object.entries(marks).map(([id,label])=>c.inscriptions.includes(id)?`<blockquote>${passages[id]}</blockquote>`:action('Rub the carving · '+label,'rubbing','cedar',id)).join('');
    return frontMatter('Ancien débarcadère · Elise’s hand','The old ferry board','<p>A carpenter’s pencil hangs on a string. Press paper over each cut in the old wood to lift the words.</p><div class="wa-board">'+lines+'</div>',c.cedar?local('Keep the rubbing','close'):'');
  }
  function bench(c) {
    if(c.bottled) return frontMatter('Atelier · flacon signé','First Ferry',say('Mara','mara_end')+pin('Unstopper the fragrance at the fountain.'),local('Carry the flacon','close'),glass('vanilla',1));
    if(c.items.length<3 || !c.cedar) return frontMatter('Atelier · Mara’s workbench','The drying cabinet','<p>Three empty clamps hold the places for the morning collection. Elise left the instructions on the old ferry board beneath the cedar.</p>'+pin(objective(c)),local('Step back','close'));
    if(c.observed.length<3 || tab==='archive'){
      const chosen=selected||'fresh',labels={fresh:'Morning',noon:'Noon',dusk:'Dusk'};
      const controls=Object.entries(labels).map(([p,l])=>local((p===chosen?'• ':'')+l,'witness',p)).join('');
      const file=c.observed.includes(chosen)?pin('This witness is in the folio.'):action('File the '+labels[chosen].toLowerCase()+' witness','observe','still',chosen);
      return frontMatter('Atelier · cabinet des témoins','Paper witnesses','<p>Elise noted how strong each strip smelled at three times of day. Turn the cabinet dial to compare the pages, then file each one.</p><div class="wa-cabinet">'+controls+'</div>'+strips(chosen)+file,c.observed.length===3?local('Return to the flacon','tab','mix'):'');
    }
    if(c.blend.length===6) return frontMatter('Atelier · dernière mesure','Fit the glass stopper','<p>The six measures rest in the bottle. Work the air treadle a few steps west. While it holds, fit the stopper here.</p>',(onBench?local('Handle the glassware','glassware'):'')+action('Fit the stopper','stopper','still')+local('Leave the bench','close'),glass('vanilla',1));
    const bottles=ingredientIds.map(id=>`<button class="wa-sample" draggable="true" data-kind="action" data-type="dose" data-target="still" data-value="${id}" aria-label="Add one measure of ${ingredients[id].name}">${glass(id)}<span>${ingredients[id].name}</span><small>${ingredients[id].stitch}</small></button>`).join('');
    const samples=`<div class="wa-bottles">${bottles}</div><div class="wa-receiver" data-receiver="1">${glass('vanilla',c.blend.length/6)}<span>First Ferry<br><small>${c.blend.length} of 6 measures</small></span></div>`;
    return frontMatter('Atelier · composition','Blend First Ferry','<p>Bring a sample to the flacon, or touch its bottle to add one measure. Work from the longest-lasting sample to the most fleeting. Follow the stitch count on each wrap.</p>'+samples,(onBench?local('Handle the glassware','glassware'):'')+local('Reopen the paper witnesses','tab','archive'));
  }
  function content(c) {
    if(opened==='journal') return journal(c);
    if(opened==='perfumer') {
      const words=c.bottled||c.complete?say('Mara','mara_end')
        :!c.started?say('Mara','mara_start')
        :c.items.length<3?'<p>“Inès kept the flower wrap. Neri looked after the parcel that came by water. The third was always a market smell. She would come home with it on her fingernails.”</p>'
        :!c.cedar?'<p>“Before she wrote in a book, Elise cut her words in the old sign beneath the cedar. Take a rubbing. She always began there.”</p>'
        :say('Mara','mara_still');
      return frontMatter('La parfumerie · Mara','The last perfumer',words+(c.started?pin(objective(c)):'<p>She opens a leather case lined with three colours of thread. Across the square, orange peels curl on a barrow. Beyond it, lavender grows beside the river path.</p>'),c.started?local('Return to the village','close'):action('Take Elise’s field folio','accept','perfumer'));
    }
    if(!c.started)return frontMatter('Bourg des Saules',siteById[opened].name,'<p>Mara waits at the perfumery west of the square. Her field folio will give you a place to keep what you find here.</p>',local('Return to the village','close'));
    if(opened==='market') return market(c);
    if(opened==='garden') return garden(c);
    if(opened==='wheel'||opened==='bellows') return station(c);
    if(opened==='sluice') return chest(c);
    if(opened==='cedar') return board(c);
    if(opened==='still') return bench(c);
    if(c.complete)return frontMatter('Fin du premier chapitre','The first ferry',say('Mara','mara_end')+'<p>At the fountain, Neri names the orange barrow he used to push as a boy. Inès remembers a violet ribbon. Mara writes both memories in the blank margin of her sister’s folio.</p>'+say('Narrator','ending'),local('Stay in the village','close'),glass('vanilla',1));
    return frontMatter('Place du village','At the fountain',c.bottled?'<p>The ferryman has set out his coat. Inès unfolds a handkerchief. Mara waits with her hands open. One drop is enough for the crossing.</p>':'<p>Empty ribbons hang above the water. The villagers will meet here when First Ferry is ready.</p>',c.bottled?action('Unstopper First Ferry','offer','fountain'):local('Leave the fountain','close'));
  }
  function draw(force=false) {
    if(!opened||!state?.chapter) return;
    const c=state.chapter;
    const fp=JSON.stringify([opened,tab,selected,sealTurn,c,solo(),gearActive(c,'wheel',serverNow()),gearActive(c,'air',serverNow())]);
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
    if(kind==='glassware'){onBench?.();return;}
    if(kind==='turn') {sealTurn+=Number(value);onEffect('grind');}
    if(kind==='witness') {selected=value;onEffect('paper');}
    if(kind==='tab'){tab=value;onEffect('paper');}
    notify('');draw();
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
