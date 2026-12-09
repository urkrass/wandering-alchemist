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
