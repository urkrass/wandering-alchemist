// Archive plates are drawings used for coached observations, distinct from tradeable stock.
import { COMPOUNDS, structure } from './alchemy-content.js'

function example(name, smiles, points, links, viewBox = '0 0 165 99') {
  return { name, smiles, ...structure(viewBox,points,links) }
}
const zig = [[16,62],[53,40],[90,62],[128,40]]
const chain = [[0,1],[1,2],[2,3]]
export const REFERENCE_PLATES = {
  ...COMPOUNDS,
  propane: example('Propane','CCC',zig.slice(0,3),chain.slice(0,2)),
  propene: example('Propene','CC=C',zig.slice(0,3),[[0,1],[1,2,2]]),
  propyne: example('Propyne','CC#C',[[15,61],[59,45],[111,26]],[[0,1],[1,2,3]]),
  butane: example('Butane','CCCC',zig,chain),
  '2-methylbutane': example('2-Methylbutane','CC(C)CC',[...zig,[53,15]], [...chain,[1,4]]),
  propanol: example('Propan-1-ol','CCCO',[...zig.slice(0,3),[128,40,'O']],chain),
  ether: example('Dimethyl ether','COC',[[19,63],[62,38,'O'],[106,63]],[[0,1],[1,2]]),
  chloroethane: example('Chloroethane','CCCl',[[19,63],[62,38],[106,63,'Cl']],[[0,1],[1,2]]),
  propanone: example('Propanone','CC(=O)C',[[20,69],[64,46],[107,69],[64,14,'O']],[[0,1],[1,2],[1,3,2]]),
  ethanal: example('Ethanal','CC=O',[[20,69],[65,43],[105,66,'O']],[[0,1],[1,2,2]]),
  ethylamine: example('Ethylamine','CCN',[[19,63],[62,38],[106,63,'N']],[[0,1],[1,2]]),
  ethanamide: example('Ethanamide','CC(=O)N',[[17,70],[60,46],[60,13,'O'],[105,70,'N']],[[0,1],[1,2,2],[1,3]]),
  'carbon-dioxide': example('Carbon dioxide','O=C=O',[[20,48,'O'],[69,48],[118,48,'O']],[[0,1,2],[1,2,2]])
}

// Atom target IDs remain stable within store schema v1. A plate carries its own
// orientation and never exposes the answer through icon colour or control labels.
function atoms(id, ref, sites, title = REFERENCE_PLATES[ref].name) {
  const specimen = REFERENCE_PLATES[ref]
  return { id, title, ref, drawing: specimen.drawing, sites: sites.map(index => {
    const a = specimen.graph.atoms[index]
    return { id:id + '-' + index, x:a.x, y:a.y, symbol:a.symbol }
  }) }
}
function card(id, title, note, ref) {
  return { id, title, note, ref, drawing: REFERENCE_PLATES[ref]?.drawing }
}
function task(prompt, plates, answer, ordered = false) {
  return { prompt, plates, answer, ordered }
}
export const EXERCISES = {
  'carbon-bonding': task('Find the carbon carrying just one hydrogen. Count the visible bonds to its neighbours.',[
    atoms('branch','2-methylbutane',[0,1,2,3,4])],['branch-1']),
  'structural-formulas': task('Choose the plate that the record CH₃CH₂OH describes. Follow the C–C–O chain.',[
    card('ether','Plate A','', 'ether'),card('ethanol','Plate B','','ethanol'),card('acid','Plate C','','acetic-acid')
  ],['ethanol']),
  'skeletal-formulas': task('Touch the three terminal carbons of this branched skeleton. A terminal carbon touches just one other carbon.',[
    atoms('chain','2-methylbutane',[0,1,2,3,4])],['chain-0','chain-3','chain-4']),
  'functional-groups': task('Mark both atoms of the carbonyl bond in vanillin’s aldehyde. The ring oxygens belong to other groups.',[
    atoms('van','vanillin',[0,2,3,6,7,8,10])],['van-6','van-7']),
  'homologous-series': task('Pair two consecutive members of the straight-chain primary alcohol series. Their skeletons differ by one CH₂.',[
    card('ethanol','Ethanol','','ethanol'),card('ether','Dimethyl ether','','ether'),card('propanol','Propan-1-ol','','propanol')
  ],['ethanol','propanol']),
  isomerism: task('Choose the two plates with formula C₂H₆O but different connectivity.',[
    card('ether','Dimethyl ether','','ether'),card('acid','Ethanoic acid','','acetic-acid'),card('ethanol','Ethanol','','ethanol')
  ],['ether','ethanol']),
  nomenclature: task('Mark the two carbons named by “ethyl” in ethyl ethanoate. Begin on the far side of the single-bonded oxygen.',[
    atoms('ester','ethyl-acetate',[0,1,2,3,4,5])],['ester-4','ester-5']),
  alkanes: task('File the two acyclic saturated hydrocarbons together. Check each bond before filing.',[
    card('propene','Plate A','','propene'),card('butane','Plate B','','butane'),card('propane','Plate C','','propane')
  ],['butane','propane']),
  alkenes: task('Mark both ends of the double bond inside limonene’s ring. Leave its side-chain double bond unmarked.',[
    atoms('ring','limonene',[0,1,2,3,4,5,7,8])],['ring-0','ring-1']),
  alkynes: task('Mark the two carbons joined by a triple bond.',[atoms('probe','propyne',[0,1,2])],['probe-1','probe-2']),
  haloalkanes: task('Mark the halogen and the saturated carbon to which it is attached.',[
    atoms('halo','chloroethane',[0,1,2])],['halo-1','halo-2']),
  alcohols: task('Mark the alcohol oxygen and the carbon bearing it on the lavender constituent.',[
    atoms('lav','linalool',[0,1,2,3,4,5,7,8])],['lav-2','lav-4']),
  aldehydes: task('Mark the carbon bearing the terminal =O in the vanilla plate. Its remaining valence is filled by hydrogen.',[
    atoms('formyl','vanillin',[0,2,3,6,7,8,10])],['formyl-6']),
  ketones: task('Mark the carbonyl carbon and the two carbons directly bonded to it. This arrangement defines a ketone.',[
    atoms('ket','propanone',[0,1,2,3])],['ket-0','ket-1','ket-2']),
  'carboxylic-acids': task('Mark the three non-hydrogen atoms of the carboxyl group.',[
    atoms('acid','acetic-acid',[0,1,2,3])],['acid-1','acid-2','acid-3']),
  esters: task('Trace the ester linkage by marking its carbonyl carbon and both attached oxygens.',[
    atoms('est','ethyl-acetate',[0,1,2,3,4,5])],['est-1','est-2','est-3']),
  amines: task('Find a free amine. Mark its nitrogen, taking the neighbouring carbonyl into account.',[
    atoms('amine','ethylamine',[1,2]), atoms('amide','ethanamide',[1,2,3])],['amine-2']),
  amides: task('Mark the carbon and nitrogen joined by the amide C–N bond.',[
    atoms('am','ethanamide',[0,1,2,3])],['am-1','am-3']),
  polarity: task('Choose the molecule whose polar bonds cancel by symmetry. Inspect the relative directions of the two bonds.',[
    card('water','Bent water molecule','H–O–H, bent'),card('carbon','Linear carbon dioxide','', 'carbon-dioxide')
  ],['carbon']),
  'intermolecular-forces': task('Select the two oxygens for a hydrogen bond between an ethanol donor and a carbonyl oxygen on the ester receiver.',[
    atoms('donor','ethanol',[0,1,2]), atoms('acceptor','ethyl-acetate',[0,1,2,3,4])],['donor-2','acceptor-2']),
  solubility: task('Choose the observation that establishes two liquid phases containing the same two species. Compare both receivers.',[
    card('two','Receiver pair A','Upper: ester-rich with dissolved water. Lower: water-rich with dissolved ester.'),
    card('one','Receiver pair B','A uniform liquid. The same composition is measured at both heights.')
  ],['two']),
  volatility: task('These vessels are at the same temperature with liquid present. Arrange them from least to most volatile using the equilibrium vapour-pressure readings.',[
    card('middle','Vessel B','6 relative pressure units'),card('high','Vessel C','11 relative pressure units'),card('low','Vessel A','2 relative pressure units')
  ],['low','middle','high'],true),
  'structure-properties': task('Both molecules contain OH. Choose the one with the larger nonpolar carbon skeleton, which limits its affinity for water.',[
    card('ethanol','Ethanol','','ethanol'),card('linalool','Linalool','','linalool')
  ],['linalool']),
  addition: task('An archive plate marks addition at limonene’s side-chain C=C. Mark the two carbon atoms that gain new bonds.',[
    atoms('add','limonene',[0,1,3,6,7,8,9])],['add-7','add-8']),
  substitution: task('Map the substitution centre. On each plate mark the same carbon, first bonded to Cl and then to OH.',[
    atoms('before','chloroethane',[0,1,2]),atoms('after','ethanol',[0,1,2])],['before-1','after-1']),
  oxidation: task('Map the carbon that becomes more oxidized as ethanol changes into ethanal. Mark that carbon on both plates.',[
    atoms('start','ethanol',[0,1,2]),atoms('end','ethanal',[0,1,2])],['start-1','end-1']),
  reduction: task('Map the carbon that gains a bond to hydrogen as ethanal changes to ethanol. Mark the same carbon on both plates.',[
    atoms('start','ethanal',[0,1,2]),atoms('end','ethanol',[0,1,2])],['start-1','end-1']),
  esterification: task('Trace the alcohol-derived oxygen. Mark it on the ethanol starting material and again in the ester product.',[
    atoms('alc','ethanol',[0,1,2]),atoms('prod','ethyl-acetate',[1,2,3,4])],['alc-2','prod-3']),
  hydrolysis: task('Trace the carbonyl carbon from ester to acid as the ester linkage is hydrolysed.',[
    atoms('feed','ethyl-acetate',[0,1,2,3,4]),atoms('acid','acetic-acid',[0,1,2,3])],['feed-1','acid-1']),
  'reaction-pathways': task('Rebuild the workshop record in order. Its starting stock was an acid and an alcohol. Its final sample was an ester-rich receiver.',[
    card('separate','Divide the two liquid phases','Retain the ester-rich receiver.'),
    card('assay','Identify the receiver’s contents','Attach the final composition label.'),
    card('react','Form the ester mixture','New ester and water appear.')
  ],['react','separate','assay'],true)
}

export function evaluatePractice(node, selections) {
  if (typeof node !== 'string' || !Object.hasOwn(EXERCISES,node) || !Array.isArray(selections)) return false
  const { answer, ordered } = EXERCISES[node]
  if (selections.length !== answer.length || !selections.every(id => typeof id === 'string')) return false
  const distinct = new Set(selections)
  if (distinct.size !== selections.length) return false
  return ordered ? answer.every((id,i) => selections[i] === id) : answer.every(id => distinct.has(id))
}
