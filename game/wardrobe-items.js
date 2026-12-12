const catalogue = import.meta.glob('./wardrobe-art/items/*.webp', {
  eager: true,
  query: '?url',
  import: 'default'
});

export function getWardrobeItem(id, outfit = {}) {
  let plate = id;
  if ((id === 'field' || id === 'cap') && ['madder', 'lichen'].includes(outfit.coat)) {
    plate = `${id}-${outfit.coat}`;
  }
  if (id === 'bare' && ['archivist', 'boatwright'].includes(outfit.character)) {
    plate = `bare-${outfit.character}`;
  }
  return catalogue[`./wardrobe-art/items/${plate}.webp`];
}

export const choices={
  wayfarer:['Wayfarer','A former ribbon merchant with a nose for citrus.'],
  archivist:['Archivist','A keeper of ledgers, searching for a missing fragrance.'],
  boatwright:['Boatwright','A river hand who knows each timber by its scent.'],
  petrol:['Petrol','Deep teal wool with a leather toggle.'],madder:['Madder','Rust-red wool with a rolled edge.'],lichen:['Lichen','Olive wool with a standing collar.'],
  field:['Field hat','A soft felt brim with a leaf in the band.'],cap:['Work cap','Dyed wool and a short leather peak.'],bare:['Bareheaded','Leave your traveller’s hair uncovered.'],
  vials:['Sample case','Three stoppered vials in a leather satchel.'],folio:['Field book','A leather-bound notebook worn at the hip.'],roll:['Map roll','A canvas-wrapped survey map carried on the back.']
};
