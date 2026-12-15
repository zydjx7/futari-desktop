import { fitWinter } from "./winter.js";
import art, { cheeks, cloverPin, napFittings, sleepingLens, underCheekOffset } from "./vendor/art/accessories-layout.client.js";

// Coordinates here are in mesh space (positive Y up). Only the fit of each
// painting is stored. The skeleton supplies translation and rotation every tick.
const radians = Math.PI / 180;
const subdivisions = Array.from({ length: 33 }, (_, i) => i / 32);
const profile = {
  hopLoad: [1, 109.5], hopAir: [1, 114.2], hopLand: [1, 117.2], noseLow: [1, 110],
  halfRoll: [0, 119], onFlank: [0, 97], stretchLow: [1, 113], stretchYawn: [1, 96, 29],
  loaf: [0, 116, 3], sploot: [0, 101, -6], roundnap: [1, 100, -8], bellynap: [0, 80, 20],
};
const foreground = {
  front: /^(earFoldR|cleanArm.|cleanPalm.|roundedElbow.|groomSleeve.)$/,
  side: /^(hood_front_rim|bow_side|wash_hood_front_rim|wash_bow_side|wash_sleeve_near|wash_forearm_near|wash_front_paw_near|wash_contact)$/,
  back: /^(hood|hood_edge|bow_turn|knot)$/,
};
const overNeck = {
  front: /^(earL|face|cleanArm.|groomUpper.|reach.)$/,
  side: /^(ear_near|head|wash_ear_near|washMuzzle|wash_head)$/,
  back: /^(cheek|hood|bow_turn)$/,
};

// The original outfit texture is taller than 4096. Extract just the three
// hat regions once, with a transparent gutter for bilinear filtering.
function hatStrip(extra) {
  const rects = [0, 1, 2].map(i => extra.extension.wear["hat" + i]);
  const image = document.createElement("canvas");
  image.width = rects.reduce((w, r) => w + r[2] + 4, 0);
  image.height = Math.max(...rects.map(r => r[3])) + 4;
  const ctx = image.getContext("2d");
  let left = 2;
  const tiles = rects.map(rect => {
    const target = [left, 2, rect[2], rect[3]];
    ctx.drawImage(extra.extensionImage, ...rect, ...target);
    left += rect[2] + 4;
    return target;
  });
  return { image, tiles };
}

// A sleeping frame shrinks to a few dozen pixels. Filter just its small
// source tile once so single-pixel rims survive both bilinear samplers.
function smallFrames(image, rect) {
  const tile = image.ownerDocument.createElement("canvas");
  const [, , w, h] = rect;
  tile.width = Math.round(w * .46);
  tile.height = Math.round(h * .36);
  const g = tile.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(image, ...rect, 0, 0, tile.width, tile.height);
  // Preserve the ink coverage of the lower rim at fractional pixel offsets.
  g.globalAlpha = .75;
  g.drawImage(tile, 0, 1);
  return tile;
}

function offset(hook, x, y) {
  const c = Math.cos(hook.angle), s = Math.sin(hook.angle);
  return { x: hook.x + x * c - y * s, y: hook.y + x * s + y * c, angle: hook.angle };
}

// A short row of extra vertices softens the end of the glasses arm. A separate
// strip above the hat brim lets the antennae bend without slipping at the base.
function patch(id, image, rect, hook, w, ox, oy, options = {}) {
  const [u, v, sw, sh] = rect;
  const { angle = hook.angle, mirror = false, span = 1, flatten = 1, opacity = 1,
    bend = 0, brim = false, arched = false, taper = false, mask, height = w * sh / sw * flatten } = options;
  const c = Math.cos(angle), s = Math.sin(angle);
  const xs = arched || taper || mask ? subdivisions : brim ? [0, .09, .22, .36, .5, .64, .78, .91, 1]
    : span < 1 ? [0, span - .068, span] : [0, 1];
  const ys = mask ? xs : bend || brim ? [0, .43, 1] : [0, 1];
  const xy = [], uv = [], tri = [], fade = [];
  for (const [row, top] of ys.entries()) {
    for (const [col, a] of xs.entries()) {
      // The forehead fills the dark hollow on the underside of the front brim.
      const b = brim && top === 1 ? .82 + .131 * (2 * a - 1) ** 2 : top;
      // Tuck the two upper temples into a rounded cheek by exactly the same amount.
      const rim = taper ? 1 - (taper.top - taper.inset * b) * (2 * a - 1) ** 4 : 1;
      const x = w * (a - ox) * rim * (mirror ? -1 : 1) + bend * Math.min(0, b - .43) * height;
      const lens = arched && sleepingLens(a);
      const drop = lens ? lens.drop : taper ? taper.drop * (2 * a - 1) ** 6 : 0;
      const y = height * (oy - b - drop);
      const px = hook.x + x * c - y * s, py = hook.y + x * s + y * c;
      xy.push(px, py);
      uv.push((u + (lens ? lens.u : a) * sw) / (image.naturalWidth || image.width), (v + b * sh) / (image.naturalHeight || image.height));
      if (mask) fade.push(mask(px, py));
      else if (span < 1) fade.push(col === 2 ? 0 : 1);
      if (row && col) {
        const j = xy.length / 2 - 1, i = j - xs.length;
        tri.push(i - 1, i, j, i - 1, j, j - 1);
      }
    }
  }
  return { slot: "wear_" + id, image, xy, uv, tri, opacity, fade: fade.length ? fade : null };
}

// Slide each articulated ear through the knitted opening once the cap is on.
// Use the moving mesh in cap space, so a caress may flatten a tip but cannot
// pull its root out of the hole. The next pose always rebuilds the vertices.
function threadEar(ear, hat, w, h, profile, sign) {
  const c = Math.cos(hat.angle), s = Math.sin(hat.angle);
  const { xy } = ear;
  let x = 0, y = 0;
  for (let i = 0; i < xy.length; i += 2) { x += xy[i]; y += xy[i + 1]; }
  const dx = x * 2 / xy.length - hat.x, dy = y * 2 / xy.length - hat.y;
  const a = dx * c + dy * s, b = dy * c - dx * s;
  const pull = profile ? -.072 * w - a : (sign * .236 * w - a) * .87;
  const lift = Math.max(0, (profile ? .287 : .215) * h - b);
  for (let i = 0; i < xy.length; i += 2) {
    xy[i] += pull * c - lift * s;
    xy[i + 1] += pull * s + lift * c;
  }
}

// The grooming paw pulls the right ear over the brim. The tip keeps its
// painted contact with the paw. Curve only the root to the far lip. This ear
// occupies a clockwise quarter-turn on the shared front atlas.
function foldedEar(ear, cap, w, h) {
  const { xy, uv } = ear;
  const start = uv[0], left = uv[1];
  let end = start, right = left;
  for (let i = 0; i < uv.length; i += 2) {
    end = Math.max(end, uv[i]);
    right = Math.min(right, uv[i + 1]);
  }
  for (let i = 0; i < xy.length; i += 2) {
    const depth = (uv[i] - start) / (end - start);
    const u = 1 - 2 * (uv[i + 1] - left) / (right - left);
    const v = Math.max(0, (depth - .08) / .92);
    const root = offset(cap, w * (.254 + .131 * u + .133 * (1 - v)),
      h * (.362 - .072 * u - .118 * u * u));
    xy[i] += v * (root.x - xy[i]);
    xy[i + 1] += v * (root.y - xy[i + 1]);
  }
}

// Redraw only the ear above the curved lip of a knitted opening. Interpolate
// the UV at each cut edge so it stays on the same moving tufts of fur.
function exposedEar(mesh, hat, w, h, side, sign) {
  const c = Math.cos(hat.angle), s = Math.sin(hat.angle);
  const { xy, uv, tri } = mesh;
  const cut = new Float32Array(xy.length / 2);
  for (let i = 0; i < cut.length; i++) {
    const dx = xy[2 * i] - hat.x, dy = xy[2 * i + 1] - hat.y;
    const x = (dx * c + dy * s) / w - (side ? -.067 : sign * .27);
    const y = (dy * c - dx * s) / h;
    const edge = side ? .196 + .21 * x + 1.62 * x * x : .195 - sign * .68 * x + 3.1 * x * x;
    const half = (side ? .128 : .112) + Math.max(0, y - .19) * .36;
    cut[i] = Math.min(y - edge, half - Math.abs(x - (side ? .46 : sign * .15) * (y - .19)));
  }
  const part = { slot: "wear_hatEar", image: mesh.image, xy: [], uv: [], tri: [], opacity: mesh.opacity };
  const add = (a, b, t) => {
    for (const key of ["xy", "uv"]) {
      const src = mesh[key];
      for (let k = 0; k < 2; k++) {
        const v = src[a * 2 + k];
        part[key].push(v + (src[b * 2 + k] - v) * t);
      }
    }
  };
  for (let k = 0; k < tri.length; k += 3) {
    const first = part.xy.length / 2;
    let a = tri[k + 2];
    for (let i = k; i < k + 3; i++) {
      const b = tri[i];
      if ((cut[a] > 0) !== (cut[b] > 0)) add(a, b, cut[a] / (cut[a] - cut[b]));
      if (cut[b] > 0) add(b, b, 0);
      a = b;
    }
    for (let j = first + 2; j < part.xy.length / 2; j++) part.tri.push(first, j - 1, j);
  }
  return part;
}

function insert(layers, before, mesh) {
  const i = before ? layers.findIndex(m => before.test(m.slot)) : -1;
  if (i === -1) layers.push(mesh);
  else layers.splice(i, 0, mesh);
}

// Some special poses are a single weighted painting. Follow its cheek outline
// in normalized space, instead of painting neckwear across the sleeping face.
function cover(plate, shapes, bottom = Infinity) {
  if (!plate || !shapes?.length) return;
  let l = Infinity, r = -Infinity, b = Infinity, t = -Infinity;
  for (let i = 0; i < plate.xy.length; i += 2) {
    l = Math.min(l, plate.xy[i]); r = Math.max(r, plate.xy[i]);
    b = Math.min(b, plate.xy[i + 1]); t = Math.max(t, plate.xy[i + 1]);
  }
  const feather = 2.5;
  return (px, py) => {
    const x = 100 * (px - l) / (r - l), y = 100 * (t - py) / (t - b);
    let fade = Math.min(1, (bottom - y) / 3);
    for (const shape of shapes) {
      if (typeof shape[0] === "number") {
        const [cx, cy, rx, ry, angle] = shape, a = angle * radians;
        const dx = x - cx, dy = (y - cy) * (t - b) / (r - l);
        if (((dx * Math.cos(a) + dy * Math.sin(a)) / rx) ** 2 +
            ((dy * Math.cos(a) - dx * Math.sin(a)) / ry) ** 2 < 1) return 0;
      } else {
        let inside = false;
        for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
          const [u, v] = shape[i], [w, h] = shape[j];
          if ((v > y) !== (h > y) && x < u + (w - u) * (y - v) / (h - v)) inside = !inside;
          // Sample distance to the fur line so the edge moves continuously
          // between mask vertices instead of jumping as a binary staircase.
          if (y < Math.min(v, h) - feather || y > Math.max(v, h) + feather) continue;
          const dx = w - u, dy = h - v;
          const k = Math.max(0, Math.min(1, ((x - u) * dx + (y - v) * dy) / (dx * dx + dy * dy)));
          const d2 = (x - u - k * dx) ** 2 + (y - v - k * dy) ** 2;
          if (d2 < feather * feather) fade = Math.min(fade, Math.sqrt(d2) / feather);
        }
        if (inside) return 0;
      }
    }
    return Math.max(0, fade);
  };
}

// Wrap the temples around the cheek in the two three-quarter views.
// Both halves curve equally, with enough width left at the outer column.
const temples = {
  loaf: { top: .16, inset: .08, drop: .34 },
  sploot: { top: .12, inset: .12, drop: .18 },
};

// Fit both lenses in one coordinate system based on the weighted ink quads,
// including when the sleeper lies flat or rolls past 90°.
function restingFrame(layers, alt) {
  const left = layers.find(m => m.slot === "napL");
  if (!left) return;
  const right = layers.find(m => m.slot === "napR");
  const t = left.path === "napInk_iris" ? .5 : alt === "bellynap" ? 37 / 72 : 41.5 / 72;
  const pivot = ({xy}) => {
    const at = k => ((xy[k] + xy[k + 2]) * (1 - t) + (xy[k + 4] + xy[k + 6]) * t) * .5;
    return { x: at(0), y: at(1) };
  };
  const a = pivot(left);
  // The curled sleeper's only visible eyelid extends towards the temple.
  if (!right) return { x: a.x - 2, y: a.y - .5, angle: .09, width: profile[alt][1] };
  const b = pivot(right), dx = b.x - a.x, dy = b.y - a.y;
  const belly = alt === "bellynap", loaf = alt === "loaf", flat = alt === "sploot";
  const angle = Math.atan2(dy, dx) + (belly ? .04 : 0);
  return { x: (a.x + b.x) * .5 + (loaf ? 4.3 : belly ? 0 : flat ? 4.6 : 1),
    y: (a.y + b.y) * .5 + (loaf ? 1.7 : flat ? .6 : 0), angle,
    width: Math.hypot(dx, dy) * (belly ? 1.64 : loaf ? 1.87 : flat ? 1.84 : 2.08) };
}

export function fitWardrobe(puppet, frame, view, name, pose, flip, time = 0) {
  const items = puppet.accessories || [], hat = puppet.wear === "beehat";
  const winter = puppet.winter && puppet.outfit?.length;
  if (!items.length && !hat && !winter) return;
  const { layers, hooks } = frame;
  const image = puppet.extra.accessoriesImage;
  const coat = puppet.wear === "bunnyhoodie", front = view === "front", back = view === "back";
  const plate = layers.find(m => m.slot === "leap" || m.slot === "rest_pose");
  const alt = view === "rest" ? name : plate?.path.replace(/_(fur|ivory)$/, "").replace("jumpLoad", "hopLoad");
  const nap = napFittings[alt];
  const [side, lensWidth, roll = 0] = profile[alt] || (front ? [0, coat ? 100 : 151] : [1, back ? 73 : 99]);
  const face = back ? 2 : side;
  const small = nap ? .59 : alt ? .85 : 1;
  const mirrored = alt === "roundnap";
  const resting = alt === "onFlank" && view === "rest";
  const eye = coat && front ? hooks.coat_eye : hooks.acc_eye;
  const head = { ...hooks.acc_head };
  if (resting) head.angle += 96 * radians;
  if (nap) head.angle -= roll * radians;
  if (mirrored) {
    head.x -= 8;
    head.y += 5;
  }
  if (alt === "bellynap") head.y += 9;
  if (alt === "stretchYawn") {
    head.y -= 11;
    head.x += 1.5;
    head.angle -= .28;
  }
  if (alt === "sploot") head.y -= 3;
  if (alt === "noseLow") head.y -= 4;
  const angle = head.angle;
  const inFront = plate ? null : foreground[view];
  const tuck = name === "dig_front" ? Math.min(1, Math.max(0, (130 - eye.y) / 15)) : 0;
  if (winter) fitWinter(puppet, frame, {
    head, face, plate, alt, nap, tuck, inFront, view, name, time, flip, pose,
    shapes: nap?.overNeck || (cheeks[alt] && [cheeks[alt]]),
    insert, cover, offset,
  });
  const neckItem = !coat && items.find(id => id === "collar" || id === "scarf");
  if (neckItem && image) {
    const scarf = neckItem === "scarf";
    const neck = hooks.acc_neck;
    const anchor = { ...neck };
    const seat = pose.seatBlend ?? Number(name === "dig_front" || name === "idle_paws");
    const prone = alt === "sploot" && !scarf;
    const raised = front ? Math.max(0, Math.min(1, (neck.y - 77) / 55)) : 0;
    const span = nap ? nap.neckWidth * 198 : back ? 90 : side ? (alt ? 70 : 77)
      : front ? 94 - 14 * raised - 11 * seat : 68;
    const width = prone ? 95 : span * (scarf ? 1.39 : alt === "bellynap" ? 1.23 : 1.55 - .19 * tuck);
    const rect = art[neckItem][face];
    anchor.y -= seat * (scarf ? 4 : 1);
    if (!scarf && alt === "loaf") anchor.y -= 8;
    if (!scarf && mirrored) anchor.x -= 9;
    if (!scarf && alt === "bellynap") {
      anchor.x -= 4;
      anchor.y -= 5;
    }
    if (alt === "sploot") {
      anchor.x += scarf ? 5 : 14;
      anchor.y += scarf ? 3 : 13;
    }
    if (side && !nap && !back) {
      anchor.x += alt === "noseLow" ? 5 : 10;
      anchor.y += alt === "noseLow" ? 4 : alt === "stretchYawn" ? 8 : -3;
    }
    const rotate = prone ? .56 : nap ? (mirrored ? 1 : -1) * nap.neckAngle * radians
      : back ? neck.angle : resting ? 96 * radians : neck.angle + (side ? .14 : alt === "sploot" ? .35 : 0);
    const oy = prone ? .27 : back ? .42 : side ? .47 : .25;
    const natural = width * rect[3] / rect[2] * (back ? .72 : .88);
    const height = prone ? 56 : natural + seat * ((scarf ? 73 : 78) - natural);
    const reach = anchor.y - (side ? 4 : 1) + Math.sin(rotate) * width * (side ? -.38 : scarf ? .27 : 0);
    const safe = Math.abs(rotate) < .8 ? Math.min(height, Math.max(10, reach / (Math.cos(rotate) * (1 - oy)))) : height;
    const shapes = nap ? [...nap.overNeck || [], ...(!scarf && nap.chin || [])] : cheeks[alt] && [cheeks[alt]];
    if (alt === "sploot") shapes.push([[0,79],[40,79],[46,100],[0,100]]);
    if (alt === "roundnap" && hat)
      shapes.push([[32,22],[50,22],[70,40],[46,47],[40,44],[37,37],[32,34]]);
    if (!scarf && alt === "bellynap") {
      // Let both front paws overlap the strap all the way to the cheek.
      shapes.push([39.5, 39, 5.5, 7, -30], [59.5, 46, 6.6, 6.9, -15]);
    }
    const band = { angle: rotate, mirror: mirrored, height: safe };
    if (back) {
      const peek = layers.find(m => m.slot === "cheek")?.opacity || 0;
      band.span = 1 - .29 * peek;
    }
    if (side && !nap && !back) {
      // Preserve the tucked lip inside the cheek. The artist painted a
      // second, feathered rim so the band can wrap round the near shoulder.
      const [x, y, w, h] = rect;
      const tucked = [x, y + underCheekOffset, w, h];
      insert(layers, overNeck[view], patch(neckItem, image, rect, anchor, width, .5, oy,
        { ...band, mask: cover(plate, shapes) }));
      insert(layers, inFront, patch(neckItem, image, tucked, anchor, width, .5, oy, band));
    } else {
      // Tuck the lower edge back into the fur before it can emerge below the chin.
      const bottom = mirrored ? (scarf ? 96 : 78) : alt === "sploot" ? 97 : Infinity;
      insert(layers, overNeck[view], patch(neckItem, image, rect, anchor, width, .5, oy,
        { ...band, mask: cover(plate, shapes, bottom) }));
    }
  }
  if (hat && !layers.some(m => m.slot === "wear_beehat") && puppet.extra.extensionImage) {
    const laid = alt === "loaf" || alt === "sploot";
    const oneHole = face === 1 || laid;
    const flank = alt === "onFlank", roll = alt === "halfRoll";
    const w = laid ? 102 : flank ? 86 : roll ? 96 : (back ? 118 : oneHole ? 102 : 119) * small;
    const h = laid ? 55 : flank ? 57 : (oneHole ? 62 : 73) * small;
    const sway = .046 * (pose.breath || 0) + .14 * (pose.height || 0) + .002 * (pose.tilt || 0);
    const strip = puppet.motionHats ??= hatStrip(puppet.extra);
    const offsetX = flank ? -13.5 : roll ? -10 : laid ? 25
      : alt === "stretchLow" || alt === "stretchYawn" ? 18 : side ? 9 : 0;
    const offsetY = laid ? -3 : alt === "stretchYawn" ? 5 : flank ? 0 : !face ? -7 - 4 * tuck : back ? -4 : 0;
    const cap = offset(head, offsetX, offsetY);
    insert(layers, inFront, patch("beehat", strip.image, strip.tiles[oneHole ? 1 : face], cap, w, .5, .72,
      { height: h, bend: sway, mirror: mirrored, brim: !oneHole && !back }));
    const folded = front && layers.find(m => m.slot === "earFoldR");
    if (folded) foldedEar(folded, cap, w, h);
    for (const sign of oneHole ? [1] : [-1, 1]) {
      const label = sign < 0 ? "L" : "R";
      if (mirrored) continue;
      const ear = plate || layers.find(m => oneHole ? /^(wash_)?ear_near$/.test(m.slot)
        : m.slot === (back ? "ear_" : "ear") + label);
      if (!ear) continue;
      if (!plate) threadEar(ear, cap, w, h, oneHole, sign);
      const tip = exposedEar(ear, cap, w, h, oneHole, sign);
      if (tip.tri.length) insert(layers, inFront, tip);
    }
  }
  if (!image) return;
  if (items.includes("headapple"))
    insert(layers, inFront, patch("headapple", image, art.headapple[face], head, 42 * small, .5, .73, { mirror: mirrored }));
  if (items.includes("kiwitag") && !back)
    insert(layers, inFront, patch("kiwitag", image, art.kiwitag[face], offset(head, side && !mirrored ? -3 : 0, -(side ? 6 : 12) * small),
      38 * small, .5, .46, { angle: angle + .17, flatten: .76, mirror: flip }));
  if (items.includes("clover")) {
    const pin = cloverPin(face, alt || name), leaf = puppet.cloverImage(face);
    const sign = mirrored ? -1 : 1;
    const point = offset(head, sign * pin.x * small, -pin.y * small);
    insert(layers, inFront, patch("clover", leaf, [0, 0, leaf.width, leaf.height], point,
      pin.width * small, .5, .5, { angle: angle - sign * pin.turn, flatten: .85, mirror: !face || mirrored }));
  }
  if (!items.includes("glasses")) return;
  const opacity = back ? layers.find(m => m.slot === "eye")?.opacity ?? 0 : 1;
  if (opacity < .005) return;
  const asleep = plate && restingFrame(layers, alt);
  const center = asleep || (alt === "stretchYawn" ? { x: eye.x + 12, y: eye.y + 3.7 } : eye);
  const glassesAngle = asleep ? asleep.angle : eye.angle + .023 - roll * radians;
  const width = asleep ? asleep.width : lensWidth;
  const rect = art.glasses[side];
  const mirror = mirrored || back;
  if (side) {
    // The rounded lip of the original frames caps the bridge in profile.
    // During a leap the nose is foreshortened and the same span sticks out.
    const [u, v] = art.glasses[0];
    const [inset, span] = back ? [.084, .14] : plate && !nap ? [.084, .116] : [.095, .153];
    const origin = offset({ ...center, angle: glassesAngle }, (mirror ? 1 : -1) * width * inset, width * .084);
    insert(layers, inFront, patch("bridge", image, [u + 10, v + 13, 48, 29], origin, width * span,
      .99, .5, { height: width * .049, angle: glassesAngle + (mirror ? -.135 : .135), mirror, opacity }));
  }
  const hidden = { hopLoad: .31, hopAir: .32, hopLand: .31, noseLow: .31, stretchYawn: .22, stretchLow: .32 };
  const reach = mirrored ? .39 : coat ? hidden[alt] ?? .43 : !alt && !back ? .55 : .47;
  let source = image, tile = rect;
  if (asleep && image.ownerDocument) {
    const frames = puppet.restFrames ??= [];
    source = frames[side] ??= smallFrames(image, rect);
    tile = [0, 0, source.width, source.height];
  }
  insert(layers, inFront, patch("glasses", source, tile, center, width, side ? .179 : .5, .43, {
    angle: glassesAngle, flatten: side || nap?.arched ? .72 : .79, opacity, arched: nap?.arched,
    taper: temples[alt],
    span: side ? .179 + reach : 1, mirror,
  }));
}
