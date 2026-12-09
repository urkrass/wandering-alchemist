const catalogue = import.meta.glob('./wardrobe-art/items/*.webp', {
  eager: true,
  query: '?url',
  import: 'default'
});

export function getWardrobeItem(id) {
  return catalogue[`./wardrobe-art/items/${id}.webp`];
}
