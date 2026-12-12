import {fieldItems,fieldPrices} from './field-samples.js';
// All prices are fictional guild marks. Reagents trade by integer mmol;
// manuscripts and reusable glassware trade by the copy or piece.
import { COMPOUNDS, NODES } from './alchemy-content.js';

export const MANUSCRIPTS = {
  fragrance: {id:'fragrance',name:'Elise’s ester leaf',author:'Elise, kitchen garden',description:'Beside a drawing of a blossom, Elise has traced the bonds that join an alcohol and a carboxylic acid.',
    nodes:['carbon-bonding','structural-formulas','functional-groups','alcohols','carboxylic-acids','esters','esterification']},
  'field-atlas': {id:'field-atlas',name:'The botanist’s pocket atlas',author:'Inès, public reading stand',description:'Pressed leaves and ink structures trace the relationship between a whole molecule and its individual groups.',
    nodes:['skeletal-formulas','homologous-series','isomerism','nomenclature','alkanes','alkenes','alkynes','aldehydes','ketones']},
  'cargo-notebook': {id:'cargo-notebook',name:'Neri’s two-layer notebook',author:'Neri, ferry cargo',description:'Tide marks on two flasks lead from polarity to a physical separation.',
    nodes:['polarity','intermolecular-forces','solubility','volatility','structure-properties','hydrolysis']},
  'reaction-ledger': {id:'reaction-ledger',name:'The guild’s reaction ledger',author:'Lucia, guild copyist',description:'A reference collection linking functional groups, transformations and routes through the workshop.',
    nodes:[]}
};
// The last volume includes all remaining leaves when the graph gains a new node.
const catalogued=new Set(Object.values(MANUSCRIPTS).flatMap(m=>m.nodes));
MANUSCRIPTS['reaction-ledger'].nodes=Object.keys(NODES).filter(id=>!catalogued.has(id));

export const ACQUISITION = {
  garden:{document:'fragrance',stock:{},description:'Recover Elise’s ester leaf beneath the lavender terrace.'},
  cache:{document:'fragrance',stock:{flask:1,stand:1},description:'Collect an expedition field kit after a victory at the bell.'},
  library:{document:'field-atlas',stock:{},description:'Take a public copy of Inès’s field atlas.'},
  ferry:{document:'cargo-notebook',stock:{receiver:1},description:'Open Neri’s supply crate after lifting the ferry chest latch.'}
};

const tools={
  stand:['Clamp stand','Supports a clamped vessel or condenser.'],flask:['Reaction flask','A glass vessel with a ground neck.'],
  condenser:['Condenser','Returns condensed vapour to the vessel.'],receiver:['Receiving flask','Collects one virtual liquid fraction.'],
  'separating-funnel':['Separating funnel','A stoppered vessel with a tap to separate two liquid layers.']
};
export const ITEMS=Object.fromEntries([
  ...fieldItems,
  ...Object.entries(COMPOUNDS).filter(([,v])=>!v.referenceOnly).map(([id,v])=>[id,{id,name:v.name,kind:'compound',unit:'mmol',description:v.description||v.name}]),
  ...Object.entries(tools).map(([id,[name,description]])=>[id,{id,name,description,kind:'glassware',unit:'piece'}]),
  ...Object.entries(MANUSCRIPTS).map(([id,m])=>[id,{id,name:m.name,description:m.description,kind:'document',unit:'copy'}])
]);
export const MERCHANTS={
  supplier:{id:'supplier',site:'market',name:'Ione, the chemical supplier',description:'“I’ll write the quantity on the label. What is your bench missing?”',
    sells:{ethanol:1,'acetic-acid':1,water:1,'ethyl-acetate':3},buys:{'ethyl-acetate':1,...fieldPrices}},
  glassblower:{id:'glassblower',site:'glass',name:'Ada, the glassblower',description:'“Try the ground joints together. They should seat with barely a touch.”',
    sells:{stand:7,flask:6,condenser:12,'separating-funnel':10,receiver:5},buys:{stand:3,flask:2,condenser:5,'separating-funnel':4,receiver:2}},
  perfumer:{id:'perfumer',site:'perfumer',name:'Mara, the perfumer',description:'“Leave a labelled sample. Tell me what you found in it.”',
    sells:{},buys:{}},
  bookseller:{id:'bookseller',site:'library',name:'Lucia, the bookseller',description:'“The public atlas is free. My own copies have spent a season on the ferry.”',
    sells:{fragrance:9,'cargo-notebook':12,'reaction-ledger':20},buys:{fragrance:3,'field-atlas':2,'cargo-notebook':4,'reaction-ledger':7}}
};
export const COMMISSIONS={
  'ferry-essence':{id:'ferry-essence',name:'A sample for the ferry',description:'Mara wants a characterized reaction sample containing at least 2 mmol of ethyl acetate at 25 mol% or more.',
    merchant:'perfumer',process:'esterification',target:'ethyl-acetate',minimum:2,purity:25,price:56,reputation:2},
  'clear-fraction':{id:'clear-fraction',name:'The clear fraction',description:'Supply an ester-rich receiver fraction containing at least 2 mmol of ethyl acetate at 60 mol% or more.',
    merchant:'perfumer',process:'separation',target:'ethyl-acetate',minimum:2,purity:60,price:66,reputation:3,requires:'ferry-essence'},
  'recovery-note':{id:'recovery-note',name:'The return voyage',description:'Deliver a characterized hydrolysis sample with at least 1 mmol of recovered acid.',
    merchant:'perfumer',process:'hydrolysis',target:'acetic-acid',minimum:1,purity:10,price:58,reputation:3,requires:'ferry-essence'}
};
