// A portion represents a field specimen, not a mole of a pure substance.
// Each entry describes one virtual separation or reaction at the workshop.
export const regrowthMs = 45000;
// Only a valid, incorrect workshop action can spoil a portion.
export const ruinChance = 0.5;
export const specimens = {
  iron: {
    site:'Magnetite cart', x:-21, z:-21.4, height:1.1, region:'Northmill Mine',
    name:'Magnetite ore', product:'Magnetite concentrate', price:4,
    clue:'Black grains cling to the iron clasp of your bag. Pale quartz grains fall back into the cart.',
    question:'How can you separate the Fe₃O₄ grains from quartz without dissolving either mineral?',
    choices:['Wash with water','Pass a magnet over the grains','Filter the dry mixture'], answer:1,
    mistakes:[
      'Water leaves both minerals undissolved. The quartz stays mixed with the magnetite.',
      null,
      'A filter sorts grains by size. These grains are too similar in size to separate that way.'
    ],
    observation:'The magnet lifts the magnetite. Most of the quartz stays behind, leaving a richer ore concentrate.'
  },
  chalk: {
    site:'Limestone seam', x:-24, z:-16, height:.76, region:'Northmill Mine',
    name:'Limestone chip', product:'Calcium ethanoate solution', price:7, reagent:'acetic-acid', quantity:2,
    clue:'A chalky white vein cuts through the rock. A small test portion contains 1 mmol of calcium carbonate.',
    question:'How can you turn calcium carbonate into a solution of calcium ethanoate?',
    choices:['Grind the dry chip','Stir the chip into water','Add ethanoic acid'], answer:2,
    mistakes:[
      'Grinding makes smaller pieces of calcium carbonate. The compound stays the same.',
      'Very little calcium carbonate dissolves in water, and water supplies no ethanoate ions.',
      null
    ],
    observation:'Carbon dioxide escapes. The calcium salt stays in solution.',
    equation:'CaCO₃ + 2 CH₃COOH → Ca(CH₃COO)₂ + CO₂ + H₂O'
  },
  salt: {
    site:'Halite crystals', x:-15, z:-21.5, height:.85, region:'Northmill Mine',
    name:'Sandy halite', product:'Recrystallised salt', price:5, reagent:'water', quantity:1,
    clue:'Cubic crystals of sodium chloride lie buried in grit. Water dissolves the crystals and leaves the sand.',
    question:'How would you recover solid NaCl from this mixture?',
    choices:['Dissolve, filter, then crystallise','Filter the dry grains','Dissolve and keep the filter residue'], answer:0,
    mistakes:[
      null,
      'The filter catches both dry solids. The salt needs to pass through in solution.',
      'The sand stays on the filter. The dissolved salt passes through with the water.'
    ],
    observation:'Sand stays on the filter. As water evaporates from the filtrate, small cubes of sodium chloride grow.'
  },
  oak: {
    site:'Oak galls', x:22, z:14, height:.6, region:'Hazelwood',
    name:'Oak galls', product:'Tannin extract', price:5, reagent:'water', quantity:1,
    clue:'Hard brown galls lie under the oak. Water draws soluble tannins out of the crushed tissue.',
    question:'After soaking the crushed galls, what should you collect to recover the dissolved tannins?',
    choices:['Keep the fibres','Collect the amber filtrate','Condense the water vapour'], answer:1,
    mistakes:[
      'The filter retains the fibres. The dissolved tannins pass through with the water.',
      null,
      'The water evaporates, leaving the tannins in the liquid below.'
    ],
    observation:'The fibres stay on the paper. The amber solution carries the tannins used by the village dyer.'
  },
  violet: {
    site:'Wild violets', x:21, z:22, height:.52, region:'Hazelwood Meadow',
    name:'Violet petals', product:'Anthocyanin indicator', price:6, reagent:'water', quantity:1,
    clue:'Violet petals colour water purple. Their anthocyanins can change colour with pH.',
    question:'Which comparison would show whether the extract works as an acid–base indicator?',
    choices:['Vary the number of petals','Compare two neutral samples','Add equal drops to buffers of different pH'], answer:2,
    mistakes:[
      'More petals can give a deeper purple even at the same pH. This tests concentration.',
      'Both samples have the same pH. They cannot show how the colour changes with pH.',
      null
    ],
    observation:'The acidic test turns pink while the neutral one stays violet. You keep the unused extract as a qualitative indicator.'
  },
  mint: {
    site:'Meadow mint', x:14, z:22, height:.67, region:'Hazelwood Meadow',
    name:'Mint sprigs', product:'Mint essential oil', price:6, reagent:'water', quantity:1,
    clue:'The scent comes from volatile compounds in the leaves. The green pigment is much less volatile.',
    question:'How can you carry the fragrant oil away from the green pigment?',
    choices:['Distil with steam','Sieve the leaves','Filter a solution of both'], answer:0,
    mistakes:[
      null,
      'A sieve catches large pieces of leaf. It cannot separate the oil from pigment in the liquid.',
      'Both dissolved substances pass through the filter. The oil and pigment stay together.'
    ],
    observation:'Steam carries volatile compounds into the condenser. Tiny oil droplets separate from the condensed water while the pigment stays behind.'
  }
};
export const sampleId = id => 'sample-'+id;
export const productId = id => 'extract-'+id;
export const fieldItems = Object.entries(specimens).flatMap(([id,entry])=>[
  [sampleId(id), {id:sampleId(id),name:entry.name,kind:'specimen',unit:'portion',description:entry.clue}],
  [productId(id), {id:productId(id),name:entry.product,kind:'preparation',unit:'portion',description:entry.observation}]
]);
export const fieldPrices = Object.fromEntries(Object.entries(specimens).map(([id,entry])=>[productId(id),entry.price]));
