// The complete wardrobe is shipped with the game. Room messages use these IDs.
export const APPEARANCE_OPTIONS = Object.freeze({
  character: Object.freeze(['wayfarer', 'archivist', 'boatwright']),
  coat: Object.freeze(['petrol', 'madder', 'lichen']),
  hat: Object.freeze(['field', 'cap', 'bare']),
  kit: Object.freeze(['vials', 'folio', 'roll']),
});

export const DEFAULT_APPEARANCE = Object.freeze({
  character: 'wayfarer',
  coat: 'petrol',
  hat: 'field',
  kit: 'vials',
});

const fields = Object.keys(DEFAULT_APPEARANCE);

// Offline saves and older clients may provide only part of an outfit.
export function normalizeAppearance(value) {
  const appearance = {...DEFAULT_APPEARANCE};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return appearance;
  for (const field of fields) {
    if (Object.hasOwn(value, field) && APPEARANCE_OPTIONS[field].includes(value[field])) {
      appearance[field] = value[field];
    }
  }
  return appearance;
}

// On the wire a selection must be complete, fixed-size, and drawn from the wardrobe.
export function isValidAppearance(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === fields.length
    && fields.every(field => Object.hasOwn(value, field) && APPEARANCE_OPTIONS[field].includes(value[field]));
}
