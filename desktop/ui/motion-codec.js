// Format 1 keeps each authored decimal exactly. Quantized integer columns store
// second differences, so steady movement and constant transforms cost one byte.
// Packing in an ES module keeps offline hot UI compatible with old shell MIME types.
export function decodeMotion(book, packed) {
  const bytes = atob(packed);
  let p = 0;
  function integer() {
    let n = 0, scale = 1, b;
    do {
      b = bytes.charCodeAt(p++);
      if (!(b >= 0) || scale > 2 ** 49) throw new Error("Invalid motion stream");
      n += (b & 127) * scale;
      scale *= 128;
    } while (b & 128);
    return n % 2 ? -(n + 1) / 2 : n / 2;
  }
  if (integer() !== 1) throw new Error("Unknown motion format");
  const pool = [];
  function column(divisor) {
    const size = integer();
    if (size < 0) return pool[~size];
    const values = new Array(size);
    let last = 0, delta = 0;
    for (let i = 0; i < size; i++) {
      delta += integer();
      last += delta;
      values[i] = last / divisor;
    }
    pool.push(values);
    return values;
  }
  for (const shape of book.shapes) {
    const counts = column(1), bones = column(1), u = column(1e4), v = column(1e4), weights = column(1e6);
    const bind = [];
    let n = 0;
    for (const count of counts) {
      bind.push(count);
      for (let k = 0; k < count; k++, n++) bind.push(bones[n], u[n], v[n], weights[n]);
    }
    shape.bind = bind;
    shape.uv = column(1e7);
    shape.tri = column(1);
    if (shape.type) shape.depth = column(1e5);
  }
  function curve(scales) {
    const cols = scales.map(column);
    return cols[0].map((_, i) => cols.map(values => values[i]));
  }
  for (const clip of Object.values(book.moves)) {
    clip.joints = clip.joints.map(id => [id, curve([1e5, 1e6, 1e6, 1e6, 1e6, 1e4, 1e4])]);
    for (const skin of [clip.bare, clip.bunnyhoodie, clip.beehat].filter(Boolean)) {
      for (const slot of skin) if (slot[3]) slot[3] = curve([1e5, 1e4]);
    }
  }
  if (p !== bytes.length) throw new Error("Trailing motion data");
  return book;
}
