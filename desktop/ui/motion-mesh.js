// Time is stored in authored 120 Hz ticks. Use the same pose for both coats.
// Keys contain tick, a, b, c, d, x, y. Mesh points are weighted joint-local coordinates.
function sample(keys, tick, out, offset, count) {
  let lo = 0, hi = keys.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >>> 1;
    if (keys[mid][0] <= tick) lo = mid;
    else hi = mid;
  }
  const a = keys[lo], b = keys[hi];
  const w = a === b ? 0 : Math.min(1, Math.max(0, (tick - a[0]) / (b[0] - a[0])));
  for (let i = 1; i <= count; i++) out[offset++] = a[i] + (b[i] - a[i]) * w;
}

function ease(a, b, x) {
  const w = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return w * w * (3 - 2 * w);
}

// The body narrows below the hip. Open up the arch above each hind foot
// about its planted sole, even when the two coats have different outlines.
function pose(shape, joints, xy, lift, scale) {
  const { bind, depth, type } = shape;
  for (let i = 0, n = 0; i < bind.length; n++) {
    let count = bind[i++], x = 0, y = 0;
    while (count--) {
      const j = bind[i++] * 6, u = bind[i++], v = bind[i++], w = bind[i++];
      x += w * (joints[j] * u + joints[j + 1] * v + joints[j + 4]);
      y += w * (joints[j + 2] * u + joints[j + 3] * v + joints[j + 5]);
    }
    if (type && lift) {
      const a = Math.abs(x), t = depth[n];
      if (type === "chest") {
        const base = ease(.59, .96, t);
        const arch = 3.2 + 10.9 * Math.exp(-(((a - 62) / 24) ** 2)) - .8 * ease(73, 110, a);
        x -= Math.sign(x) * lift * ease(45, 121, a) * (6.6 * ease(.43, .87, t) + 6.3 * base);
        y += lift * base * arch;
      } else {
        const inner = 1 - ease(16, 56, a);
        y += lift * (.232 + .11 * inner) * y;
        x += Math.sign(x) * lift * inner * 8.5 * t;
      }
    }
    xy[2 * n] = x * scale;
    xy[2 * n + 1] = y * scale;
  }
}

export function meshPlayer({ shapes, moves, fps, scale, hooks = {} }, extension) {
  const pieces = shapes.map(shape => ({
    ...shape, image: shape.sheet ? extension : undefined, xy: new Float32Array(shape.uv.length), uv: new Float32Array(shape.uv),
    tri: new Uint16Array(shape.tri), opacity: 1,
  }));
  const last = Math.max(...Object.values(moves).flatMap(m => m.joints.map(([id]) => id)));
  const joints = new Float32Array((last + 1) * 6), value = [1];
  const layers = [], target = new Float32Array(6);
  return (name, dressed, seconds, settle, cap = false) => {
    const clip = moves[name];
    const t = Math.max(0, Math.min(clip.seconds, seconds));
    const tick = t * fps + 1e-7;
    const light = ease(.19, .47, Math.min(t, clip.seconds - t));
    for (const [id, keys] of clip.joints) {
      const j = id * 6;
      sample(keys, tick, joints, j, 6);
      if (settle) {
        // Only blend nearby contacts of the same clip, never two face drawings.
        sample(keys, settle.time * fps, target, 0, 6);
        for (let k = 0; k < 6; k++) joints[j + k] += (target[k] - joints[j + k]) * settle.weight;
      }
    }
    layers.length = 0;
    // The two painted bed poses share the same joints and lids. Their cap
    // replaces just the patch containing the folded ears, never a whole frame.
    const slots = dressed ? clip.bunnyhoodie : cap && clip.beehat ? clip.beehat : clip.bare;
    for (const [id, start, end, opacity] of slots) {
      if (tick < start || tick >= end) continue;
      const mesh = pieces[id];
      if (opacity) sample(opacity, tick, value, 0, 1);
      mesh.opacity = opacity ? value[0] : 1;
      pose(mesh, joints, mesh.xy, light, scale);
      layers.push(mesh);
    }
    const points = {};
    for (const [key, id] of Object.entries(hooks)) {
      const j = 6 * id;
      points[key] = { x: joints[j + 4] * scale, y: joints[j + 5] * scale,
        angle: Math.atan2(joints[j + 2], joints[j]), zoom: Math.hypot(joints[j], joints[j + 2]) };
    }
    return { layers, light, hooks: points };
  };
}
