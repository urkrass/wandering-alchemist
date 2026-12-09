import { Client } from "colyseus.js";
import { isValidAppearance } from "../../shared/appearance.js";

export const VERSION = "1.1.0";
const ROOM_CODE = /^[A-HJ-NP-Z2-9]{6}$/;
const TEMPLATES = new Set(["exploration", "puzzle", "turns", "scores", "sandbox", "rpg"]);
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function serviceOrigin(endpoint) {
  let address;
  try { address = new URL(endpoint); } catch { throw Error("The school server address is missing or invalid."); }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(address.hostname);
  if ((address.protocol !== "https:" && !(local && address.protocol === "http:")) ||
      address.username || address.password || address.search || address.hash || address.pathname !== "/") {
    throw Error("Use the school's HTTPS server origin, or HTTP on localhost.");
  }
  return address.origin;
}

// Storage may be unavailable in an embedded preview. Rooms still work in memory.
function readSeat(key) {
  try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
}
function storeSeat(key, value) {
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(value));
    else sessionStorage.removeItem(key);
  } catch {}
}

export class Classroom {
  constructor({ endpoint, game, template = "exploration" }) {
    this.endpoint = serviceOrigin(endpoint);
    if (!/^[a-z][a-z0-9-]{1,39}$/.test(game)) throw Error("Use a lowercase game ID of 2–40 characters.");
    if (!TEMPLATES.has(template)) throw Error("Choose a supported room template.");
    this.game = game;
    this.template = template;
    this.client = new Client(this.endpoint);
    this.seatKey = ["classroom.v1", this.endpoint, game, template].join("|");
  }

  async request(route, fields, timeout = 75000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(this.endpoint + route, {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "omit",
        body: JSON.stringify(fields), signal: controller.signal
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw Error(result.error || result.message || "The room request could not be completed.");
      return result;
    } catch (error) {
      if (error.name === "AbortError" || error instanceof TypeError)
        throw Error("The school server did not answer. It may be waking up. Try again in a moment.");
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }
  async reserve(route, fields) {
    const result = await this.request(route, { game: this.game, ...fields });
    const room = await this.client.consumeSeatReservation(result.reservation);
    return new Session(this, room, result.code);
  }
  async restore(token, timeout = 12000) {
    const [roomId, reconnectionToken] = token.split(":");
    const route = "/matchmake/reconnect/" + encodeURIComponent(roomId);
    // The transport's default XHR reconnect includes cookies. Private classroom
    // sessions use only their seat token, including across separate site origins.
    const reservation = await this.request(route, { reconnectionToken }, timeout);
    return this.client.consumeSeatReservation({ ...reservation, reconnectionToken });
  }
  create(accessCode) { return this.reserve("/api/rooms", { template: this.template, accessCode }); }
  join(code) {
    code = String(code).trim().toUpperCase();
    if (!ROOM_CODE.test(code)) return Promise.reject(Error("Enter the six characters on your classmate's screen."));
    return this.reserve("/api/join", { code });
  }
  async recoverSeat(token, cancelled = () => false) {
    // A just-reloaded tab can reach the server before its old socket closes.
    // Keep trying inside the 30-second seat grace, with time for WAN requests.
    const deadline = performance.now() + 28500;
    for (const delay of [0, 500, 1200, 2400, 4000, 5000, 6000]) {
      if (delay) await wait(delay);
      const remaining = deadline - performance.now();
      if (remaining <= 0 || cancelled()) break;
      try { return await this.restore(token, Math.min(12000, remaining)); } catch {}
    }
    return null;
  }
  async resume() {
    const seat = readSeat(this.seatKey);
    if (!seat?.token || !ROOM_CODE.test(seat.code)) return null;
    const room = await this.recoverSeat(seat.token);
    if (room) return new Session(this, room, seat.code);
    if (readSeat(this.seatKey)?.token === seat.token) storeSeat(this.seatKey, null);
    return null;
  }
}

class Session {
  constructor(school, room, code) {
    this.school = school;
    this.code = code;
    this.state = null;
    this.listeners = new Map();
    this.pendingMovement = null;
    this.movementTimer = null;
    this.lastMove = -Infinity;
    this.sequence = crypto.getRandomValues(new Uint32Array(1))[0];
    this.ended = false;
    this.attach(room);
  }
  on(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(listener);
    if (type === "state" && this.state) listener(this.state);
    if (type === "status") listener(this.status, this.reason);
    return () => this.listeners.get(type)?.delete(listener);
  }
  emit(type, ...arguments_) {
    for (const listener of this.listeners.get(type) || []) listener(...arguments_);
  }
  change(status, reason = "") {
    this.status = status;
    this.reason = reason;
    this.emit("status", status, reason);
  }
  forget() {
    if (readSeat(this.school.seatKey)?.token === this.token) storeSeat(this.school.seatKey, null);
  }
  attach(room) {
    this.room = room;
    this.id = room.sessionId;
    this.token = room.reconnectionToken;
    this.lastMove = -Infinity;
    storeSeat(this.school.seatKey, { token: this.token, code: this.code });
    room.onMessage("state", state => {
      if (this.ended || this.room !== room) return;
      this.state = state;
      this.emit("state", state);
    });
    for (const type of ["event", "notice", "pong", "correction"]) room.onMessage(type, data => {
      if (this.ended || this.room !== room) return;
      if (type === "notice" && typeof data?.message === "string" &&
          /closed|expired|restarting/i.test(data.message)) this.closeNotice = data.message;
      this.emit(type, data);
    });
    room.onLeave((code, reason) => {
      if (this.ended || this.room !== room) return;
      this.dropMovement();
      if (code === 1000 || code >= 4000) {
        this.ended = true;
        this.forget();
        this.change("closed", reason || this.closeNotice || "The room closed.");
      } else {
        this.recover(reason);
      }
    });
    this.change("connected");
    room.send("sync", {});
  }
  async recover(reason) {
    this.change("reconnecting", reason || "Rejoining your room…");
    const room = await this.school.recoverSeat(this.token, () => this.ended);
    if (this.ended) {
      if (room) await room.leave().catch(() => {});
      return;
    }
    if (room) {
      this.attach(room);
      return;
    }
    this.ended = true;
    this.forget();
    this.change("disconnected", "The connection expired. Ask for the current room code.");
  }
  send(type, data) {
    if (this.ended || this.status !== "connected") return false;
    this.room.send(type, data);
    return true;
  }
  move({ x, z, facing = 0, animation = "walk" }) {
    if (this.status !== "connected" || ![x, z, facing].every(Number.isFinite)) return false;
    this.pendingMovement = { x, z, facing, animation };
    if (this.movementTimer !== null) return true;
    const flush = () => {
      const latest = this.pendingMovement;
      this.dropMovement();
      this.lastMove = performance.now();
      if (latest) this.send("move", latest);
    };
    const delay = 100 - (performance.now() - this.lastMove);
    if (delay <= 0) flush();
    else this.movementTimer = setTimeout(flush, delay);
    return true;
  }
  dropMovement() {
    clearTimeout(this.movementTimer);
    this.movementTimer = null;
    this.pendingMovement = null;
  }
  act(type, fields = {}) {
    const requestId = Number.isSafeInteger(fields.requestId) ? fields.requestId : ++this.sequence;
    return this.send("act", { ...fields, type, requestId });
  }
  claim(key) { return this.act("claim", { key }); }
  set(key, value) { return this.act("set", { key, value }); }
  toggle(key) { return this.act("toggle", { key }); }
  score() { return this.act("score", { delta: 1 }); }
  endTurn() { return this.act("turn"); }
  chapter(action) { return this.act("chapter", { action }); }
  setAppearance(appearance) {
    if (!this.state?.players?.[this.id]?.appearance || !isValidAppearance(appearance)) return false;
    return this.act("appearance", { appearance });
  }
  reset() { return this.act("reset"); }
  close() { return this.act("close"); }
  async leave() {
    if (this.ended) return;
    const open = this.status === "connected";
    this.ended = true;
    this.forget();
    this.dropMovement();
    this.change("closed", "You left the room.");
    if (open) await this.room.leave().catch(() => {});
    this.listeners.clear();
  }
}
