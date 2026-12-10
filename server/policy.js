import { createHash, randomInt, timingSafeEqual } from 'node:crypto';

export const limits = Object.freeze({
  rooms: 16, sockets: 64, players: 4, keys: 32,
  idleMs: 15 * 60_000, lifetimeMs: 90 * 60_000, graceSeconds: 30,
});
export const templates = {
  exploration: ['claim', 'set'],
  puzzle: ['claim', 'set', 'toggle'],
  turns: ['claim', 'set', 'turn'],
  scores: ['score', 'claim'],
  sandbox: ['claim', 'set', 'toggle'],
  rpg: ['chapter', 'appearance', 'combat', 'alchemy'],
};
export const roomIndex = new Map();
export const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value) && !ArrayBuffer.isView(value);
const reserved = new Set(['constructor', 'prototype', 'tostring', 'valueof']);
export const isKey = value => typeof value === 'string' && /^[a-z][a-z0-9_-]{0,23}$/.test(value) && !reserved.has(value);
export const isNumber = (value, max) => Number.isFinite(value) && Math.abs(value) <= max;
export const isValue = value => typeof value === 'boolean' || isNumber(value, 10000) || isKey(value);
export const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const randomCode = (length = 6) => Array.from({length}, () => alphabet[randomInt(alphabet.length)]).join('');
export function equalSecret(actual, expected) {
  if (typeof actual !== 'string' || !expected || actual.length > 512) return false;
  const digest = str => createHash('sha256').update(str).digest();
  return timingSafeEqual(digest(actual), digest(expected));
}
export function gameTemplateValid(game, template) {
  return typeof game === 'string' && /^[a-z][a-z0-9-]{1,39}$/.test(game)
    && typeof template === 'string' && Object.hasOwn(templates, template) && ((game === 'wandering-alchemist') === (template === 'rpg'));
}
export class Budget {
  constructor(capacity, interval) {
    this.capacity = capacity;
    this.interval = interval;
    this.entries = new Map();
  }
  take(key, now = Date.now()) {
    let item = this.entries.get(key);
    if (!item || item.expires <= now) {
      if (this.entries.size >= 2048) {
        for (const [id, entry] of this.entries) if (entry.expires <= now) this.entries.delete(id);
        if (this.entries.size >= 2048 && !this.entries.has(key)) return false;
      }
      item = {left: this.capacity, expires: now + this.interval};
      this.entries.set(key, item);
    }
    if (item.left <= 0) return false;
    item.left--;
    return true;
  }
}
