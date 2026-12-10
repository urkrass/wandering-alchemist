import { createHmac, randomUUID } from 'node:crypto';
import { remapAlchemyActor, restoreAlchemy } from '../shared/alchemy.js';
import { equalSecret } from './policy.js';

const format = 'wandering-alchemist/room-laboratory';
export const maxArchiveBytes = 192 * 1024;

function signature(payload, secret) {
  return createHmac('sha256', secret).update(format + '/v1\0').update(payload).digest('base64url');
}

// A manuscript can be carried between class sessions even when the free host
// loses its filesystem. The signature covers role, lab identity and all contents.
function seal(data, secret) {
  const payload = JSON.stringify(data);
  const book = {format, version:1, payload, seal:signature(payload, secret)};
  if (Buffer.byteLength(JSON.stringify(book)) > maxArchiveBytes - 2048) {
    throw Error('The workshop is too large for a portable checkpoint.');
  }
  return book;
}

function openBook(book, secret) {
  if (book?.format !== format || book.version !== 1 || typeof book.payload !== 'string'
    || !equalSecret(book.seal, signature(book.payload, secret))) {
    throw Error('Choose a sealed room journal or personal pass from this classroom service.');
  }
  return JSON.parse(book.payload);
}

export class LabCheckpoints {
  constructor() {
    this.labId = randomUUID();
    this.touched = false;
    // When a seat is restored its personal pass continues to refer to the
    // original anonymous identity. The room reducer itself uses current seat IDs.
    this.identities = new Map();
  }

  export(room, id, secret) {
    const identity = this.identities.get(id) || id;
    if (id !== room.data.host) {
      return seal({role:'member', labId:this.labId, identity}, secret);
    }
    const players = new Set([...Object.keys(room.alchemy.players), ...Object.keys(room.data.players)]);
    const roster = [...players].map(seat => [this.identities.get(seat) || seat, seat]);
    return seal({role:'keeper', labId:this.labId, identity, roster, state:room.alchemy}, secret);
  }

  import(room, id, book, secret) {
    const data = openBook(book, secret);
    if (data.role === 'keeper') {
      if (room.data.host !== id) throw Error('Only the room keeper can restore the shared workshop.');
      if (this.touched) throw Error('Create a fresh room to open this shared workshop.');
      const state = restoreAlchemy(data.state);
      if (!state) throw Error('This workshop uses an unsupported laboratory schema.');
      const previousSeat = data.roster.find(([identity]) => identity === data.identity)?.[1];
      if (!previousSeat) throw Error('The journal is missing its room keeper.');
      room.alchemy = remapAlchemyActor(state, previousSeat, id);
      this.labId = data.labId;
      this.identities = new Map(data.roster.map(([identity, seat]) => [seat, identity]));
      this.identities.delete(previousSeat);
      this.identities.set(id, data.identity);
    } else {
      if (data.role !== 'member' || this.labId !== data.labId) {
        throw Error('Join the restored workshop that issued this personal pass.');
      }
      if (Object.hasOwn(room.alchemy.players, id) || this.identities.has(id)) {
        throw Error('Use your pass before studying or working in the restored room.');
      }
      const previousSeat = [...this.identities].find(([, identity]) => identity === data.identity)?.[0];
      if (!previousSeat || room.data.players[previousSeat]) {
        throw Error('This pass has no available place in the restored workshop.');
      }
      room.alchemy = remapAlchemyActor(room.alchemy, previousSeat, id);
      this.identities.delete(previousSeat);
      this.identities.set(id, data.identity);
    }
    this.touched = true;
    room.labChanged();
  }
}
