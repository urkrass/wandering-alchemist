import meshUrl from './spring-geometry.bin.gz?url';

export { default as springTitleUrl } from './spring-title.png?url';

const staticNames = [
  'town', 'shop', 'revealShop', 'sign', 'river', 'veiledActor',
  'standingLimbs', 'lid', 'bottle',
];
const gaitFrames = 64;
const trailFrames = 32;
const packedStride = 16;

async function unpackMeshResponse(response) {
  if (!response.ok) throw Error(`Opening geometry failed to load (HTTP ${response.status}).`);
  const body = await response.arrayBuffer();
  const bytes = new Uint8Array(body);
  // Some static hosts decompress gzip assets in transit.
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return body;
  const stream = new Response(body).body.pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}

function decodeMeshPack(body) {
  const view = new DataView(body);
  const expected = staticNames.length + gaitFrames + trailFrames;
  if (view.byteLength < 8 || view.getUint32(0) !== 0x53505231 || view.getUint32(4, true) !== expected) {
    throw Error('Invalid opening geometry header.');
  }
  let offset = 8;
  const records = [];
  for (let mesh = 0; mesh < expected; mesh++) {
    if (offset + 4 > view.byteLength) throw Error('Opening geometry record is missing.');
    const vertices = view.getUint32(offset, true);
    offset += 4;
    if (vertices % 3 !== 0 || offset + vertices * packedStride > view.byteLength) {
      throw Error('Invalid opening geometry record.');
    }
    const unpacked = new Float32Array(vertices * 12);
    for (let vertex = 0, output = 0; vertex < vertices; vertex++, output += 12, offset += packedStride) {
      unpacked[output] = view.getInt16(offset, true) / 1024;
      unpacked[output + 1] = view.getInt16(offset + 2, true) / 1024;
      unpacked[output + 2] = view.getInt16(offset + 4, true) / 1024;
      unpacked[output + 3] = view.getInt8(offset + 6) / 127;
      unpacked[output + 4] = view.getInt8(offset + 7) / 127;
      unpacked[output + 5] = view.getInt8(offset + 8) / 127;
      unpacked[output + 6] = view.getUint8(offset + 9) / 255;
      unpacked[output + 7] = view.getUint8(offset + 10) / 255;
      unpacked[output + 8] = view.getUint8(offset + 11) / 255;
      unpacked[output + 9] = view.getUint8(offset + 12);
      unpacked[output + 10] = view.getUint8(offset + 13) / 255;
      unpacked[output + 11] = view.getUint8(offset + 14) / 255;
    }
    records.push(unpacked);
  }
  if (offset !== view.byteLength) throw Error('Unexpected data after the opening geometry.');
  const geometry = Object.fromEntries(staticNames.map((name, index) => [name, records[index]]));
  geometry.actor = geometry.veiledActor;
  geometry.gait = records.slice(staticNames.length, staticNames.length + gaitFrames);
  geometry.trail = records.slice(staticNames.length + gaitFrames);
  return geometry;
}

export async function loadSpringGeometry(signal) {
  const response = await fetch(meshUrl, { signal });
  const data = await unpackMeshResponse(response);
  signal?.throwIfAborted();
  return decodeMeshPack(data);
}
