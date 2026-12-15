import { Puppet, ease } from "./vendor/motion.js";
import { releasedAge } from "./vendor/groom.client.js";
import { meshPlayer } from "./motion-mesh.js";
import { gpuPainter } from "./motion-gl.js";
import { artURL } from "./art-url.js";
import { fitWardrobe } from "./motion-wardrobe.js";
import { softwarePainter } from "./motion-software.js";

const rises = ["stand", "standLift", "standHalf"];
const idle = { front: "idle_front", side: "idle_breathe", back: "idle_back" };
const hops = { front: "hop_front", side: "hop", back: "hop_back" };

// The older resting plate has a wider eye spacing. Match the approved rig
// in head coordinates once, including the blink pivots. Never move live eye
// vertices across the face to blend between actions.
const seatedEyes = { Left: 6, Right: -4 };

const fourPaws = name => name === "idle_paws" || name === "dig_front";
const seatPart = m => /^(body|hand[LR]|sleeve[LR])$/.test(m.slot);

// On a posture change, tuck in the off-centre haunch under the new chest.
// Reuse only the outgoing torso and legs. A single animated head, eyes and
// set of accessories follow the current action from the very first tick.
function seatChange(frame, other, straight, amount) {
  const current = frame.layers.filter(seatPart);
  const [haunch, ...paws] = straight ? other : current;
  const planted = straight ? current : other;
  const tuck = ease(0, .83, amount);
  for (let i = 0; i < haunch.xy.length; i += 2) {
    haunch.xy[i] -= (haunch.xy[i] + 73) * .28 * tuck;
    haunch.xy[i + 1] *= 1 - .19 * tuck;
  }
  for (const paw of paws) {
    for (let i = 0; i < paw.xy.length; i += 2) paw.xy[i] += 12 * tuck;
    paw.opacity *= 1 - ease(.37, .50, amount);
  }
  haunch.opacity *= 1 - ease(.62, .9, amount);
  for (const part of planted) part.opacity *= ease(.32, .54, amount);
  if (straight) frame.layers.unshift(...other);
  else frame.layers.splice(frame.layers.indexOf(haunch) + 1 + paws.length, 0, ...other);
}

// The stock front drawing puts the bare face left of its seated haunch.
// Register both the picture and landmarks against the existing floor line.
function registration(view, centered, flip) {
  const direction = flip ? -1 : 1;
  if (view === "front") {
    return { x: -18.5 + 18 * centered, y: -2.6 * centered, sx: 1, sy: 1 };
  }
  return { x: 0, y: 0, sx: direction, sy: 1 };
}

// A quarter turn changes the visible drawing at the apex. A half turn passes
// through the third view. The near paw always lands on the movement clock.
function pivot(turn) {
  const t = turn.progress;
  let a = turn.from, b = turn.to, mix = ease(.27, .69, t);
  if (!turn.waking && (a.view === "side") === (b.view === "side")) {
    const middle = { view: a.view === "side" ? "front" : "side", dir: b.dir };
    if (t < .48) {
      b = middle;
      mix = ease(.18, .46, t);
    } else {
      a = middle;
      mix = ease(.5, .78, t);
    }
  }
  function shot(face) {
    if (turn.waking) return { name: face === turn.from ? "loaf" : "sploot", phase: 0,
      flip: face === turn.to && face.dir === 1 };
    if (face.view === "side") return { name: "turn_side", phase: t, flip: face.dir === 1 };
    const phase = t < .18 ? .22 * t / .18 : t < .78 ? .22 + .4 * (t - .18) / .6 : .62 + .38 * (t - .78) / .22;
    return { name: hops[face.view], phase, flip: false };
  }
  const next = mix >= .5, active = shot(next ? b : a);
  if (mix > 0 && mix < 1) active.match = { ...shot(next ? a : b), weight: next ? 1 - mix : mix };
  return active;
}

// Keep a single set of eyes, ears and clothes during the change of pose.
// Reuse the authored tuck, weight shift and roll in both directions.
function restStep(name, time, pose, right, coat) {
  if (name === pose.nap && pose.napAlpha < 1) {
    const u = ease(.09, .91, pose.napAlpha), v = 1 - u;
    if (name === "bellynap") {
      // Rock around the hindquarters, gathering the hind feet under the
      // belly before releasing the forepaws. Offsets are in rig space.
      return u < .5
        ? { name: "onFlank", time, flip: right, roll: -.79 * u, dx: 28 * u, dy: 86 * u, heel: -44 * u }
        : { name, time, roll: -1.52 * v, dx: 62 * v, dy: -74 * v, heel: -21 * v };
    }
    return u < .5
      ? { name: "sploot", time, flip: right, dx: 15 * u, dy: 19 * u, heel: -51 * u }
      : { name, time, dx: 15 * v, dy: -19 * v, heel: -20 * v };
  }
  if (name === "stretch" && pose.carry > 0) {
    const u = 1 - pose.carry;
    if (pose.fromRest === "flop") {
      if (u < .62) return { name: "flop", time: .94 - 1.12 * u, flip: right };
      return { name, time: .21 + .37 * (u - .62) / .38, flip: right };
    }
    return u < .45
      ? { name: "sploot", time, flip: right, dx: 14 * u, dy: 18 * u, pelvis: 38 * u }
      : { name, time: .38 + .2 * (u - .45) / .55, flip: right, dx: -9 * (1 - u), dy: -13 * (1 - u), pelvis: -47 * (1 - u) };
  }
  if (pose.weight < 1 && (name === "loaf" || name === "sploot")) {
    const u = pose.weight, v = 1 - u;
    if (name === "loaf") {
      return u < .5
        ? { name: "pet", time: 1.36 * u, dx: (coat ? -52 : -26) * u, dy: (coat ? -60 : -42) * u }
        : { name, time, dx: (coat ? 38 : 27) * v, dy: 39 * v, heel: coat ? -11 * v : 0 };
    }
    return u < .58
      ? { name: "stretch", time: .78 * u, flip: right, dx: -8 * u, dy: -9 * u, pelvis: -22 * ease(.35,.58,u) }
      : { name, time, flip: right, dx: 16 * v, dy: 24 * v, pelvis: 58 * v };
  }
}

// The crouch and roll use several authored views. Read each cut and its
// two eye sockets from the same clip so we follow later artist edits.
function easeRestCut(book, name, time, step) {
  if (name !== "flop" && !(step && name === "stretch")) return step;
  const { fps, moves, shapes } = book.data;
  const ramp = .074;
  const edge = moves[name].bare.find(([id, start]) =>
    shapes[id].slot === "leap" && start < fps && Math.abs(time - start / fps) < ramp);
  if (!edge) return step;
  const at = edge[1] / fps;
  const first = book.pose(name, false, at - .0001).hooks.acc_eye;
  const last = book.pose(name, false, at).hooks.acc_eye;
  const weight = ease(-ramp, ramp, time - at) - Number(time >= at);
  return { ...step, name, dx: (step?.dx || 0) + (last.x - first.x) * weight,
    dy: (step?.dy || 0) + (last.y - first.y) * weight };
}

// Keep a rigid face, sockets and ear roots on the same joint. Tuck the
// shoulder above the planted toes before cutting holes or fitting any gear.
function crouch({ layers, hooks }, { name, dx = 0, dy = 0, heel = 0, pelvis = 0 }) {
  const front = name === "pet";
  const flat = layers[0].path.startsWith("onFlank_");
  const direction = name === "roundnap" ? -1 : 1;
  const rise = Math.max(20, hooks.acc_eye.y * .70);
  const shift = (p, i, j, head) => {
    const x = p[i], y = p[j];
    const rear = front ? 0 : ease(-10, 83, x * direction);
    // On the flank the lower ear touches the floor. Lift it with the skull.
    const lift = head ? 1 : flat ? 1 - ease(-28, 40, x) : ease(0, rise, y) * (1 - rear);
    p[i] += dx * lift + rear * heel;
    p[j] += dy * lift + pelvis * rear * ease(0, 95, y);
  };
  for (const layer of layers) {
    const head = (front && !seatPart(layer)) || layer.slot === "napL" || layer.slot === "napR";
    const { xy } = layer;
    for (let i = 0; i < xy.length; i += 2) shift(xy, i, i + 1, head);
  }
  for (const p of Object.values(hooks)) shift(p, "x", "y", false);
}

// During a roll the same angular displacement applies to the hood, eyes,
// embroidered ear rims and glasses. Draw the curled hind feet in as a unit.
function rock({ layers, hooks }, { name, dx, dy, roll, heel }) {
  const { x, y } = hooks.acc_eye;
  const c = Math.cos(roll), s = Math.sin(roll);
  const side = name === "bellynap" ? -1 : 1;
  const spin = (p, i, j) => {
    const u = p[i] - x, v = p[j] - y;
    const rear = ease(0, 88, p[i] * side);
    p[i] = x + dx + c * u - s * v + rear * heel;
    p[j] = y + dy + s * u + c * v;
  };
  for (const { xy } of layers)
    for (let i = 0; i < xy.length; i += 2) spin(xy, i, i + 1);
  for (const p of Object.values(hooks)) {
    spin(p, "x", "y");
    p.angle += roll;
  }
}

function tunnelMotion(age) {
  if (age >= 1.60 && age < 2.65) {
    const lift = ease(1.60, 1.98, age) * (1 - ease(2.30, 2.65, age));
    return { name: "tilt", phase: lift * .39, flip: false };
  }
  // RabbitLife begins the turn strictly after the landing timestamp.
  const entering = age <= 1.02;
  const [start, launch, land, end] = entering ? [0, .24, .92, 1.02] : [2.65, 2.87, 3.49, 3.68];
  const phase = age < launch ? .22 * (age - start) / (launch - start)
    : age < land ? .22 + .4 * (age - launch) / (land - launch)
    : .62 + .38 * (age - land) / (end - land);
  return { name: entering ? "hop_back" : "hop_front", phase, flip: false };
}

function placement(book, centered, flip, frame, flight) {
  const { view } = book.data;
  const at = registration(view, centered, flip);
  // Replace the authored rise with this stride's real travel arc, once.
  if (flight != null) at.y += frame.hooks.root.y * at.sy - flight * 220;
  return at;
}

function crown(view, frame, at, dressed) {
  const p = view === "front" && dressed ? frame.hooks.coat_eye : frame.hooks.acc_eye;
  const x = view === "back" ? frame.hooks.acc_head.x : p.x + (view === "side" ? 17 : 0);
  return { x: at.x + at.sx * x, y: at.y - at.sy * p.y };
}

// Register the head on one continuous path about the current ground pivot.
// Only one view is drawn at a time, so eyes, glasses and ears never double.
function alignTurn(at, from, to, weight, floor) {
  const limit = (v, max) => Math.max(-max, Math.min(max, v));
  const arm = from.y - floor;
  const dx = (to.x - from.x) * weight, dy = (to.y - from.y) * weight;
  const rise = 1 + limit(dy / arm, .105);
  const drift = limit(dx * Math.min(1, -floor / 22), 8);
  const lean = limit((dx - drift) / arm, .17);
  at.x += drift + lean * (at.y - floor);
  at.y = floor + (at.y - floor) * rise;
  at.shear = lean * at.sy;
  at.sy *= rise;
}


function anchors({ layers, hooks }, at) {
  const points = {};
  let noseWeight = 0;
  for (const { anchor, xy, opacity } of layers) {
    if (!anchor || (opacity < .5 && anchor !== "nose")) continue;
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    for (let i = 0; i < xy.length; i += 2) {
      l = Math.min(l, xy[i]); r = Math.max(r, xy[i]);
      t = Math.min(t, xy[i + 1]); b = Math.max(b, xy[i + 1]);
    }
    const point = { x: at.x + (l + r) * at.sx / 2 - (t + b) * (at.shear || 0) / 2, y: at.y - (t + b) * at.sy / 2 };
    // Blend the feeding target along with the two visible nose drawings.
    if (anchor === "nose") {
      noseWeight += opacity;
      if (points.nose) {
        const share = opacity / noseWeight;
        points.nose.x += share * (point.x - points.nose.x);
        points.nose.y += share * (point.y - points.nose.y);
        continue;
      }
    }
    points[anchor] = point;
  }
  const relative = (p, x, y) => {
    const dx = p.x + x * Math.cos(p.angle) - y * Math.sin(p.angle);
    const dy = p.y + x * Math.sin(p.angle) + y * Math.cos(p.angle);
    return { x: at.x + at.sx * dx - (at.shear || 0) * dy, y: at.y - at.sy * dy };
  };
  if (!points.body) points.body = relative(hooks.acc_shoulder, 20, 0);
  if (!points.head) points.head = relative(hooks.acc_eye, 12, -4);
  if (hooks.nose_anchor && layers.some(layer => layer.slot === "leap"))
    points.nose = relative(hooks.nose_anchor, 0, 0);
  // The hooded front drawing has the Y-shaped nose in the face texture.
  if (!points.nose && points.head)
    points.nose = { x: points.head.x + 1, y: points.head.y + 17 * at.sy };
  return points;
}

// Keep the app's action clock and interruption rules. A new command should
// finish the contact already in progress, without another stroke of the paw.
function releaseTime(name, end, at, amount) {
  if (name === "groom") return releasedAge(at, amount);
  const tail = name === "groom2" ? .73 : name === "read" ? .77 : name === "pet" ? .68 : .46;
  if (at < tail) return at * (1 - amount);
  return end - Math.min(tail, end - at) * (1 - amount);
}

async function book(data, url, image) {
  const [module, sheet] = await Promise.all([data, image(url.href)]);
  const extension = module.default.extension;
  const parts = extension ? await image(artURL(extension).href) : undefined;
  return { data: module.default, image: sheet, pose: meshPlayer(module.default, parts) };
}

export class DesktopPuppet extends Puppet {
  get frontEyeOffset() {
    return this.motionBooks && this.wear !== "bunnyhoodie" ? seatedEyes : null;
  }

  dress(placed) {
    super.dress(placed);
    this.outfit = placed.filter(id => ["santahat", "snowscarf", "hollybell", "emperorcrown", "reindeerhood", "policevest"].includes(id));
  }

  async loadMotion(image) {
    try {
      // The roll and the resting pose share one decoded texture and GPU handle.
      const cache = new Map();
      const page = url => {
        if (!cache.has(url)) cache.set(url, image(url));
        return cache.get(url);
      };
      const [winter, ...books] = await Promise.all([
        page(artURL("winter").href).catch(() => null),
        book(import("./art/motion-front.js"), artURL("motion-front"), page),
        book(import("./art/motion-side.js"), artURL("motion-side"), page),
        book(import("./art/motion-back.js"), artURL("motion-back"), page),
        book(import("./art/motion-rest.js"), artURL("motion-rest"), page),
      ]);
      this.winter = winter;
      this.motionBooks = new Map(books.flatMap(b => Object.keys(b.data.moves).map(id => [id, b])));
      this.nextRise = 0;
      const fallback = () => { this.painter = softwarePainter(1.5); };
      try { this.painter = gpuPainter(2, fallback); } catch { fallback(); }
      if (!this.painter) fallback();
    } catch (error) {
      // The original atlas is still complete even if optional sheets fail to decode.
      this.motionBooks = null;
      console.warn("FUTARI motion sheets unavailable", error);
    }
  }

  // The original resting and activity rigs now share their seated endpoints.
  // Foot contacts, eyes and accessories are evaluated on the same clock.
  renderMotion(name, time, flip, pose, { flight, settle, match, step } = {}) {
    const book = this.motionBooks.get(name);
    const { view } = book.data;
    const dressed = this.wear === "bunnyhoodie";
    let target;
    if (match) {
      const other = this.motionBooks.get(match.name);
      const age = match.phase * other.data.moves[match.name].seconds;
      const sample = other.pose(match.name, dressed, age);
      const base = placement(other, Number(dressed || fourPaws(match.name)), match.flip, sample, flight);
      target = crown(other.data.view, sample, base, dressed);
    }
    step = easeRestCut(book, name, time, step);
    const straight = fourPaws(name);
    const otherSeat = pose.seatBlend != null && view === "front" && !dressed
      ? book.pose(straight ? "idle_front" : "idle_paws", false, 0).layers.filter(seatPart) : null;
    const frame = book.pose(name, dressed, time, settle, this.wear === "beehat");
    const centered = otherSeat ? pose.seatBlend : Number(dressed || straight);
    const at = placement(book, centered, flip, frame, flight);
    if (otherSeat) seatChange(frame, otherSeat, straight, centered);
    if (target) alignTurn(at, crown(view, frame, at, dressed), target, match.weight, -220 * flight);
    if (step?.dx != null && !step.roll) crouch(frame, step);
    fitWardrobe(this, frame, view, name, pose, flip, time);
    if (step?.roll) rock(frame, step);
    let canvas = this.painter(book, frame);
    if (!canvas) {
      this.painter = softwarePainter(1.5);
      canvas = this.painter(book, frame);
    }
    return { name, time, flip, canvas, at, points: anchors(frame, at), view, hooks: frame.hooks };
  }

  animate(life, pose, dragging) {
    if (!this.motionBooks) {
      this.pickup = null;
      return;
    }
    const state = life.state, face = life.face;
    let name = state.kind, time = state.age;
    const bridge = dragging ? null : pose.turn ? pivot(pose.turn) : name === "tunnel" ? tunnelMotion(time) : null;
    if (bridge) {
      this.pickup = null;
      name = bridge.name;
      time = bridge.phase * this.motionBooks.get(name).data.moves[name].seconds;
    } else if (dragging) {
      name = "drag_hold";
      time = Math.min(time, .65) + .35 * (1 - Math.cos(3 * Math.max(0, time - .65)));
      this.pickup = time;
    } else if (name === "landed" && this.pickup != null && time < .4) {
      name = "standLift";
      time = this.pickup < .45 ? this.pickup * (1 - time / .4) : 1.35 + .45 * time / .4;
    } else {
      this.pickup = null;
      if (name === "idle" || name === "savor" || name === "landed") {
        name = state.paws && face.view === "front" ? "idle_paws" : idle[face.view];
        if (life.clock >= life.earAt && life.clock - life.earAt < .68) state.perkAt = life.earAt;
        const perk = life.clock - state.perkAt;
        if (face.view !== "front" && perk >= 0 && perk < 1.6 && perk <= time) {
          name = face.view === "back" ? "tail_flick" : "ear_perk";
          time = perk;
        } else time %= this.motionBooks.get(name).data.moves[name].seconds;
      }
      if (name === "hop") name = hops[face.view];
      if (name === "sniff" && state.trailPause && face.view !== "side") name = idle[face.view];
      if (name === "dig") {
        const angle = state.digAngle;
        name = face.view === "front" ? "dig_front" : angle < 0 ? "dig_side_far"
          : angle > 0 ? "dig_side_near" : angle === 0 ? "dig_side_center" : "dig_side";
      }
      if (pose.nap && pose.napAlpha <= 0) {
        name = pose.action;
        if (state.release != null && time >= .9 && name === "flop") name = "onFlank";
      }
      if (name === "flop") {
        if (!pose.nap && state.release != null) {
          time = Math.min(state.release, 1.02) * (1 - ease(0, state.releaseTime ?? .23, time - state.release));
        } else if (state.settled || time >= 1.02) {
          // Stay on the resting rig. The last keys of flop stand up again.
          name = "onFlank";
          if (!state.settled) time -= 1.02;
        }
      }
      if (name === "stand") {
        if (state !== this.rise) {
          this.rise = state;
          this.riseName = rises.includes(state.rise) ? state.rise : state.age <= .15 ? rises[this.nextRise++ % rises.length] : "stand";
          state.duration = this.motionBooks.get(this.riseName).data.moves[this.riseName].seconds;
        }
        name = this.riseName;
      }
    }
    const book = this.motionBooks.get(name);
    if (!book) return;
    const { view } = book.data, duration = book.data.moves[name].seconds;
    if (!dragging && !bridge && state.kind !== "landed" && view !== "rest" && view !== face.view) return;
    if (view === "rest") time %= duration;
    if (state.kind === "hop" || (name === "sniff" && state.duration < duration)) time *= duration / state.duration;
    let settle;
    if (state.release != null && !dragging && !bridge && view !== "rest" && !pose.nap && name !== "flop") {
      const amount = ease(0, state.releaseTime ?? .23, state.age - state.release);
      const at = state.release;
      if (name.startsWith("dig_") && at >= .23 && at < duration - .27) {
        // Bring the active paw to the last planted stroke over 120 ms, then
        // play the authored rise. The other paw and its mounts share this blend.
        const dt = state.age - at;
        if (dt < .12) {
          time = at;
          settle = { time: duration - .27, weight: ease(0, .12, dt) };
        } else time = duration - .27 * (1 - ease(.12, state.releaseTime ?? .32, dt));
      } else time = releaseTime(name, duration, at, amount);
    }
    const flip = bridge ? bridge.flip : (view === "side" || (view === "rest" && name !== "loaf" && name !== pose.nap)) && face.dir === 1;
    try {
      const step = !bridge && !dragging && restStep(name, time, pose, face.dir === 1, this.wear === "bunnyhoodie");
      if (view === "front" && !dragging && !bridge && this.wear !== "bunnyhoodie" && state.kind !== "hop") {
        const to = Number(fourPaws(name));
        if (this.seat?.state !== state) this.seat = { state, from: this.seat?.amount ?? to };
        const { from } = this.seat;
        this.seat.amount = from + (to - from) * ease(0, .20, state.age);
        if (this.seat.amount !== to) pose.seatBlend = this.seat.amount;
      } else this.seat = null;
      const flight = state.kind === "hop" || bridge ? pose.height : undefined;
      pose.motion = step ? this.renderMotion(step.name, step.time, !!step.flip, pose, { step })
        : this.renderMotion(name, time, flip, pose, { flight, settle, match: bridge?.match });
      pose.motion.transition = !!step || name === "flop" || pose.seatBlend != null;
    } catch (error) {
      this.motionBooks = null;
      console.warn("FUTARI motion playback unavailable", error);
    }
  }

  landmark(name, face, pose, forced) {
    return (!forced && pose.motion?.points[name]) || super.landmark(name, face, pose, forced);
  }

  draw(ctx, x, ground, size, face, pose, turn) {
    if (!pose.motion) return super.draw(ctx, x, ground, size, face, pose, turn);
    this.drawMesh(ctx, x, ground, size, pose.motion);
  }

  drawMesh(ctx, x, ground, size, { canvas, at }) {
    ctx.save();
    ctx.translate(x, ground);
    ctx.scale(size / 220, size / 220);
    ctx.transform(at.sx, 0, at.shear || 0, at.sy, at.x, at.y);
    ctx.drawImage(canvas, -185, -354, 370, 380);
    ctx.restore();
  }
}
