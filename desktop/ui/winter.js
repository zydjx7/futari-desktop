import tiles from "./vendor/art/winter-layout.client.js";
import pins from "./winter-bind.js";

const rad = Math.PI / 180;
const clamp = x => Math.max(0, Math.min(1, x));

// Generate geometry in the same Y-up coordinate space as the authored rig.
// Deformations operate in cloth UV space, so left and right share a binding.
function cloth(image, id, tile, point, { mask, n = 1, rows = n, opacity = 1, reverse = false } = {}) {
  const [x, y, w, h] = tiles[tile];
  const xy = [], uv = [], tri = [], fade = mask ? [] : null;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) {
    const u = i / n, v = j / rows, p = point(u, v);
    xy.push(p.x, p.y);
    uv.push((x + w * (p.s ?? (reverse ? 1 - u : u))) / image.naturalWidth, (y + h * (p.t ?? v)) / image.naturalHeight);
    if (mask) fade.push(mask(p.x, p.y, u, v));
    if (i && j) {
      const k = j * (n + 1) + i, a = k - n - 1;
      tri.push(a - 1, a, k, a - 1, k, k - 1);
    }
  }
  return { slot: "wear_" + id, image, xy, uv, tri, fade, opacity };
}

// A narrow contact shadow, using the same alpha, UVs and occlusion as the
// fitted piece. No extra atlas page or per-frame texture readback.
function contact(piece, depth, shift = 0, opacity = .32) {
  return { ...piece, slot: piece.slot + "_shadow", tint: [48, 24, 16], opacity,
    xy: piece.xy.map((v, i) => i % 2 ? v - depth : v + shift) };
}

const behind = {
  front: /^(earL|earR|face|groomUpper.|reach.)$/,
  side: /^(ear_near|head|wash_ear_near|washMuzzle|wash_head)$/,
  back: /^(cheek|pom)$/,
};

// Fold-over caps use the same local forehead frame as the existing bee cap.
function capFit(f, id) {
  const { alt, face, head, offset, time } = f;
  const laid = alt === "loaf" || alt === "sploot";
  const flank = alt === "onFlank", belly = alt === "bellynap", curl = alt === "roundnap";
  const side = face === 1, back = face === 2;
  const dx = flank ? (id === "emperorcrown" ? 0 : -9) : laid ? 12 : alt === "halfRoll" ? -7 : side && !curl ? 5 : 0;
  const dy = belly ? 1 : laid ? 2 : flank ? 10 : back ? -2 : side ? -4 : -3;
  const hood = id === "reindeerhood";
  const shift = hood ? { loaf: -24, sploot: -15, roundnap: -9, bellynap: -2, halfRoll: 2 }[alt] || 0 : 0;
  const lift = hood ? { sploot: 3, halfRoll: 4, bellynap: 2, roundnap: 3 }[alt] || 0 : 0;
  const at = offset(head, dx + shift, dy + lift);
  const scale = belly ? .57 : curl ? .69 : flank ? .68 : alt === "halfRoll" ? .73 : laid ? .78 : f.plate ? .86 : 1;
  const wind = Math.sin(time * 4.5) * .025 + Math.sin(time * 2.34) * .015 + (f.pose.height || 0) * .29;
  const sign = curl ? -1 : 1;
  if (id === "santahat") {
    const width = (side ? 112 : 126) * scale, h = (side ? 62 : 68) * scale;
    return (u, v) => {
      const tail = back ? 1 - u : u, swing = wind * clamp((tail - .57) * 3.9);
      return offset(at, sign * width * (u - (back ? .61 : .394) + swing * .36),
        h * ((side ? .74 : .65) - v + swing));
    };
  }
  return otherCap(f, id, at, scale, sign, wind);
}

function neckFit(f, id, neck) {
  const { offset, alt, face, name, pose, time, nap, tuck, view } = f;
  const bell = id === "hollybell";
  const back = face === 2, side = face === 1, curl = alt === "roundnap";
  const seat = pose.seatBlend ?? Number(name === "dig_front" || name === "idle_paws");
  const rise = view === "front" ? clamp((neck.y - 78) / 56) : 0;
  let x = 0, y = 0, angle = neck.angle;
  let w = 125 - 10 * rise - 8 * seat, h = bell ? 60 : 74, origin = bell ? .28 : .32;
  if (back) {
    w = bell ? 136 : 127; h = bell ? 19 : 32; origin = .51;
  } else if (bell && side && !f.plate) {
    // When the neck descends the chest presses the charm closer to its ring.
    const low = clamp((68 - neck.y) / 18);
    x = 16 + 5 * low; y = -13 + 8 * low; angle = .10 + .28 * neck.angle;
    w = 102 - 11 * low; h = 48 - 7 * low; origin = .55;
  } else if (side) {
    x = 16; y = -12; angle = angle * .28 + .15;
    w = 108; h = bell ? 48 : 67; origin = .49;
  } else if (view === "front") {
    if (bell) {
      y = -9 - 26 * tuck;
      w = 123 - 11 * rise - 5 * seat; h = 44 - 12 * tuck; origin = .42;
    } else {
      y -= 22 * tuck; h -= 14 * tuck;
    }
    angle *= .45;
  }
  if (f.plate) {
    w *= .96; h *= .84;
    if (side) { x = 18; y = -6; angle = .21; }
    if (nap) {
      w = curl ? 80 : 67; h = (bell ? 33 : 46); origin = .4;
      angle = (curl ? .91 : -1) * nap.neckAngle * rad;
      x = curl ? -11 : 0; y = curl ? 7 : -3;
    }
    if (alt === "onFlank") { angle = 1.59; x = bell ? 10 : 4; y = -1; w = 74; h = bell ? 40 : 52; }
    if (alt === "loaf") { x = 18; y = bell ? -10 : -6; angle = .34; w = 104; h = bell ? 37 : 53; }
    if (alt === "sploot") { x = 16; y = 9; angle = .47; w = 95; h = bell ? 33 : 43; }
    if (alt === "noseLow") { x = 17; y = 11; angle = .57; }
    if (alt === "stretchLow" || alt === "stretchYawn") { x = 17; y = 6; angle = .33; }
  }
  if (f.plate && side && bell && !nap) {
    y -= alt === "noseLow" ? 0 : 7;
    h += 9;
    angle += .055;
  }
  if (alt === "stretchLow" || alt === "stretchYawn") { y -= 5; x += 6; }
  const at = { x: neck.x + x, y: neck.y + y, angle };
  const swing = bell && !back ? Math.sin(5.8 * time) * 1.1 + Math.sin(3.1 * time) * .5 : 0;
  if (bell && f.plate) { w *= .9; h *= .83; }
  return (u, v) => {
    let dx = w * (u - .5), dy = h * (origin - v);
    if (bell) {
      if (side) {
        // Round the far end into the nape and let the drop hang from its ring.
        const wrap = u ** 4;
        dx -= w * .085 * wrap;
        dy += h * (f.plate ? .16 : .40) * wrap;
      } else {
        const edge = (2 * u - 1) ** 2;
        dx *= .74 + .26 * edge;
        dy += (back ? 6 : 8) * edge * edge;
      }
      dx += swing * clamp((v - .56) / .44);
    }
    const p = offset(at, curl ? -dx : dx, dy);
    // Only the flexible bib compresses against the floor.
    if (p.y < 12) p.y = 12 * Math.exp((p.y - 12) / 12);
    return p;
  };
}

export function fitWinter(puppet, frame, f) {
  const { layers, hooks } = frame;
  const { face, view, plate, shapes, cover, insert, inFront } = f;
  const art = puppet.winter, gear = puppet.outfit;
  const mask = cover(plate, shapes);
  if (gear.includes("policevest")) vest(art, layers, f, mask);
  const neck = gear.find(id => id === "snowscarf" || id === "hollybell");
  if (neck) {
    const wrap = neckFit(f, neck, hooks.acc_neck);
    // Shorten the near strap under the badge when wearing a harness.
    const bell = neck === "hollybell";
    const coords = !bell && gear.includes("policevest") && view === "side" && !plate
      ? (u, v) => wrap(u - .17 * u * u, v) : wrap;
    const rim = (x, y, u) => clamp((.97 - u) * 7) * (face === 1 ? 1 : clamp(u * 9)) * (mask ? mask(x, y) : 1);
    const piece = cloth(art, neck, neck + face, coords, { n: mask ? 32 : bell ? 20 : 12, mask: bell ? rim : mask });
    if (bell && view === "side" && !plate && !layers.some(m => m.slot === "wash_head")) {
      // The side artwork stops at the ring. Borrow the clear red part of the
      // front band for the few millimetres that turn away under the chin.
      const ring = coords(.165, .54);
      const turn = cloth(art, "return", "hollybell0", (u, v) => ({
        x: ring.x - 18 * (1 - u), y: ring.y + 10 * (1 - u) ** 2 + 9 * (.5 - v),
        s: .23 + .22 * u, t: .26 + .07 * u + .18 * v
      }), { n: 6, mask: (x, y, u) => clamp(u * 3) });
      insert(layers, behind[view], turn);
    }
    if (bell) insert(layers, behind[view], contact(piece, 1.6));
    insert(layers, behind[view], piece);
    if (view === "side" && !plate && !layers.some(m => m.slot === "wash_head")) {
      // Wrap only the bib over the upper arm. Keep the cheek edge in front.
      const lip = (x, y) => clamp((hooks.acc_neck.y - (bell ? 9 : 4) - y) / 4);
      const bib = cloth(art, neck + "_lip", neck + face, coords, { n: 20, mask: lip });
      const arm = /^(scoop_arm_near|scoop_paw_near)$/;
      if (bell) insert(layers, arm, contact(bib, 1.6));
      insert(layers, arm, bib);
    }
  }
  const hat = gear.find(id => id === "santahat" || id === "emperorcrown" || id === "reindeerhood");
  if (hat) {
    const coords = capFit(f, hat);
    if (hat === "emperorcrown" && face !== 2) chinCord(art, layers, f, coords);
    const before = face === 2 && hat === "reindeerhood" ? /^cheek$/ : inFront;
    insert(layers, before, cloth(art, hat, hat + face, coords, { n: 22 }));
  }
}

function otherCap(f, id, at, scale, sign, wind) {
  const { offset, face, time } = f;
  const side = face === 1;
  if (id === "emperorcrown") {
    const w = (side ? 138 : 115) * scale, h = (side ? 62 : 73) * scale;
    return (u, v) => {
      const thread = side ? clamp((Math.abs(u - .5) - .30) * 13) : clamp((v - .73) * 5 + 9 * (Math.abs(u - .5) - .33));
      const lag = clamp((v - .41) / .59) * thread;
      const sway = wind + .018 * Math.sin(7 * time + 13 * u);
      return offset(at, sign * w * (u - .5 + lag * sway), h * ((f.alt === "onFlank" ? .81 : face === 2 ? .75 : side ? .71 : .68) - v));
    };
  }
  return hoodFit(f, at, scale, sign);
}


// Most of the thread lies underneath the fur. Only a short gold arc
// shows under the jaw, with a separate edge along the near temple.
function chinCord(art, layers, f, coords) {
  const { head, offset, face, insert, alt, view, plate, cover, shapes } = f;
  const w = Math.hypot(coords(1, 0).x - coords(0, 0).x, coords(1, 0).y - coords(0, 0).y);
  const sign = alt === "roundnap" ? -1 : 1;
  const point = (u, v) => {
    const edge = 2.35 * (u - .5);
    if (face) {
      const x = .145 + .18 * Math.sin(3.3 * v) - .31 * v ** 3;
      return offset(head, sign * (x * w + edge * (1 - v)), -.68 * w * v - edge * v);
    }
    const h = alt === "sploot" ? .72 : alt === "onFlank" ? .87 : .982;
    return offset(head, w * (v - .5) * .96, -w * (h - .32 * (2 * v - 1) ** 2) - edge);
  };
  const fade = cover(plate, shapes);
  const mask = (x, y) => clamp((y - 3) / 6) * (fade ? fade(x, y) : 1);
  insert(layers, behind[view], cloth(art, "cord", "cord", point, { n: 22, mask }));
}


function hoodFit(f, at, scale, sign) {
  const { offset, face, alt } = f;
  const side = face === 1, back = face === 2;
  const h = (back ? 139 : side ? 136 : alt === "sploot" ? 142 : 159) * scale;
  const w = (back ? 163 : side ? 124 : alt === "onFlank" ? 148 : 171) * scale;
  const low = alt === "sploot" || alt === "onFlank" || alt === "bellynap";
  return (u, v) => {
    const spread = side ? 1 : 1 + .29 * clamp((v - .41) * 5.7) * (1 - Math.abs(2 * u - 1));
    const x = (u - (side ? .409 : .5)) * w * spread;
    const p = offset(at, sign * x, h * ((side ? .36 : back ? .376 : .318) - v));
    if (low && p.y < 12) p.y = 12 * Math.exp((p.y - 12) / 12);
    return p;
  };
}


// Each lattice point reads the already posed vertices, after breathing,
// stretch, takeoff and seat correction. Do not sample the skeleton twice.
function surface({ path, xy }) {
  const lattice = pins[path].map(([a, b, c, u, v, dx, dy]) => {
    const component = j => xy[a+j] * (1-u-v) + xy[b+j] * u + xy[c+j] * v;
    return [component(0) + dx, component(1) + dy];
  });
  return (u, v) => {
    // Interpolate through the middle pin without a crease at the centre.
    const curve = (a, b, c, t) => b + .5 * t * (c - a + t * (a + c - 2 * b));
    const row = (k, n) => curve(lattice[k][n], lattice[k+1][n], lattice[k+2][n], 2*u - 1);
    const point = n => curve(row(0, n), row(3, n), row(6, n), 2*v - 1);
    return { x: point(0), y: point(1) };
  };
}

// One woven patch, centred between the armholes or anchored at the side seam.
// Use a rigid local frame. Cloth can shear between the two seams, type cannot.
function vestLabel(art, surface, front, flip, hide) {
  const a = front ? surface(.4, .445) : surface(.55, .325);
  const b = front ? surface(.6, .445) : surface(.948, .325);
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const scale = front ? 28 / length : Math.min(.965, 42 / length);
  const dir = b.x > a.x ? 1 : -1;
  const dx = (b.x - a.x) * scale * dir, dy = (b.y - a.y) * scale * dir;
  const center = front ? surface(.5, .445) : { x: b.x - dx * dir / 2, y: b.y - dy * dir / 2 };
  return cloth(art, "POLICE", "type", (u, v) => ({
    x: center.x + (u - .5) * dx + (v - .5) * dy * .32,
    y: center.y + (u - .5) * dy - (v - .5) * dx * .32
  }), { n: 8, mask: hide, reverse: !front && !!flip });
}

// In single-piece paintings the ears and paws are part of the torso.
// Use the same local percentage masks as the cheek. Both sides share them.
const overVest = {
  hopLoad: [[[30,28],[46,15],[58,8],[64,10],[63,17],[56,28],[48,36],[36,36]]],
  hopLand: [[[27,27],[36,16],[43,7],[48,8],[49,14],[44,25],[38,33],[31,33]]],
  noseLow: [[[22,42],[29,27],[37,19],[44,15],[48,16],[50,21],[47,29],[41,37],[34,43],[26,45]]],
  stretchLow: [[[30,48],[34,34],[44,20],[49,24],[49,37],[46,52],[38,57]]],
  stretchYawn: [[[33,40],[38,28],[45,20],[48,21],[48,29],[44,41],[39,48],[34,49]]],
  loaf: [[[37,24],[45,15],[57,8],[67,6],[74,10],[76,15],[72,21],[64,28],[55,31],[43,32]]],
  sploot: [[[31,34],[39,19],[48,11],[51,14],[49,25],[45,34],[39,41],[33,44]]],
  onFlank: [
    [[39,31],[44,31],[48,41],[49,50],[47,56],[43,54],[40,45]],
    [[42,91],[42,81],[45,76],[49,77],[50,83],[48,94],[44,95]]
  ],
  bellynap: [
    [[30,40],[34,35],[39,35],[43,40],[42,44],[37,47],[32,46]],
    [[53,48],[55,44],[60,43],[65,47],[66,52],[62,55],[56,54]]
  ],
  halfRoll: [[[27,78],[30,69],[37,70],[45,81],[45,94],[39,99],[34,92]]]
};

function vest(art, layers, f, mask) {
  const { view, alt, plate, flip, insert } = f;
  const torso = plate || layers.filter(m => pins[m.path]).sort((a, b) => b.opacity - a.opacity)[0];
  const panel = surface(torso);
  const front = view === "front", back = view === "back";
  const face = back ? 2 : front || ["bellynap", "onFlank", "halfRoll"].includes(alt) ? 0 : 1;
  const before = plate ? /^nap[LR]$/ : back ? behind.back : front
    ? /^(risingElbow.|innerShade.|earL|earR|face|groomUpper.|hangingArm.|reach.)$/
    : /^(ear_near|head|wash_upper_near|wash_ear_near|washMuzzle|wash_head)$/;
  if (torso.path === "torso_hind" || torso.path === "flex_torso_hind") {
    for (const paw of layers.filter(m => /^(front_paw_near|fringe)$/.test(m.slot))) {
      layers.splice(layers.indexOf(paw), 1);
      insert(layers, before, paw);
    }
  }
  if (overVest[alt]) mask = f.cover(plate, [f.shapes[0], ...overVest[alt]]);
  if (view === "side" && !plate) {
    // Round the join between the clipped cheek and the neck in head space.
    const jaw = f.offset(f.head, -7, -34);
    const c = Math.cos(jaw.angle), s = Math.sin(jaw.angle);
    mask = (x, y) => {
      const u = (x - jaw.x) * c + (y - jaw.y) * s;
      const v = (y - jaw.y) * c - (x - jaw.x) * s;
      return clamp((Math.hypot(.89*u, v) - 49) / 5);
    };
  }
  const hide = (x, y) => clamp((y - 1) / 3) * (mask ? mask(x, y) : 1);
  // Planted paws have a transparent shoulder blend. Cut the armhole through
  // the panel and reveal intact fur below, instead of that alpha gradient.
  const armhole = front && torso.slot === "body", wide = torso.path === "digFur";
  const radius = wide ? .326 : .30, height = wide ? .424 : .423;
  const center = v => wide ? .506 - .206 * (v - .56) : .408 - .101 * (v - .56);
  // Ease the far seam into the pile. Keep the ridge and its hardware opaque.
  const cut = (x, y, u, v) => {
    let opacity = hide(x, y);
    if (face === 1) {
      opacity *= .65 + .35 * clamp((1 - u) * 20);
      if (alt === "loaf" || alt === "stretchYawn" || torso.path === "flex_torso_hind") opacity *= clamp((u - .19) * 8);
    }
    if (alt === "halfRoll") opacity *= clamp((u - .074) * 15);
    opacity *= .65 + .35 * clamp((1 - v) * 18);
    if (!armhole) return opacity;
    const r = (Math.abs(2 * u - 1) - center(v)) / radius;
    const a = (v - .96) / height;
    return opacity * clamp((r*r + a*a - .82) * 2.8);
  };
  const piece = cloth(art, "policevest", "policevest" + face, panel, { n: armhole ? 40 : plate ? 36 : 26, mask: cut });
  const drift = face === 1 ? (alt === "roundnap" ? -1 : 1) : 0;
  insert(layers, before, contact(piece, 1.45, drift, .24));
  insert(layers, before, piece);
  if (armhole) for (const side of [-1, 1]) {
    // Reuse the binding from the profile for both openings, so that the
    // piping and the actual cut always follow the same local ellipse.
    const binding = (u, v) => {
      const t = Math.PI * u;
      const y = .96 - (height + .092 * (v - .5)) * Math.sin(t);
      const x = center(y) + (radius + .071 * (v - .5)) * Math.cos(t);
      const p = panel(.5 + .5 * side * x, y);
      return { ...p, s: .27 + .4 * u, t: .039 + .068 * v };
    };
    const edge = (x, y, u, v) => clamp(5*u) * clamp(5-5*u) * clamp(3.1*v) * clamp(3.1-3.1*v);
    insert(layers, before, cloth(art, "binding", "policevest1", binding, { n: 24, rows: 6, mask: edge }));
  }
  if (face === 1 || front) insert(layers, before, vestLabel(art, panel, front, flip, hide));
}
