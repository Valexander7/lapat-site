// Each part is [group, material, positions, normals, indices]. The last three hold three columns
// (x, y, z or the corners of each triangle) of whole numbers, stored as steps from the row before.
const join = (columns, Type, scale) => {
  const out = new Type(3 * columns[0].length);
  columns.forEach((steps, k) => {
    let value = 0;
    steps.forEach((step, i) => {
      value += step;
      out[3 * i + k] = value / scale;
    });
  });
  return out;
};
export const unpack = ([group, id, positions, normals, indices]) => ({
  group,
  id,
  pos: join(positions, Float32Array, 1e4),
  norm: join(normals, Float32Array, 127),
  index: join(indices, Uint16Array, 1)
});
