// Evidence is a supplied teaching record for a single sealed, pre-authorized shipment.
// Labels and readings are not a protocol for the identification of real unknown material.
import { LAB_ENTRY, approachFixture } from './lab-layout.js';

export const ASSAY_RECORD={
  lot:'F-17',amount:10,tareMg:18620,grossMg:19501,price:45,identity:'ethyl-acetate',
  pool:['acetic-acid','butanoic-acid','ethyl-acetate'],molarMass:{'acetic-acid':60.05,'butanoic-acid':88.11,'ethyl-acetate':88.11},
  readings:[{id:'acid-envelope',label:'Broad acid O–H envelope',range:'3300–2500',present:false},
    {id:'carbonyl',label:'Strong carbonyl band',range:'1740',present:true},
    {id:'co',label:'Strong C–O region',range:'1250–1050',present:true}],
  sources:['https://webbook.nist.gov/cgi/cbook.cgi?ID=C141786&Type=IR-SPEC','https://webbook.nist.gov/cgi/cbook.cgi?ID=C107926&Type=IR-SPEC',
    'https://www.niu.edu/clas/chembio/research/analytical-lab/ftir/ir-frequencies-table.shtml']
};
export const freshAssay=()=>({stage:'waiting',cabinet:null,balance:null,analyst:null});
export function validAssay(a,layout,validActor){
  const stages=['waiting','transit','quarantined','tared','weighed','identified','released','delivered'];
  if(!a||!stages.includes(a.stage))return false;
  const inside=['quarantined','tared','weighed','identified'].includes(a.stage);
  if(inside?!layout.objects.some(o=>o.id===a.cabinet&&o.kind==='cabinet'):a.cabinet!==null)return false;
  if(a.stage==='tared'?!layout.objects.some(o=>o.id===a.balance&&o.kind==='balance'):a.balance!==null)return false;
  return ['identified','released','delivered'].includes(a.stage)?validActor(a.analyst):a.analyst===null;
}
export const assayEquipment=(layout,kind)=>layout.objects.filter(o=>o.kind===kind&&approachFixture(layout,LAB_ENTRY,o));
const fail=reason=>({ok:false,reason});
export function advanceAssay(assay,action,{id,at,layout,chapter,knowledge}){
  const {op}=action;
  const success=(stage,message,delta={})=>({ok:true,assay:{...assay,...delta,stage},message});
  if(op==='receive'){
    if(assay.stage!=='waiting')return fail('Neri has already recorded this consignment in the cargo book.');
    if(!at('ferry'))return fail('Visit Neri’s shipping crate at the ferry.');
    if(chapter?.tide!=='open')return fail('Ask Neri to release the cargo. The ferry chest latch must be open.');
    return success('transit','Seal F-17 is intact. Carry the closed transit case to the workshop.');
  }
  if(op==='deliver'){
    if(assay.stage!=='released')return fail('Release the identified bottle with its signed assay first.');
    if(!at('market'))return fail('Present the sealed bottle and its report at Ione’s reagent stall.');
    return success('delivered','Ione signed for lot F-17. The analytical commission paid 45 marks.');
  }
  if(!at('lab'))return fail('Bring this consignment to the workshop.');
  if(op==='quarantine'){
    if(assay.stage!=='transit')return fail('First collect the sealed transit case from Neri.');
    const cabinet=assayEquipment(layout,'cabinet').find(o=>o.id===action.cabinet);
    if(!cabinet)return fail('Choose a reachable reagent cabinet as the dedicated quarantine bay for this closed case.');
    return success('quarantined','Transit case stored in the quarantine bay.',{cabinet:cabinet.id});
  }
  if(!assay.cabinet||!assayEquipment(layout,'cabinet').some(o=>o.id===assay.cabinet))return fail('Register a reachable quarantine cabinet first.');
  if(op==='tare'||op==='weigh'){
    const target=op==='tare'?'quarantined':'tared';
    if(assay.stage!==target)return fail('Follow the balance sequence, recording the matched empty carrier before the sealed consignment.');
    if(!assayEquipment(layout,'balance').some(o=>o.id===action.balance))return fail('Install a reachable balance desk and select it for the assay.');
    if(op==='weigh'&&action.balance!==assay.balance)return fail('Use the balance that recorded the matched empty carrier.');
    return op==='tare'?success('tared','Matched empty carrier recorded at 18.620 g.',{balance:action.balance}):success('weighed','Sealed carrier recorded at 19.501 g. The supplier’s IR strip is ready to read.',{balance:null});
  }
  if(op==='assign'){
    if(assay.stage!=='weighed')return fail('Record both sealed-balance readings before assigning an identity.');
    if(!['functional-groups','esters','carboxylic-acids'].every(n=>knowledge[n]))return fail('Study functional groups, esters and carboxylic acids before signing an identity.');
    const expected=(ASSAY_RECORD.grossMg-ASSAY_RECORD.tareMg)/ASSAY_RECORD.amount;
    if(!Number.isFinite(action.mass)||Math.abs(action.mass-expected)>.1)return fail('Subtract the carrier mass, then divide the sample mass in grams by 0.0100 mol.');
    if(action.feature!=='acid-envelope-absent')return fail('An acid and an ester both contain a carbonyl. Look for the broad acid O–H envelope to distinguish the equal-mass candidates.');
    if(action.identity!==ASSAY_RECORD.identity)return fail('Compare the formula mass and functional groups with the three manifest entries.');
    return success('identified','Assay signed. The consignment matches ethyl ethanoate among the three manifest candidates.',{analyst:id});
  }
  if(op==='release'&&assay.stage==='identified')return success('released','The identified bottle and its report are ready for Ione.',{cabinet:null});
  return fail('Choose the next step on the consignment sheet.');
}
