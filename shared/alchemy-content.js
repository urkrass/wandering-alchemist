// The same curated atlas is used by the illustrated Codex and the room authority.
// Structure graphs use neutral valences and omit hydrogens bonded to carbon.
const nist = id => 'https://webbook.nist.gov/cgi/cbook.cgi?ID=' + id
const niosh = id => 'https://www.cdc.gov/niosh/npg/npgd' + id + '.html'
const pubchem = cid => 'https://pubchem.ncbi.nlm.nih.gov/compound/' + cid

export function structure(viewBox, points, links) {
  const atoms = points.map(([x, y, symbol = 'C', aromatic = false]) => ({ x, y, symbol, aromatic }))
  const connections = links.map(([a, b, order = 1]) => ({ a, b, order }))
  const sites = atoms.map(() => [])
  for (const { a, b, order } of connections) {
    sites[a].push({ index: b, order })
    sites[b].push({ index: a, order })
  }
  const hydrogens = atoms.map((atom, i) =>
    ({ C: 4, O: 2, N: 3, Cl: 1 }[atom.symbol]) - sites[i].reduce((sum, edge) => sum + edge.order, 0))
  const composition = { H: hydrogens.reduce((sum, n) => sum + n, 0) }
  for (const atom of atoms) composition[atom.symbol] = (composition[atom.symbol] || 0) + 1

  // In particular, carboxylic OH is not an alcohol, ester O is not an ether,
  // and a phenolic OH is attached directly to an aromatic carbon.
  const groups = new Set()
  const carbonyl = i => sites[i].some(e => e.order === 2 && atoms[e.index].symbol === 'O')
  for (const [i, atom] of atoms.entries()) {
    if (atom.symbol === 'C' && carbonyl(i)) {
      const oxygen = sites[i].find(e => e.order === 1 && atoms[e.index].symbol === 'O')
      if (oxygen) groups.add(hydrogens[oxygen.index] ? 'carboxylic acid' : 'ester')
      else groups.add(hydrogens[i] ? 'aldehyde' : 'ketone')
    }
    if (atom.symbol === 'O' && sites[i].length && sites[i].every(e => e.order === 1 && !carbonyl(e.index))) {
      if (hydrogens[i]) groups.add(atoms[sites[i][0].index].aromatic ? 'phenol' : 'alcohol')
      else groups.add('ether')
    }
    if (!atom.aromatic && atom.symbol === 'C' && sites[i].some(e => e.order === 2 && atoms[e.index].symbol === 'C')) groups.add('alkene')
  }
  const labels = atoms.flatMap((atom, i) => {
    if (atom.symbol === 'C') return []
    const implicit = hydrogens[i]
    const text = atom.symbol === 'O' && implicit === 2 ? 'H₂O' : atom.symbol + (implicit ? (implicit === 1 ? 'H' : 'H' + '₀₁₂₃₄₅₆₇₈₉'[implicit]) : '')
    return [{ x: atom.x, y: atom.y, text }]
  })
  const bonds = []
  for (const edge of connections) {
    const a = atoms[edge.a], b = atoms[edge.b]
    const length = Math.hypot(b.x - a.x, b.y - a.y)
    const dx = (b.x - a.x) / length, dy = (b.y - a.y) / length
    const gap = index => atoms[index].symbol === 'C' ? 0 : (hydrogens[index] ? 12 : 8)
    for (let line = 0; line < edge.order; line++) {
      const offset = (line - (edge.order - 1) / 2) * 4.6
      bonds.push({
        x1: a.x + gap(edge.a) * dx - dy * offset, y1: a.y + gap(edge.a) * dy + dx * offset,
        x2: b.x - gap(edge.b) * dx - dy * offset, y2: b.y - gap(edge.b) * dy + dx * offset
      })
    }
  }
  return { composition, groups: [...groups], graph: { atoms, connections }, drawing: { viewBox, labels, bonds } }
}

function compound(id, name, formula, condensed, smiles, classification, state, property, hazards, storage, sources, graph) {
  return { id, name, formula, structure: condensed, diagram: condensed, smiles, classification, state, property, hazards, storage, sources, unit: 'mmol', ...graph }
}
const solventShelf = 'Flammable-liquid cabinet, away from oxidizers.'
export const COMPOUNDS = Object.fromEntries([
  compound('ethanol', 'Ethanol', 'C₂H₆O', 'CH₃–CH₂–OH', 'CCO', 'Primary alcohol', 'Liquid', 'Completely miscible with water. Its OH group can donate and accept hydrogen bonds.',
    ['Flammable liquid and vapour', 'Eye irritant'], solventShelf, [nist('C64175'), niosh('0262')],
    structure('0 0 142 72', [[18,47],[58,24],[101,47,'O']], [[0,1],[1,2]])),
  compound('acetic-acid', 'Ethanoic acid', 'C₂H₄O₂', 'CH₃–C(=O)–OH', 'CC(=O)O', 'Carboxylic acid', 'Liquid at 20 °C', 'Mixes with water. The dilute acid in vinegar is only one component of a mixture.',
    ['Concentrated acid is corrosive', 'Combustible liquid'], 'Acid-compatible storage, separate from bases and oxidizers.', [nist('C64197'), niosh('0002')],
    structure('0 0 135 103', [[14,76],[54,52],[54,16,'O'],[97,76,'O']], [[0,1],[1,2,2],[1,3]])),
  { ...compound('butanoic-acid', 'Butanoic acid', 'C₄H₈O₂', 'CH₃–CH₂–CH₂–C(=O)–OH', 'CCCC(=O)O', 'Carboxylic acid', 'Liquid',
    'Its four-carbon acid skeleton and ethyl ethanoate share a molecular formula. Structural or spectral evidence distinguishes the isomers.',
    ['Corrosive liquid', 'Combustible'], 'Keep the reference consignment sealed in acid-compatible storage.', [nist('C107926'),'https://inchem.org/documents/icsc/icsc/eics1334.htm'],
    structure('0 0 208 103', [[15,74],[51,54],[87,74],[123,54],[123,19,'O'],[165,75,'O']], [[0,1],[1,2],[2,3],[3,4,2],[3,5]])), referenceOnly: true },
  compound('ethyl-acetate', 'Ethyl ethanoate', 'C₄H₈O₂', 'CH₃–C(=O)–O–CH₂–CH₃', 'CCOC(=O)C', 'Carboxylic ester', 'Liquid', 'Also called ethyl acetate. Its solubility in water is limited. In a suitable two-phase mixture the ester-rich layer floats.',
    ['Flammable liquid and vapour', 'Eye and respiratory irritant'], solventShelf, [nist('C141786'), niosh('0260')],
    structure('0 0 204 103', [[14,75],[54,52],[54,16,'O'],[95,75,'O'],[135,52],[175,75]], [[0,1],[1,2,2],[1,3],[3,4],[4,5]])),
  compound('water', 'Water', 'H₂O', 'H–O–H', 'O', 'Inorganic solvent', 'Liquid', 'A polar solvent. Two molecules of water can form a hydrogen bond with one another.',
    [], 'Labelled clean-water reservoir.', [nist('C7732185')],
    structure('0 0 80 60', [[40,30,'O']], [])),
  compound('limonene', 'Limonene', 'C₁₀H₁₆', 'Six-membered ring · two C=C bonds', 'CC1=CCC(CC1)C(=C)C', 'Monoterpene hydrocarbon', 'Liquid', 'A constituent of citrus peel oil with low water solubility. The plate represents connectivity without specifying stereochemistry.',
    ['Combustible', 'Skin sensitization hazard'], solventShelf, [pubchem(22311)],
    structure('0 0 190 146', [[84,37],[117,55],[117,91],[84,110],[51,91],[51,55],[84,9],[85,134],[117,139],[53,139]], [[0,1,2],[1,2],[2,3],[3,4],[4,5],[5,0],[0,6],[3,7],[7,8,2],[7,9]])),
  compound('linalool', 'Linalool', 'C₁₀H₁₈O', 'CH₂=CH–C(CH₃)(OH)–CH₂–CH₂–CH=C(CH₃)₂', 'C=CC(C)(O)CCC=C(C)C', 'Unsaturated tertiary alcohol', 'Liquid', 'One constituent of lavender oil. Both an alcohol group and two carbon–carbon double bonds occur in the same molecule.',
    ['Skin and eye irritant', 'Skin sensitization hazard'], 'Labelled organic-liquid storage, protected from air and light.', [pubchem(6549)],
    structure('0 0 266 102', [[12,67],[42,50],[72,67],[72,91],[72,29,'O'],[102,50],[132,67],[162,50],[192,67],[222,50],[192,91]], [[0,1,2],[1,2],[2,3],[2,4],[2,5],[5,6],[6,7],[7,8,2],[8,9],[8,10]])),
  compound('vanillin', 'Vanillin', 'C₈H₈O₃', '4-HO–3-CH₃O–C₆H₃–CHO', 'COc1cc(C=O)ccc1O', 'Aromatic aldehyde', 'Solid', 'A crystalline constituent of vanilla pods. Its phenolic OH and ether group accompany an aldehyde.',
    ['Eye irritant'], 'Labelled dry storage, away from oxidizers.', [pubchem(1183)],
    structure('0 0 176 168', [[73,57,'C',true],[101,73,'C',true],[101,105,'C',true],[73,121,'C',true],[45,105,'C',true],[45,73,'C',true],[73,29],[101,13,'O'],[131,121,'O'],[158,105],[73,151,'O']], [[0,1,2],[1,2],[2,3,2],[3,4],[4,5,2],[5,0],[0,6],[6,7,2],[2,8],[8,9],[3,10]]))
].map(c => [c.id, c]))

// Each leaf is a concept, an observation, and an action the observation enables.
// Generic R stands for a carbon substituent. Ar denotes an aromatic ring.
function leaf(id, name, branch, prerequisites, diagram, explanation, example, application) {
  return { id, name, branch, prerequisites, diagram, explanation, example, application }
}
const F = 'Foundations', C = 'Compound classes', P = 'Properties', T = 'Transformations'
export const NODES = Object.fromEntries([
  leaf('carbon-bonding','Carbon bonding',F,[],'CH₃–CH₃',
    'In these neutral molecules each carbon has a total bond order of four. A double bond counts twice.','Each carbon in ethane shares one bond with its neighbour and three with hydrogen.','Use the bond count to recover hydrogens omitted from a field drawing.'),
  leaf('structural-formulas','Structural formulas',F,['carbon-bonding'],'CH₃CH₂OH',
    'A structural formula records which atoms connect. A molecular formula only counts the atoms of each element.','Both ethanol and dimethyl ether have the formula C₂H₆O. Only ethanol has an O–H bond.','Read the supplier’s structure before choosing a flask.'),
  leaf('skeletal-formulas','Skeletal formulas',F,['structural-formulas'],'CH₃–CH₂–CH₃',
    'Each unlabelled corner or line end represents a carbon. Hydrogens on carbon fill its remaining valence. Other atoms and the hydrogens they carry are shown.','A bent line made of two segments contains three carbons: propane.','Trace the line ends and corners on a specimen plate.'),
  leaf('functional-groups','Functional groups',F,['structural-formulas'],'–OH     –CHO     –COOH',
    'A recurring arrangement of atoms helps explain a molecule’s behaviour. A single molecule can carry several such arrangements.','Vanillin contains an aldehyde, a phenolic OH and an ether.','Inspect each group before assigning the compound’s principal class.'),
  leaf('homologous-series','Homologous series',F,['functional-groups'],'CH₃OH → C₂H₅OH → C₃H₇OH',
    'Consecutive members of a simple homologous series differ by CH₂ and share a characteristic structural pattern.','Methanol, ethanol and propan-1-ol belong to one series of straight-chain primary alcohols.','Compare like structures before interpreting changes in bulk properties.'),
  leaf('isomerism','Structural isomerism',F,['structural-formulas'],'CH₃CH₂OH  /  CH₃OCH₃',
    'Constitutional isomers have the same molecular formula with different atom connectivity. Their physical and chemical behaviour can differ.','Ethanol and dimethyl ether place the same oxygen in different settings.','Distinguish two shipments even when their molecular formulas agree.'),
  leaf('nomenclature','Reading chemical names',F,['functional-groups'],'ethyl | ethanoate',
    'Names encode structural features. In a simple ester name the first part identifies the group on oxygen and the second names the acid-derived part.','Ethyl ethanoate contains an ethyl group on oxygen and an ethanoate portion.','Match the names on a merchant’s invoice to structures in the Codex.'),

  leaf('alkanes','Alkanes',C,['carbon-bonding'],'CH₃–CH₂–CH₃',
    'Alkanes are acyclic saturated hydrocarbons. Their carbon framework contains only single bonds.','Propane, C₃H₈, is the unbranched three-carbon alkane.','Rule out an alkane when an engraved specimen contains C=C.'),
  leaf('alkenes','Alkenes',C,['carbon-bonding'],'CH₂=CH₂',
    'A carbon–carbon double bond is the site of alkene-type reactivity. Molecules with additional groups can also contain this feature.','Limonene has two C=C bonds, one in a ring and one outside it.','Locate both double bonds on the citrus specimen.'),
  leaf('alkynes','Alkynes',C,['carbon-bonding'],'HC≡CH',
    'An alkyne contains a carbon–carbon triple bond. Three lines represent one connected pair of atoms.','Ethyne has two carbons and a triple bond between them.','Distinguish triple-bond evidence from a closely engraved double bond.'),
  leaf('haloalkanes','Haloalkanes',C,['functional-groups'],'CH₃CH₂–Cl',
    'A haloalkane has a halogen bonded to saturated carbon. The identity of both the halogen and its neighbouring atom matters.','In chloroethane, chlorine replaces one hydrogen of ethane.','Identify this group on the archive plate before tracing a substitution.'),
  leaf('alcohols','Alcohols',C,['functional-groups'],'CH₃CH₂–OH',
    'An alcohol has OH on a saturated carbon. OH attached directly to an aromatic ring is phenolic, and OH in COOH belongs to an acid.','Ethanol and linalool both contain an alcohol group. Vanillin’s ring OH is phenolic.','Choose the alcohol partner for the perfumer’s ester.'),
  leaf('aldehydes','Aldehydes',C,['functional-groups'],'R–C(=O)H',
    'In an aldehyde a carbonyl carbon also bears a hydrogen. That hydrogen is often hidden inside the label CHO.','The formyl group in vanillin projects from its aromatic ring.','Identify the aldehyde evidence on the ferry parcel.'),
  leaf('ketones','Ketones',C,['functional-groups'],'CH₃–C(=O)–CH₃',
    'A ketone has a carbonyl carbon bonded to two carbon groups. Its position distinguishes it from an aldehyde.','Propanone has a methyl group on each side of its carbonyl.','Compare a carbonyl plate with the vanillin reference.'),
  leaf('carboxylic-acids','Carboxylic acids',C,['functional-groups'],'CH₃–C(=O)–OH',
    'In a carboxyl group, one carbon bears both the carbonyl oxygen and OH. Read these atoms as one functional group.','Ethanoic acid provides the acid-derived part of ethyl ethanoate.','Choose the acid that supplies the two-carbon acyl fragment.'),
  leaf('esters','Esters',C,['functional-groups'],'R–C(=O)–O–R′',
    'In a carboxylic ester, a carbonyl carbon bonds to an oxygen that also bonds to another carbon.','Ethyl ethanoate contains a C(=O)–O–CH₂ linkage.','Look for the ester linkage when assigning a product identity.'),
  leaf('amines','Amines',C,['functional-groups'],'CH₃–NH₂',
    'Amines are derived from ammonia by replacing one or more hydrogens with carbon groups. The nitrogen is not directly attached to a carbonyl carbon.','Methylamine has one carbon group attached to nitrogen.','Inspect the neighbour of nitrogen on a manuscript plate.'),
  leaf('amides','Amides',C,['functional-groups'],'CH₃–C(=O)–NH₂',
    'In a carboxamide a nitrogen bonds directly to the carbonyl carbon. This connection changes how the nitrogen behaves.','Ethanamide differs from ethylamine by the carbonyl beside its nitrogen.','Distinguish an amide linkage from a free amine in a structural record.'),

  leaf('polarity','Molecular polarity',P,['structural-formulas'],'Hᵟ⁺–Oᵟ⁻–Hᵟ⁺',
    'Unequal electron sharing makes bond dipoles. Their directions and molecular geometry determine the net molecular dipole.','The bent shape of water means its O–H bond dipoles reinforce each other.','Predict which parts of a specimen can interact strongly with water.'),
  leaf('intermolecular-forces','Intermolecular interactions',P,['polarity'],'O–H ··· O',
    'Dispersion acts between all molecules. Polar groups can add other attractions, and suitable O–H groups can donate hydrogen bonds.','Ethanol can both donate and accept a hydrogen bond. An ester can accept one from water.','Explain why compounds with similar sizes can behave differently.'),
  leaf('solubility','Solubility',P,['polarity'],'ester-rich layer  /  water-rich layer',
    'At a given temperature a liquid can dissolve only a limited amount of some substances. Two liquid phases can each contain some of the other component.','Water mixes completely with ethanol. Some proportions of ethyl ethanoate and water form two layers.','Use the two-phase reference and identify the richer fraction.'),
  leaf('volatility','Volatility',P,['intermolecular-forces'],'liquid ⇌ vapour',
    'Volatility describes the tendency to enter the gas phase. Compare substances at the same temperature.','Ethyl ethanoate has appreciable vapour pressure at room temperature.','Use the bench ventilation check even with a visibly clear liquid.'),
  leaf('structure-properties','Structure and properties',P,['intermolecular-forces','functional-groups'],'hydrocarbon chain  ·  polar end',
    'Size, shape and functional groups together influence properties. One group seldom determines the behaviour of a whole molecule.','Linalool has an alcohol group but also a large hydrocarbon region. Its water solubility is limited.','Compare the lavender constituent with ethanol before predicting its distribution.'),

  leaf('addition','Addition',T,['alkenes'],'C=C → C–C',
    'In addition across a double bond its bond order decreases and new bonds form to both carbons.','The carbon skeleton of ethene is retained in conversion to ethane by addition of hydrogen.','Track the two carbons across a pathway drawing.'),
  leaf('substitution','Substitution',T,['functional-groups'],'R–X → R–Y',
    'A substitution replaces one atom or group with another at a reaction centre. The other atoms still have to be accounted for.','On a structural plate, replacing Cl with OH converts a chloroethyl skeleton into an alcohol skeleton.','Identify which bond changes in the archive’s paired structures.'),
  leaf('oxidation','Organic oxidation',T,['alcohols'],'CH₃CH₂OH → CH₃CHO',
    'An increase in the oxidation state of a carbon often accompanies more bonds to oxygen or fewer to hydrogen.','The alcohol-bearing carbon of ethanol is more oxidized in ethanal.','Trace the carbon carrying OH and compare its bonds in the product drawing.'),
  leaf('reduction','Organic reduction',T,['functional-groups'],'CH₃CHO → CH₃CH₂OH',
    'A decrease in a carbon’s oxidation state can accompany gaining bonds to hydrogen or losing bonds to oxygen.','The aldehyde carbon in ethanal is reduced on conversion to the alcohol ethanol.','Trace the same carbon before and after a transformation.'),
  leaf('esterification','Esterification',T,['alcohols','carboxylic-acids','esters'],'acid + alcohol ⇌ ester + water',
    'In this reversible model one acid and one alcohol exchange bonds to form an ester and water. Some reactant remains at equilibrium.','Ethanoic acid and ethanol form ethyl ethanoate and water in equal molar amounts.','Plan a batch, compare feed proportions, and record the ester signal.'),
  leaf('hydrolysis','Ester hydrolysis',T,['esters'],'ester + water ⇌ acid + alcohol',
    'In the acid-catalysed model, water participates in cleavage of an ester into an alcohol and a carboxylic acid.','Hydrolysis of ethyl ethanoate yields ethanol and ethanoic acid.','Design a return route from a retained ester sample and read the acid signal.'),
  leaf('reaction-pathways','Reaction pathways',T,['esterification','hydrolysis'],'feed → reaction mixture → fraction',
    'A pathway can include transformations that change bonds and separations that change where molecules reside. Track both identities and amounts.','Forming ethyl ethanoate changes connectivity. Decanting an ester-rich fraction preserves it.','Connect production, analysis and recovery in the commission ledger.')
].map(node => [node.id, node]))

const reactionBench = ['bench','ventilation','waste','eyewash','water','drainage']
const reactor = ['stand','flask','condenser']
export const PROCESSES = {
  esterification: {
    id: 'esterification', name: 'Prepare the perfumer’s ester', kind: 'reaction',
    goal: 'Build ethyl ethanoate from its alcohol and acid partners.',
    inputs: { ethanol: 1, 'acetic-acid': 1 }, outputs: { 'ethyl-acetate': 1, water: 1 }, target: 'ethyl-acetate',
    apparatus: reactor, mode: 'equilibrate', knowledge: ['alcohols','carboxylic-acids','esterification'], capabilities: reactionBench, modelK: 4,
    observation: 'The reference trace now includes an ester signal. Alcohol and acid signals can remain.'
  },
  hydrolysis: {
    id: 'hydrolysis', name: 'Read the ester in reverse', kind: 'reaction',
    goal: 'Recover an acid and an alcohol from the ester reference.',
    inputs: { 'ethyl-acetate': 1, water: 1 }, outputs: { 'acetic-acid': 1, ethanol: 1 }, target: 'acetic-acid',
    apparatus: reactor, mode: 'equilibrate', knowledge: ['esters','hydrolysis'], capabilities: reactionBench, modelK: 0.25,
    observation: 'An acid signal appears alongside the alcohol signal. The ester may still be present.'
  },
  separation: {
    id: 'separation', name: 'Collect an ester-rich fraction', kind: 'separation',
    goal: 'Use a two-layer model to recover an ester-rich fraction.',
    inputs: { 'ethyl-acetate': 1, water: 1 }, outputs: { 'ethyl-acetate': 1, water: 1 }, target: 'ethyl-acetate',
    apparatus: ['stand','separating-funnel','receiver'], mode: 'partition', knowledge: ['solubility'], capabilities: ['bench','ventilation','waste'],
    observation: 'The upper fraction is richer in ester. The same two molecular identities are present across the receivers.'
  }
}
