/** First Ferry. Authoritative chapter transitions shared by solo and Colyseus. */
export const sites = Object.freeze([
  {id:'perfumer', name:'Mara, the perfumer', x:-6, z:5},
  {id:'still', name:'The blending bench', x:-8, z:2},
  {id:'bellows', name:'The air treadle', x:-11, z:3},
  {id:'market', name:'The orange barrow', x:7, z:6},
  {id:'garden', name:'The lavender terrace', x:9, z:-7},
  {id:'sluice', name:'The ferryman’s chest', x:-8, z:-7},
  {id:'wheel', name:'The sluice wheel', x:-12, z:-7},
  {id:'cedar', name:'The old ferry board', x:-4, z:-12},
  {id:'fountain', name:'The fountain', x:1, z:0}
]);
const byId = Object.fromEntries(sites.map(s => [s.id,s]));
export const spawn = {x:0,z:9};
export const ingredientIds = ['orange','lavender','vanilla'];
export const ingredients = {
  orange:{name:'Orange peel', molecule:'Limonene', formula:'C₁₀H₁₆', place:'Orange barrow', description:'A hydrocarbon with two carbon–carbon double bonds. Limonene contributes to the bright smell of citrus peel.', stitch:'Three orange stitches'},
  lavender:{name:'Lavender', molecule:'Linalool', formula:'C₁₀H₁₈O', place:'Lavender terrace', description:'A fragrant alcohol. Look for the OH attached to a carbon in the chain. It is one of many compounds in lavender oil.', stitch:'Two violet stitches'},
  vanilla:{name:'Vanilla pod', molecule:'Vanillin', formula:'C₈H₈O₃', place:'Ferry chest', description:'An aromatic aldehyde. The CHO, OH and methoxy groups sit around a benzene ring. Vanillin contributes the familiar vanilla note.', stitch:'One umber stitch'}
};
export const voices = {
  intro:'Every year, when the ferry came home, the village wore the same perfume. This spring, nobody can remember it.',
  mara_start:'My sister called it First Ferry. I kept the formula. She kept the margins. Find me what the ink forgot.',
  mara_still:'Set the strips on the brass rail. What stayed on paper longest goes in the bottle first. That was her way.',
  mara_end:'There. The rope is wet. The oranges are rolling. And my sister is laughing again.',
  ines_garden:'Elise tied a thread round the lavender. Rub a flower head and the scent follows your thumb.',
  neri_river:'Her vanilla is still in the flood chest. Wind the old wheel and lift the latch while the rope holds.',
  neri_open:'Dry as the day she packed it. That woman could seal a jar.',
  elise_cedar:'Begin with what the rain could not wash away. Finish with the spark that vanishes first.',
  ending:'The next ferry carried no formula. A small bottle crossed in every coat.'
};
export function npcAt(id,seconds) {
  const paths={
    perfumer:[[-6,5],[-5.6,5.6],[-5,5.25],[-5.5,4.7]],
    gardener:[[9,-7],[9.8,-6.9],[9.4,-6.15],[8.8,-6.55]],
    ferryman:[[-8,-7],[-7.35,-7],[-7.1,-6.5],[-8,-6.55]]
  };
  const path=paths[id];
  if(!path) return null;
  const t=((seconds || 0)+(id==='gardener'?8:id==='ferryman'?19:0))%36;
  const i=Math.floor(t/9), a=path[i], b=path[(i+1)%4], phase=t%9;
  const u=Math.max(0,Math.min(1,(phase-4)/5));
  const v=u*u*(3-2*u);
  return {x:a[0]+(b[0]-a[0])*v,z:a[1]+(b[1]-a[1])*v,heading:Math.atan2(b[0]-a[0],b[1]-a[1]), moving:phase>4.15 && phase<8.85};
}
export function initialChapter() {
  return {version:1,started:false,tide:'closed',items:[],seals:[],inscriptions:[],cedar:false,observed:[],blend:[],bottled:false,complete:false,wheel:null,air:null};
}
const route = ['vanilla','lavender','lavender','orange','orange','orange'];
export const nextBlendSample = chapter => route[chapter.blend.length];
export const holds = {wheel:16000,air:20000};
export function gearActive(chapter,key,now=Date.now()) {
  return (chapter[key]?.until || 0)>now;
}
export function nearestSite(player) {
  if(!player) return null;
  let found=null, d=2.35;
  for(const site of sites){
    const distance=Math.hypot(site.x-player.x,site.z-player.z);
    if(distance<d){ found=site; d=distance; }
  }
  return found;
}
export function objective(c) {
  if(c.complete) return 'First Ferry has crossed the water.';
  if(!c.started) return 'Find Mara at the perfumery, west of the square.';
  if(c.bottled) return 'Carry First Ferry to the fountain in the square.';
  if(c.items.length<3) {
    const remaining=ingredientIds.filter(id=>!c.items.includes(id));
    return 'Gather '+remaining.map(id=>({orange:'orange peel at the market',lavender:'lavender in the garden',vanilla:'vanilla by the river'})[id]).join(' · ')+'.';
  }
  if(!c.cedar) return 'Read Elise’s ferry board beneath the old cedar.';
  if(c.observed.length<3) return 'Compare the three paper witnesses at Mara’s bench.';
  if(c.blend.length<6) return 'Blend First Ferry at Mara’s bench. Consult the stitch counts in your folio.';
  return 'Air and stopper the bottle on Mara’s bench.';
}
function fail(reason,chapter) { return {ok:false,reason,chapter}; }
export function applyChapterAction(c, action, ctx) {
  const no = message=>fail(message,c);
  if (!c || c.version!==1 || !action || typeof action!=='object' || !ctx || !Number.isFinite(ctx.now) || !ctx.id) return no('The folio could not read that action.');
  if(action.type==='reset') return ctx.hostId===ctx.id ? {ok:true,chapter:initialChapter()}:no('Only the room keeper can begin a fresh chapter.');
  const {type,target,value}=action;
  if(typeof target!=='string' || !Object.hasOwn(byId,target)) return no('Choose an object in the village.');
  const place=byId[target];
  if(!Number.isFinite(ctx.x)||!Number.isFinite(ctx.z)||Math.hypot(ctx.x-place.x,ctx.z-place.z)>2.65) return no('Step closer to the object.');
  if(c.complete) return no('First Ferry is already on its way.');
  const ok=delta=>({ok:true,chapter:{...c,...delta}});
  if(type==='accept' && target==='perfumer') return c.started?no('The folio is already open.'):ok({started:true});
  if(!c.started) return no('Speak to Mara at the perfumery first.');
  const crew=Array.isArray(ctx.players)?ctx.players:[];
  const solo=crew.length<2;
  function engage(key) {
    if(c[key] && c[key].id!==ctx.id && gearActive(c,key,ctx.now)) return no('Another hand already has the mechanism.');
    return ok({[key]:{id:ctx.id,until:ctx.now+holds[key],wedged:solo}});
  }
  function working(key,site) {
    const hand=c[key];
    if(!gearActive(c,key,ctx.now)) return false;
    if(hand.wedged) return true;
    const partner=crew.find(p=>p.id===hand.id && p.id!==ctx.id);
    return !!partner && Math.hypot(partner.x-site.x,partner.z-site.z)<=2.1;
  }
  if(type==='engage' && target==='wheel') return c.tide==='open'?no('The sluice is already open.'):engage('wheel');
  if(type==='unlatch' && target==='sluice') {
    if(c.tide==='open') return no('The chest is already open.');
    if(!working('wheel',byId.wheel)) return no(solo?'Set the wheel’s iron pawl, then lift the latch before it slips.':'A second hand must stay at the wheel while you lift this latch.');
    return ok({tide:'open',wheel:null});
  }
  if(type==='imprint') {
    const at={market:'orange',garden:'lavender',sluice:'vanilla'}[target];
    if(!at || (at==='vanilla' && c.tide!=='open')) return no('Expose the sample label first.');
    if(c.seals.includes(at)) return no('The wrap is already sealed.');
    const plate={orange:'limonene',lavender:'linalool',vanilla:'vanillin'}[at];
    if(value!==plate) return no('The impression misses the cut lines. Turn the seal drum and compare the carbon skeleton and oxygen marks.');
    return ok({seals:[...c.seals,at]});
  }
  if(type==='collect') {
    const expected={market:'orange',garden:'lavender',sluice:'vanilla'}[target];
    if(!expected||value!==expected) return no('This source leaves no such sample.');
    if(c.items.includes(expected)) return no('That sample is already in the shared case.');
    if(target==='sluice' && c.tide!=='open') return no('Lift the chest latch first.');
    if(!c.seals.includes(expected)) return no('Match the structure on the sample wrap before packing it.');
    return ok({items:[...c.items,expected]});
  }
  if(type==='rubbing' && target==='cedar') {
    const letters=['rain','paper','spark'];
    if(!letters.includes(value)||c.inscriptions.includes(value)) return no('That line is already legible.');
    const inscriptions=[...c.inscriptions,value];
    return ok({inscriptions,cedar:inscriptions.length===3});
  }
  if(type==='observe'&&target==='still') {
    if(c.items.length!==3 || !c.cedar) return no('Bring the three samples and Elise’s reading from the ferry board.');
    if(!['fresh','noon','dusk'].includes(value)||c.observed.includes(value)) return no('That leaf is already filed.');
    return ok({observed:[...c.observed,value]});
  }
  if(type==='dose'&&target==='still') {
    if(c.observed.length!==3) return no('Read all three leaves from the drying cabinet first.');
    if(nextBlendSample(c)!==value || !ingredientIds.includes(value)) return no('Mara catches the drop on a blotter. Read the fading strips for order and the coloured stitches for count.');
    return ok({blend:[...c.blend,value]});
  }
  if(type==='engage'&&target==='bellows') return c.blend.length===6&&!c.bottled?engage('air'):no('Fill the flacon before pressing the air treadle.');
  if(type==='stopper'&&target==='still') {
    if(c.blend.length!==6||c.bottled) return no('The bottle is not ready for its stopper.');
    if(!working('air',byId.bellows)) return no(solo?'Hang the workshop weight from the air treadle, then return to the bottle.':'Ask a partner to work the air treadle next to the bench.');
    return ok({bottled:true,air:null});
  }
  if(type==='offer'&&target==='fountain'&&c.bottled) return ok({complete:true});
  return no('The folio has no entry for that action yet.');
}
