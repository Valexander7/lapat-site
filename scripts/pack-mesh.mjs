// Run: git show 5d35efd:src/samples/pitik/mesh.json | node scripts/pack-mesh.mjs > src/samples/pitik/mesh-2.json
// Turns the base64 export (int16 xyz + int8 normal per vertex, uint16 indices) into the columns read by mesh.mjs.
import { readFileSync } from 'node:fs';

const columns = (rows, read) =>
  [0, 1, 2].map(k => Array.from({ length: rows }, (_, i) => read(i, k) - (i ? read(i - 1, k) : 0)));
const parts = JSON.parse(readFileSync(0)).map(([group, id, vertices, indices]) => {
  const v = Buffer.from(vertices, 'base64'),
    ix = Buffer.from(indices, 'base64');
  return [
    group,
    id,
    columns(v.length / 9, (i, k) => v.readInt16LE(9 * i + 2 * k)),
    columns(v.length / 9, (i, k) => v.readInt8(9 * i + 6 + k)),
    columns(ix.length / 6, (i, k) => ix.readUInt16LE(6 * i + 2 * k))
  ];
});
process.stdout.write(JSON.stringify(parts));
