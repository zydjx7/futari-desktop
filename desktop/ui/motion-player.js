import { paintWardrobe } from "./motion-wardrobe.js";
import { Puppet, ease } from "./vendor/motion.js";
import { releasedAge } from "./vendor/groom.client.js";
import { alignSeatedSide, meshPlayer } from "./motion-mesh.js";
import { gpuPainter } from "./motion-gl.js";
import { softwarePainter } from "./motion-software.js";

const rises = ["stand", "standLift", "standHalf"];

// The older resting plate has a wider eye spacing. Match the approved rig
// in head coordinates once, including the blink pivots. Never move live eye
// vertices across the face to blend between actions.
const seatedEyes = { Left: 6, Right: -4 };

// The stock front drawing puts the bare face left of its seated haunch.
// Register both the picture and landmarks against the existing floor line.
function registration(name, dressed, time, duration, flip) {
  if (name !== "groom2") {
    const scale = dressed ? 1.15 : 1;
    return { x: dressed ? -.5 : -18.5, y: dressed ? -2.6 : 0, sx: scale, sy: scale };
  }
  const direction = flip ? -1 : 1;
  const rest = 1 - ease(.014, .37, Math.min(time, duration - time));
  return { x: dressed ? 0 : 2 * rest * direction, y: dressed ? -rest : 0,
    sx: direction, sy: 1 + (dressed ? .086 : .026) * rest };
}

function anchors(layers, at) {
  const points = {};
  let noseWeight = 0;
  for (const { anchor, xy, opacity } of layers) {
    if (!anchor || (opacity < .5 && anchor !== "nose")) continue;
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    for (let i = 0; i < xy.length; i += 2) {
      l = Math.min(l, xy[i]); r = Math.max(r, xy[i]);
      t = Math.min(t, xy[i + 1]); b = Math.max(b, xy[i + 1]);
    }
    const point = { x: at.x + (l + r) * at.sx / 2, y: at.y - (t + b) * at.sy / 2 };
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
  return { data: module.default, image: sheet, pose: meshPlayer(module.default) };
}

export class DesktopPuppet extends Puppet {
  get frontEyeOffset() {
    return this.motionBooks && this.wear !== "bunnyhoodie" ? seatedEyes : null;
  }

  async loadMotion(image) {
    try {
      const books = await Promise.all([
        book(import("./art/motion-front.js"), new URL("./art/motion-front.webp", import.meta.url), image),
        book(import("./art/motion-side.js"), new URL("./art/motion-side.webp", import.meta.url), image),
      ]);
      this.motionBooks = new Map(books.flatMap(b => Object.keys(b.data.moves).map(id => [id, b])));
      this.nextRise = 0;
      const fallback = () => { this.painter = softwarePainter(1.5); };
      try { this.painter = gpuPainter(books, 2, fallback); } catch { fallback(); }
      if (!this.painter) fallback();
    } catch (error) {
      // The original atlas is still complete even if optional sheets fail to decode.
      this.motionBooks = null;
      console.warn("FUTARI motion sheets unavailable", error);
    }
  }

  animate(life, pose, dragging) {
    if (!this.motionBooks || pose.turn) {
      this.pickup = null;
      return;
    }
    const state = life.state, face = life.face;
    let name = state.kind, time = state.age;
    if (dragging) {
      name = "drag_hold";
      time = Math.min(time, .65) + .35 * (1 - Math.cos(3 * Math.max(0, time - .65)));
      this.pickup = time;
    } else if (name === "landed" && this.pickup != null && time < .4) {
      name = "standLift";
      time = this.pickup < .45 ? this.pickup * (1 - time / .4) : 1.35 + .45 * time / .4;
    } else {
      this.pickup = null;
      if (face.view !== (name === "groom2" ? "side" : "front")) return;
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
    if (state.release != null && !dragging) {
      const amount = ease(0, state.releaseTime ?? .23, state.age - state.release);
      time = releaseTime(name, book.data.moves[name].seconds, state.release, amount);
    }
    const flip = name === "groom2" && face.dir === 1;
    try {
      const dressed = this.wear === "bunnyhoodie";
      const frame = book.pose(name, dressed, time);
      const duration = book.data.moves[name].seconds;
      const mix = name === "groom2" ? alignSeatedSide(frame.layers, dressed, time, duration) : 1;
      const canvas = paintWardrobe(this,book,frame,name,(source,part) => {
        const painted = this.painter(source,part);
        if (painted) return painted;
        this.painter = softwarePainter(1.5);
        return this.painter(source,part);
      });
      const at = registration(name, dressed, time, duration, flip);
      pose.motion = { name, time, flip, canvas, at, mix, points: anchors(frame.layers, at) };
    } catch (error) {
      this.motionBooks = null;
      console.warn("FUTARI motion playback unavailable", error);
    }
  }

  landmark(name, face, pose, forced) {
    return (!forced && pose.motion?.points[name]) || super.landmark(name, face, pose, forced);
  }

  draw(ctx, x, ground, size, face, pose, turn) {
    if (!pose.motion || turn) return super.draw(ctx, x, ground, size, face, pose, turn);
    const { mix } = pose.motion;
    if (mix === 1) return this.drawMesh(ctx, x, ground, size, pose.motion);
    const seated = { action: "idle", height: 0, pitch: 0, squash: 0,
      breath: pose.breath ?? 0, ear: pose.ear ?? 0, blink: pose.blink ?? 0 };
    if (!mix) return super.draw(ctx, x, ground, size, face, seated);

    // Mix premultiplied colors at screen resolution. A normal source-over
    // crossfade would make the chest translucent on dark backgrounds.
    const layer = this.washBlend ??= document.createElement("canvas").getContext("2d");
    const { width, height } = ctx.canvas;
    if (layer.canvas.width !== width) layer.canvas.width = width;
    if (layer.canvas.height !== height) layer.canvas.height = height;
    layer.clearRect(0, 0, width, height);
    layer.save();
    layer.setTransform(ctx.getTransform());
    super.draw(layer, x, ground, size, face, seated);
    layer.resetTransform();
    layer.globalAlpha = mix;
    layer.globalCompositeOperation = "destination-out";
    layer.fillRect(0, 0, width, height);
    layer.globalCompositeOperation = "lighter";
    layer.setTransform(ctx.getTransform());
    this.drawMesh(layer, x, ground, size, pose.motion);
    layer.restore();
    ctx.save();
    ctx.resetTransform();
    ctx.drawImage(layer.canvas, 0, 0);
    ctx.restore();
  }

  drawMesh(ctx, x, ground, size, { canvas, at }) {
    ctx.save();
    ctx.translate(x, ground);
    ctx.scale(size / 220, size / 220);
    ctx.translate(at.x, at.y);
    ctx.scale(at.sx, at.sy);
    ctx.drawImage(canvas, -185, -354, 370, 380);
    ctx.restore();
  }
}
