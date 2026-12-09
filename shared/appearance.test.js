import test from 'node:test';
import assert from 'node:assert/strict';
import {APPEARANCE_OPTIONS, DEFAULT_APPEARANCE, isValidAppearance, normalizeAppearance} from './appearance.js';

test('old or partial saves resolve to complete wardrobe selections', () => {
  assert.deepEqual(normalizeAppearance(null), DEFAULT_APPEARANCE);
  assert.deepEqual(normalizeAppearance({kit:'folio', hat:'unknown'}), {...DEFAULT_APPEARANCE, kit:'folio'});
  assert.deepEqual(normalizeAppearance({coat:'', character:9, extra:'x'}), DEFAULT_APPEARANCE);
});

test('network selections require exactly four enumerated wardrobe IDs', () => {
  for (const character of APPEARANCE_OPTIONS.character)
    for (const coat of APPEARANCE_OPTIONS.coat)
      for (const hat of APPEARANCE_OPTIONS.hat)
        for (const kit of APPEARANCE_OPTIONS.kit) assert.ok(isValidAppearance({character,coat,hat,kit}));
  for (const bad of [null, [], {}, {kit:'vials'}, {...DEFAULT_APPEARANCE,slot:1},
    {...DEFAULT_APPEARANCE,coat:'unknown'}, {...DEFAULT_APPEARANCE,hat:{}}]) {
    assert.equal(isValidAppearance(bad),false);
  }
});
