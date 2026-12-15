import accessoryRects, { cheeks, cloverPins, fittings, hoodGlasses, underCheekOffset } from "./art/accessories-layout.client.js";
import { SideWashPaint, washPose, washPoint, eyeCentre, riseDegrees } from "./groom2.client.js";
import { GroomPaint, groomCels, groomDuration } from "./groom.client.js";
import { PeekTorso, RegisteredRise, standingEdges } from "./pose-paint.client.js";
export { groomDuration };

const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
function ease(a, b, t) {
  const f = clamp((t - a) / (b - a));
  return f * f * (3 - 2 * f);
}
const rad = Math.PI / 180;
const turnWidth = (air) => 1 - 0.035 * Math.sin(Math.PI * air) ** 2;
const turnBlend = (turn) => (turn.waking ? ease(0, 1, turn.progress) : ease(0.405, 0.575, turn.progress));
// Ground contact in the painted landing pose, in the same 220-unit space as the rig.
export const foreContact = () => (0.5 - 0.215) * 229;

const cycles = {
  hop: [
    [0, "hopGather"],
    [0.13, "hopLoad"],
    [0.22, "hopLoad"],
    [0.4, "hopAir"],
    [0.46, "hopAir"],
    [0.62, "hopLand"],
    [0.66, "hopLand"],
    [0.85, "hopGather"]
  ],
  binky: [[0,"hopGather"],[.125,"hopLoad"],[.16,"hopLoad"],[.32,"hopAir"],
    [.62,"hopAir"],[.77,"hopLand"],[.84,"hopLoad"],[.94,"hopGather"]],
  flop: [
    [0, "halfRoll"],
    [0.105, "halfRoll"],
    [0.18, "onFlank"]
  ],
  stretch: [
    [0, "stretchLow"],
    [0.29, "stretchLow"],
    [0.44, "stretchYawn"],
    [0.64, "stretchYawn"],
    [0.78, "stretchLow"]
  ]
};
const stills = { sploot: "sploot", loaf: "loaf", nudge: "noseLow", sniff: "noseLow" };
const asleep = { flop: "onFlank", sploot: "sploot", loaf: "loaf" };

export const digDuration=2.6, washDuration=4.50;
export function diggingBeat(age, angle = 0) {
  const burst=age>=.23 && age<.73 ? age-.23 : age>=1.51 && age<2.01 ? age-1.51 : -1;
  const target = angle < 0 ? "digFar" : angle > 0 ? "digNear" : "dig";
  const stroke=burst<0 ? 0 : [1,2,3,2][Math.floor(burst*44)%4];
  return {burst,cel:target+stroke,crouch:ease(0,.20,age)*(1-ease(2.26,2.60,age))};
}

// Native 30 Hz reference times relative to its first paw lift at 1.10 s.
const wipes = [
  [1.03,1.17,1.35], [1.47,1.63,1.82], [1.94,2.10,2.28],
  [2.34,2.50,2.70], [2.87,3.03,3.22], [3.27,3.43,3.77]
];
function wipeAt(age) {
  for(const [start,peak,end] of wipes){
    if(age<start || age>end)continue;
    const up=age<peak;
    const u=clamp(up?(age-start)/(peak-start):(age-peak)/(end-peak));
    return {height:up?ease(0,1,u):1-ease(0,1,u),
      outward:(up?1:-.45)*Math.sin(Math.PI*u)**2};
  }
  return {height:0,outward:0};
}
function flickAt(age) {
  const t=age-.16;
  return Math.sin(Math.PI*7.4*clamp(t,0,.50))**2*(1-ease(.46,.50,t));
}
function headDip(age,wipe,reach) {
  const gather=ease(.64,.81,age);
  const lick=Math.sin((age-.74)*Math.PI*10)*ease(.70,.79,age)*(1-ease(.95,1.03,age));
  const deep=7*ease(2.50,2.70,age)*(1-ease(2.74,2.98,age))
    +9*ease(3.43,3.70,age)*(1-ease(3.83,4.14,age));
  return 16+1.8*reach+gather*(14-13*wipe+deep+2*lick);
}
export function washingBeat(p) {
  const age=clamp(p.phase)*washDuration, active=1-(p.groomRelease || 0);
  const lift=ease(0,.16,age)*(1-ease(3.77,washDuration,age))*active;
  const gather=ease(.63,.81,age)*(1-ease(3.85,4.32,age));
  const {height:wipe,outward}=wipeAt(age), reach=flickAt(age);
  const dip=headDip(age,wipe,reach);
  const lag=age-.05, prior=headDip(lag,wipeAt(lag).height,flickAt(lag));
  return {lift,reach,farReach:flickAt(age-.015),gather,wipe,outward,
    lick:ease(.66,.81,age)*(1-ease(.89,1.03,age)),
    dip:dip*lift,ear:(dip-prior)*lift,
    blink:ease(.65,.78,age)*(1-ease(3.85,4.00,age))*active};
}

function rotatePoint(x,y,cx,cy,angle) {
  const dx=x-cx, dy=y-cy, a=angle*rad;
  return {x:cx+Math.cos(a)*dx-Math.sin(a)*dy,y:cy+Math.sin(a)*dx+Math.cos(a)*dy};
}

// The short intervals between held contact drawings drive anatomical registration.
export function poseCels(face, p) {
  if (p.turn?.waking) {
    const k = face.view === "front" ? "loaf" : "sploot";
    return [k, k, 0];
  }
  const key = p.action;
  const rest = face.view === "side" ? "hopGather" : null;
  if (face.view !== (["groom", "stand", "loaf"].includes(key) ? "front" : "side")) return [rest, rest, 0];
  if (key === "chin") return [rest,"noseLow",p.noseDown];
  if (key === "groom") return groomCels(p.phase);
  if (key === "dig") {
    const beat=diggingBeat(p.phase*digDuration,p.digAngle);
    return [rest,beat.cel,beat.crouch*(1-(p.groomRelease || 0))];
  }
  if (key==="groom2") return [rest,rest,0]; // The side rig articulates the resting cel.
  if (p.wakeProgress != null) {
    const u=p.wakeProgress;
    if (key === "flop") return u < .52 ? ["onFlank","halfRoll",ease(0,.48,u)] : ["halfRoll",rest,ease(.52,1,u)];
    return [key,rest,ease(0,1,u)];
  }
  if (key === "stand") {
    const rise=p.standRise ?? p.weight;
    if (rise<.50) return [null,"standHalf",2*rise];
    if (rise<1) return ["standHalf","stand",2*rise-1];
    return ["stand","stand",0];
  }
  if (key === "stretch" && p.fromRest === "flop" && p.carry > 0) {
    const u = 1 - p.carry;
    return u < 0.55 ? ["onFlank", "halfRoll", ease(0, 0.46, u)]
      : ["halfRoll", "stretchLow", ease(0.60, 1, u)];
  }
  const seq = cycles[key],
    still = stills[key];
  if (!seq && !still) return [rest, rest, 0];
  let a = still,
    b = still,
    mix = 0;
  if (seq) {
    const i = seq.findIndex(([t]) => t > p.phase);
    if (i < 1) a = b = seq[i < 0 ? seq.length - 1 : 0][1];
    else {
      const [start, prev] = seq[i - 1],
        [end, next] = seq[i];
      const center = (start + end) / 2;
      const half = ["hop","binky"].includes(key) ? (end - start) / 2 : Math.min((end - start) / 2, 0.018);
      a = prev;
      b = next;
      mix = a === b ? 0 : ease(center - half, center + half, p.phase);
    }
  }
  if (key !== "hop" && key !== "binky") {
    const envelope = ease(0.1, 0.86, p.weight);
    if (envelope < 1) return [p.carry > 0 ? asleep[p.fromRest] : rest, mix < 0.5 ? a : b, envelope];
  }
  return [a, b, mix];
}
function readMasks(encoded) {
  return Object.fromEntries(
    Object.entries(encoded).map(([k, [w, h, bits]]) => [
      k,
      [w, h, Uint8Array.from(atob(bits), (s) => s.charCodeAt(0))]
    ])
  );
}
function maskAt(mask, u, v) {
  if (u < 0 || u >= 1 || v < 0 || v >= 1) return false;
  const [w, h, bits] = mask,
    i = Math.floor(v * h) * w + Math.floor(u * w);
  return Boolean(bits[i >> 3] & (128 >> i % 8));
}

function cheekPath(points) {
  const path=new Path2D(), last=points[points.length-1], first=points[0];
  path.moveTo((last[0]+first[0])/2,(last[1]+first[1])/2);
  for (let i=0;i<points.length;i++) {
    const [x,y]=points[i], next=points[(i+1)%points.length];
    path.quadraticCurveTo(x,y,(x+next[0])/2,(y+next[1])/2);
  }
  path.closePath();
  return path;
}

// A common coordinate system puts the contact point of every rig at (0, 0).
// One neutral rabbit is approximately 220 units tall, including the ears.
class Puppet {
  constructor(atlas, art, extra = null) {
    this.atlas = atlas;
    this.art = art;
    this.extra = extra?.extension ? {
      ...extra, frames:{...extra.frames,...extra.extension.frames}
    } : extra;
    this.parts = { ...art.parts, ...extra?.parts, ...extra?.extension?.parts };
    if(extra?.groom?.bridges)this.parts.wash_earMid=this.parts[extra.groom.bridges.base];
    this.solo = null;
    this.mix = null;
    this.blendScale = 1.25;
    this.hits = readMasks({ ...art.hits, ...extra?.hits, ...extra?.extension?.hits });
    if (extra?.layers) Object.assign(this.hits, readMasks({standHalf:extra.layers.standHit}));
    this.probe = null;
  }
  motionPiece(name) {
    this.pieces??=new Map();
    if(this.pieces.has(name))return this.pieces.get(name);
    const blocks=this.extra.layers.pieces[name];
    const x=Math.min(...blocks.map(b=>b[0])), y=Math.min(...blocks.map(b=>b[1]));
    const canvas=document.createElement("canvas");
    canvas.width=Math.max(...blocks.map(b=>b[0]+b[4]))-x;
    canvas.height=Math.max(...blocks.map(b=>b[1]+b[5]))-y;
    const ctx=canvas.getContext("2d");
    ctx.imageSmoothingEnabled=false;
    for(const [dx,dy,sx,sy,w,h] of blocks)
      ctx.drawImage(this.extra.layerImage||this.extra.image,sx,sy,w,h,dx-x,dy-y,w,h);
    const piece={canvas,x,y};
    this.pieces.set(name,piece);
    return piece;
  }
  coatTile(name) {
    const shift = this.extra?.baseCoat?.[name];
    if (!shift && name !== "bPeek") return null;
    this.coatTiles ??= new Map();
    if (!this.coatTiles.has(name)) {
      const [x, y, w, h] = this.parts[name], tile = document.createElement("canvas");
      tile.width = w;
      tile.height = h;
      const c = tile.getContext("2d");
      c.drawImage(this.atlas, x, y, w, h, 0, 0, w, h);
      // Only these three articulated pieces need a midtone adjustment. Keep the
      // approved reference file intact and prepare each tile once, on first use.
      try {
        const pixels = c.getImageData(0, 0, w, h), data = pixels.data;
        if (name === "bPeek") {
          // The chin painting ends at the pencil. Its source crop also contains
          // a few unconnected backing texels and a small wedge below that line.
          for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
            const i=4*(y*w+x), chin=109.8-.0058*(x-50)**2;
            data[i+3] = data[i+3]<9 ? 0 : data[i+3]*(1-ease(chin-.35,chin+.8,y));
          }
        } else for (let i = 0; i < data.length; i += 4) {
          if (data[i+3] <= 220) continue;
          const r = data[i], g = data[i+1], b = data[i+2], lum = .299*r + .587*g + .114*b;
          const weight = ease(124,155,lum) * (1-ease(200,228,lum)) * ease(58,95,r-b)
            * ease(12,31,g-b) * ease(220,250,data[i+3]);
          for (let k = 0; k < 3; k++) data[i+k] += weight*shift[k];
        }
        c.putImageData(pixels, 0, 0);
        this.coatTiles.set(name, tile);
      } catch (e) {
        if (e.name !== "SecurityError") throw e;
        this.coatTiles.set(name, null);
      }
    }
    return this.coatTiles.get(name);
  }
  part(c, name, x, y, w, h, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
    if (this.probe) {
      if (this.probe.hit || c.globalAlpha < 0.15) return;
      const m = c.getTransform(),
        dx = this.probe.x - m.e,
        dy = this.probe.y - m.f;
      const det = m.a * m.d - m.b * m.c;
      if (det !== 0) {
        const u = ((m.d * dx - m.c * dy) / det - x) / w;
        const v = ((m.a * dy - m.b * dx) / det - y) / h;
        this.probe.hit = u >= u0 && u < u1 && v >= v0 && v < v1 && maskAt(this.hits[name], u, v);
      }
      return;
    }
    if(name==="standHalf") {
      const tile=this.motionPiece(name), size=this.parts.wash1_lift[2];
      return c.drawImage(tile.canvas,x+tile.x*w/size,y+tile.y*h/size,tile.canvas.width*w/size,tile.canvas.height*h/size);
    }
    if(name==="wash_earMid" && this.extra?.groom?.bridges)
      return c.drawImage(this.groomPaint.midCanvas(),x,y,w,h);
    const [u, v, sw, sh] = this.parts[name];
    const tile = this.coatTile(name);
    c.drawImage(
      tile || (this.extra?.extension?.parts[name] ? this.extra.extensionImage : this.extra?.parts[name] ? this.extra.image : this.atlas),
      (tile ? 0 : u) + sw * u0,
      (tile ? 0 : v) + sh * v0,
      sw * (u1 - u0),
      sh * (v1 - v0),
      x + w * u0,
      y + h * v0,
      w * (u1 - u0),
      h * (v1 - v0)
    );
  }
  stamp(c, name, x, y, width, ax = 0.5, ay = 1, angle = 0, sx = 1, sy = 1) {
    const rect = this.parts[name];
    const height = (width * rect[3]) / rect[2];
    c.save();
    c.translate(x, y);
    c.rotate(angle * rad);
    c.scale(sx, sy);
    this.part(c, name, -width * ax, -height * ay, width, height);
    c.restore();
  }
  front(c, p, body=true) {
    const draw = (name) => {
      const [x,y,w,h]=this.art.front[name];
      this.part(c,name,x,y,w,h);
    };
    const joint = (x, y, angle, sx, sy, fn) => {
      c.save();
      c.translate(x, y);
      c.rotate(angle * rad);
      c.scale(sx, sy);
      c.translate(-x, -y);
      fn();
      c.restore();
    };
    const alert = p.action === "alert" ? p.weight : 0;
    if(body)joint(0, -3, 0, 1 + 0.012 * p.press, 1 + 0.01 * p.breath - 0.03 * p.press, () => draw("fBody"));
    const liftHead = 5 * p.load + 4 * p.impact - 4 * p.rear + 4 * p.noseDown - 4 * alert;
    c.save();
    c.translate(-0.8 * p.press, liftHead + 2.9 * p.press - 1.35 * p.breath);
    joint(-17.5, -76.7, p.tilt - 0.6 * p.press, 1, 1, () => {
      const flat = p.press;
      if(this.wear!=="beehat" || this.probe) {
      joint(12, -164.7, 74 * flat + p.ear - 13 * alert + 7 * p.load, 1 - 0.27 * flat, 1 - 0.22 * flat, () =>
        draw("fRightEar")
      );
      joint(
        -44.9,
        -164.5,
        -78 * flat - p.ear * 0.42 + 14 * alert - 8 * p.load,
        1 - 0.21 * flat,
        1 - 0.2 * flat,
        () => draw("fLeftEar")
      );
      }
      if (this.poseHeadJoint || p.dressedPortrait) this.drawAccessories(c,{view:"front",dir:-1},p,null,"neck");
      joint(-18, -100, 0, 1 + 0.038 * p.chew, 1 - 0.012 * p.chew, () => draw("fHead"));
      c.save();
      c.translate(0, p.sniff * 0.58 + p.chew * 1.8);
      draw("fNose");
      c.restore();
      const lid = p.blink * (1 - alert);
      const opacity = c.globalAlpha;
      const eyeOffset = this.frontEyeOffset;
      for (const [name, x] of [
        ["Left", -58.5],
        ["Right", 20.8]
      ]) {
        if (eyeOffset) c.translate(eyeOffset[name], 0);
        c.globalAlpha = opacity * (1 - ease(0.5, 0.95, lid));
        if (c.globalAlpha > 0)
          joint(x, -131, 0, 1 + 0.15 * alert, 1 - 0.92 * lid, () => draw("f" + name + "Eye"));
        c.globalAlpha = opacity * ease(0.32, 0.84, lid);
        if (c.globalAlpha > 0) joint(x, -130, (name==="Left" ? 19 : -19)*(p.washSquint || 0), 0.79, p.washSquint ? -.42 : .87, () => draw("f" + name + "Lid"));
        if (eyeOffset) c.translate(-eyeOffset[name], 0);
      }
      c.globalAlpha = opacity;
      if (p.dressedPortrait) this.drawAccessories(c,{view:"front",dir:-1},p,null,"head");
      else if(this.poseHeadJoint) this.clothing(c,{view:"front",dir:-1},p,true);
    });
    c.restore();
  }
  back(c, p) {
    const look = p.peek,
      lift = 1.35 * p.breath,
      rear = this.art.rear;
    const patch = (name, x, y) => {
      const [dx, dy, w, h] = rear.boxes[name];
      this.part(c, name, x + dx, y + dy, w, h);
    };
    c.save();
    c.scale(1 - 0.04 * p.rear, 1 + 0.009 * p.breath + 0.045 * p.rear);
    if (p.rear > 0.02) {
      // Show the rounded toes already painted into the back drawing at liftoff.
      for (const sign of [-1, 1]) {
        c.save();
        c.translate(sign * 43, -5 + 10 * p.rear);
        c.scale(sign, 1);
        this.part(c, "bBody", -33, -139, 96, 139, 0.178, 0.895, 0.456, 1);
        c.restore();
      }
    }
    c.save();
    c.transform(1,0,-.27*look,1,-30.25*look,0);
    if (this.wear!=="beehat" || this.probe) {
      this.stamp(c, "bLeft", -29 + 5 * look, -148, 43, 0.5, 0.95, -7 - p.ear * 0.75 + look * 11 - p.stride * 4);
      this.stamp(c, "bRight", 27, -148, 43, 0.5, 0.94, 6 + p.ear + look * 16 + p.stride * 5);
    }
    c.restore();
    if (look > 0.001 && this.peekTorso===undefined) {
      try { this.peekTorso=new PeekTorso(this); }
      catch (error) {
        if(error.name!=="SecurityError")throw error;
        this.peekTorso=null;
      }
    }
    if (look > 0.001 && this.peekTorso) {
      this.peekTorso.draw(c,look,this.probe);
    } else {
      patch("bNape", -92, -rear.height);
      patch("bBody", -92, -rear.height);
      if(look>.5)patch("bPeek",-44,-167.7);
    }
    this.stamp(
      c,
      "bTail",
      2 + 2.0 * look,
      -39 - lift - 16 * p.rear + 5 * p.impact,
      53,
      0.51,
      0.53,
      -6 + p.tail + look * 8,
      1 + 0.02 * p.breath,
      1 - 0.012 * p.breath
    );
    c.restore();
  }
  neutral(c, face, p) {
    if (face.view === "front") this.front(c, p);
    else if (face.view === "back") this.back(c, p);
  }
  geometry(key, face, p) {
    if(key==="standHalf")return this.geometry("wash1_lift",face,p);
    const spec = this.extra.frames[key],
      [, , sw, sh] = this.parts[key];
    const w = spec.width,
      h = spec.height ?? (w * sh) / sw;
    const mirror = face.view === "side" && face.dir === 1 ? -1 : 1;
    if (key.startsWith("wash"))
      return { w, h, left: -w * spec.pivot[0], top: -h * spec.pivot[1], mirror: 1, sx: 1, sy: 1, lean: 0, dx: 0 };
    // A small forward lean about the planted back foot brings the drawn nose to the ball.
    // Shearing the whole inked silhouette leaves its toes on the ground.
    const nose = key === "noseLow" || (p.action === "chin" && key === "coatLoaf");
    const sx = nose ? 1 + 0.053 * p.push + 0.0022 * p.sniff : 1;
    const sy = 1 + (key === "onFlank" || key === "sploot" ? 0.009 : 0.006) * p.breath;
    const pin = key === "hopLand" ? (p.brace || 0) * p.planted : 0;
    const earSway = !nose && !key.startsWith("hop") ? p.ear * 0.0015 : 0;
    const lean = (p.action === "chin" && nose ? .19*p.push : 0) + earSway + (key === "stand" ? p.tilt * 0.004 : 0) + pin / h;
    const dx = pin + (1 - sx) * w * 0.33;
    return { w, h, left: -w * spec.pivot[0], top: -h * spec.pivot[1], mirror, sx, sy, lean, dx };
  }
  cel(c, key, face, p, detail = 1) {
    if (this.turnWear) {
      this.turnWear=false;
      const previousJoint=this.poseHeadJoint;
      this.poseHeadJoint=!key && face.view==="front" && this.wear!=="bunnyhoodie";
      try {
        this.cel(c,key,face,p,detail);
        if (!this.poseHeadJoint) this.clothing(c,face,p,false,key);
      } finally { this.turnWear=true; this.poseHeadJoint=previousJoint; }
      return;
    }
    if (this.wear==="bunnyhoodie" && this.extra?.extensionImage) key=this.coatKey(key,face,p);
    if (!key) return this.neutral(c,face,p);
    if(key==="wash_earMid" && !this.groomPaint)this.groomPaint=new GroomPaint(this,face,p);
    const g = this.geometry(key, face, p);
    c.save();
    c.transform(g.mirror * g.sx, 0, g.mirror * g.lean, g.sy, g.mirror * g.dx, 0);
    if (key === "hopGather") this.gather(c, g, p, detail);
    else {
      if (p.twist && (key === "hopAir" || key === "coatAir")) {
        this.airborne(c,key,g,p.twist);
      } else this.part(c,key,g.left,g.top,g.w,g.h);
      const lids=this.extra.frames[key]?.lids;
      if(lids && p.blink>0 && !this.probe){
        c.globalAlpha*=p.blink;
        for(const [name,x,y,w,h] of lids) c.drawImage(this.extra.extensionImage,...this.extra.extension.wear[name],
          g.left+x*g.w,g.top+y*g.h,w*g.w,h*g.h);
      }
    }
    c.restore();
  }
  airborne(c,key,g,twist) {
    // Bend the ears first, then shear the rump. Join both passes at integer
    // source pixels before the camera scales the cel; no seams cross the fur.
    const [sx,sy,w,h] = this.parts[key];
    const ear = Math.round(.24*h), hip = Math.round(.55*w);
    const shear = .30*twist, slope = -.31*twist, width = 1-.14*Math.abs(twist);
    const pad = Math.ceil(.25*Math.max(w,h));
    if (this.probe) {
      const point = new DOMPoint(this.probe.x,this.probe.y).matrixTransform(c.getTransform().inverse());
      let u=(point.x-g.left)*w/g.w, v=(point.y-g.top)*h/g.h;
      if (u>hip) { u=hip+(u-hip)/width; v-=slope*(u-hip); }
      if (v<ear) u-=shear*(v-ear);
      this.probe.hit ||= maskAt(this.hits[key],u/w,v/h);
      return;
    }
    const layers = this.airLayers ??= new Map();
    if (!layers.has(key)) {
      const surface = () => {
        const tile = document.createElement("canvas");
        tile.width = w+2*pad; tile.height = h+2*pad;
        return tile.getContext("2d");
      };
      layers.set(key,[surface(),surface()]);
    }
    const [ears,body] = layers.get(key);
    const img = this.extra.extension?.parts[key] ? this.extra.extensionImage : this.extra.image;
    for (const layer of [ears,body]) {
      layer.setTransform(1,0,0,1,0,0);
      layer.clearRect(0,0,layer.canvas.width,layer.canvas.height);
    }
    ears.setTransform(1,0,shear,1,pad-shear*ear,pad);
    ears.drawImage(img,sx,sy,w,ear,0,0,w,ear);
    ears.setTransform(1,0,0,1,pad,pad);
    ears.drawImage(img,sx,sy+ear,w,h-ear,0,ear,w,h-ear);
    const seam=hip+pad, height=ears.canvas.height, rest=ears.canvas.width-seam;
    body.drawImage(ears.canvas,0,0,seam,height,0,0,seam,height);
    body.setTransform(width,slope,0,1,seam*(1-width),-seam*slope);
    body.drawImage(ears.canvas,seam,0,rest,height,seam,0,rest,height);
    c.drawImage(body.canvas,g.left-pad*g.w/w,g.top-pad*g.h/h,
      body.canvas.width*g.w/w,body.canvas.height*g.h/h);
  }
  gather(c, g, p, detail) {
    const key = "hopGather";
    const ear = p.ear * 0.0045 * detail;
    if (Math.abs(ear) > 0.0002) {
      // Deform the top of the intact painting about a line above the crown. Ears and
      // face meet at the exact same coordinates, including when looking right.
      const split = 0.205;
      const hinge = g.top + g.h * split;
      c.save();
      c.transform(1, 0, ear, 1, -ear * hinge, 0);
      this.part(c, key, g.left, g.top, g.w, g.h, 0, 0, 1, split);
      c.restore();
      this.part(c, key, g.left, g.top, g.w, g.h, 0, split, 1, 1);
    } else this.part(c, key, g.left, g.top, g.w, g.h);
    const blink = p.blink * detail;
    if (blink > 0.001 && !this.probe && this.extra.blink) this.sideBlink(c, g, blink);
  }
  sideBlink(c, g, amount) {
    const { skin, offset, eye } = this.extra.blink;
    const [ax, ay, sw, sh] = this.parts.hopGather,
      [px, py] = offset,
      [, , pw, ph] = skin;
    const [ex, ey, ew, eh] = eye,
      t = ease(0, 1, amount),
      sy = 1 - 0.91 * t;
    const crease = ey + eh * 0.7;
    c.save();
    c.translate(g.left, g.top);
    c.scale(g.w / sw, g.h / sh);
    c.save();
    c.beginPath();
    c.ellipse(ex + ew / 2, ey + eh / 2, ew / 2 + 2, eh / 2 + 2, 0, 0, 2 * Math.PI);
    c.clip();
    c.drawImage(this.extra.image, ...skin, px, py, pw, ph);
    c.restore();
    const alpha = c.globalAlpha;
    const lid = ease(0.55, 0.93, t);
    if (lid < 1) {
      c.globalAlpha = alpha * (1 - lid);
      c.drawImage(this.extra.image, ax + px, ay + py, pw, ph, px, crease + (py - crease) * sy, pw, ph * sy);
    }
    if (lid > 0) {
      c.globalAlpha = alpha * lid;
      const width = ew * 1.2,
        height = (width * this.parts.fLeftLid[3]) / this.parts.fLeftLid[2];
      c.drawImage(
        this.atlas,
        ...this.parts.fLeftLid,
        ex + (ew - width) / 2,
        crease - height * 0.6,
        width,
        height
      );
    }
    c.restore();
  }
  marker(key, face, p, name) {
    const g = this.geometry(key, face, p);
    const half={nose:[.40,.45],head:[.415,.376],body:[.51,.72]};
    const [u, v] = (key==="standHalf"?half:this.extra.frames[key])[name];
    const x = g.left + g.w * u,
      y = g.top + g.h * v;
    return { x: g.mirror * (g.sx * x + g.lean * y + g.dx), y: g.sy * y };
  }
  register(a, before, b, after, mix, p) {
    const bothEyes = before.dir === after.dir && this.extra.frames[a]?.eye && this.extra.frames[b]?.eye;
    const head = (key, face) => {
      if (key) return this.marker(key, face, p, bothEyes ? "eye" : "head");
      return face.view === "back" ? { x: 0, y: -137 } : { x: -18, y: -117 };
    };
    const from = head(a, before),
      to = head(b, after);
    const width = (key) => (key ? this.extra.frames[key==="standHalf"?"wash1_lift":key].width : 208);
    const useNext = mix >= 0.5;
    const key = useNext ? b : a,
      at = useNext ? to : from;
    const widthAt = width(a) + (width(b) - width(a)) * mix;
    const hx = from.x + (to.x - from.x) * mix;
    const hy = from.y + (to.y - from.y) * mix;
    const sx = clamp(widthAt / width(key), 0.9, 1.1);
    // A single exposure passes through the moving head landmark. The ground pivot
    // stays planted. Even at half-roll there is only one pair of inked ears.
    return {
      key,
      face: useNext ? after : before,
      sx,
      sy: bothEyes ? clamp(hy / at.y, 0.87, 1.16) : clamp(hy / at.y, 0.9, 1.12),
      lean: clamp((hx - sx * at.x) / at.y, -0.2, 0.2)
    };
  }
  registered(c, a, before, b, after, mix, p) {
    const r = this.register(a, before, b, after, mix, p);
    c.save();
    c.transform(r.sx, 0, r.lean, r.sy, 0, 0);
    const detail = a === b ? 1 : ease(0.5, 1, Math.max(mix, 1 - mix));
    this.cel(c, r.key, r.face, p, detail);
    c.restore();
  }
  landmark(name, face, p, forceKey) {
    if(!forceKey && p.action==="groom2" && face.view==="side" && this.extra?.image){
      const hood=this.wear==="bunnyhoodie", key=hood?"coatSide":"hopGather";
      const g=this.geometry(key,face,p), [,,w,h]=this.parts[key];
      const marker=this.extra.frames[key][name], beat=washingBeat(p);
      const [px,py]=name==="eye"?eyeCentre(key):[marker[0]*w,marker[1]*h];
      const at=washPoint(px,py,washPose(hood,beat,w,h));
      const y=g.top+at.y*g.h/h;
      return {x:g.mirror*(g.left+at.x*g.w/w+g.lean*y),y:g.sy*y};
    }
    if (this.wear==="bunnyhoodie" && this.extra?.extensionImage) {
      const [a,b,mix]=poseCels(face,p);
      return this.marker(this.coatKey(forceKey || (mix<.5 ? a : b),face,p),face,p,name);
    }
    if (forceKey) return this.marker(forceKey, face, p, name);
    if (!this.extra?.frames) return null;
    const [a, b, mix] = poseCels(face, p);
    if (((p.action === "groom" || p.action === "stand") && face.view === "front") || p.wakeProgress!=null) {
      const rest = { nose: { x: -18, y: -102 }, head: { x: -18, y: -126 }, body: { x: 12, y: -56 } }[name];
      const start = a ? this.marker(a, face, p, name) : rest, end = b ? this.marker(b, face, p, name) : rest;
      const release = p.groomRelease || 0;
      return { x: (start.x + (end.x - start.x) * mix) * (1 - release) + rest.x * release,
        y: (start.y + (end.y - start.y) * mix) * (1 - release) + rest.y * release };
    }
    const key = mix < 0.5 ? a : b;
    if (!key) return null;
    const at = this.marker(key, face, p, name);
    if (a === b || mix === 0 || mix === 1) return at;
    const r = this.register(a, face, b, face, mix, p);
    return { x: at.x * r.sx + at.y * r.lean, y: at.y * r.sy };
  }
  rising(c,face,p,from,to,mix) {
    if(p.action==="stand"){
      const cache=this.standPaints??=new Map();
      if(!cache.has(from)){
        try{cache.set(from,new RegisteredRise(this,face,p,from,to));}
        catch(e){if(e.name!=="SecurityError")throw e;cache.set(from,null);}
      }
      const paint=cache.get(from);
      if(!paint)return this.registered(c,from,face,to,face,mix,p);
      c.save();
      if(to==="stand"){
        const g=this.geometry("stand",face,p),extension=g.h/this.extra.standRegistrationHeight;
        c.transform(1,0,mix*g.lean,1+mix*(extension*g.sy-1),0,0);
      }
      paint.draw(c,mix,this.probe);
      c.restore();
      return;
    }
    if(this.risePaint!==null && this.risePaint?.from!==from){
      try { this.risePaint=new RegisteredRise(this,face,p,from,to); }
      catch(error){
        if(error.name!=="SecurityError")throw error;
        this.risePaint=null;
      }
    }
    if(!this.risePaint)return this.registered(c,from,face,to,face,mix,p);
    c.save();
    if(face.view==="side" && face.dir===1)c.scale(-1,1);
    this.risePaint.draw(c,mix,this.probe);
    c.restore();
  }
  washFace(c,face,p) {
    const beat=washingBeat(p), t=beat.lift;
    if(t===0)return this.cel(c,"hopGather",face,p);
    const hood=this.wear==="bunnyhoodie", key=hood?"coatSide":"hopGather";
    const g=this.geometry(key,face,p), [,,w,h]=this.parts[key];
    const cache=this.washPaints??=new Map();
    if(!cache.has(key))cache.set(key,new SideWashPaint(this,key));
    const paint=cache.get(key);
    c.save();
    c.transform(g.mirror,0,g.mirror*g.lean,g.sy,0,0);
    c.translate(g.left,g.top); c.scale(g.w/w,g.h/h);
    paint.register(beat);
    paint.draw(c,"far",this.probe);
    paint.draw(c,"body",this.probe);
    c.restore();
    this.drawAccessories(c,face,p,key);
    c.save();
    c.transform(g.mirror,0,g.mirror*g.lean,g.sy,0,0);
    c.translate(g.left,g.top); c.scale(g.w/w,g.h/h);
    paint.draw(c,"near",this.probe);
    c.restore();
  }
  paint(c, face, p) {
    if (!this.extra?.frames) return this.neutral(c, face, p);
    if(p.action==="groom2" && face.view==="side" && this.extra.image)return this.washFace(c,face,p);
    if (this.wear==="bunnyhoodie" && this.extra.extensionImage) {
      const [a,b,mix]=poseCels(face,p);
      const start=this.coatKey(a,face,p), end=this.coatKey(b,face,p);
      if(start===end || mix===0 || mix===1) return this.cel(c,mix===1 ? end : start,face,p);
      return this.registered(c,start,face,end,face,mix,p);
    }
    if(p.action!=="groom") {this.groomPaint=null; this.groomHitPaint=null;}
    if(p.action==="stand" && !this.probe && p.phase<.045 && this.extra.layers){
      // Spread one-off preparation across the planted anticipation. The first
      // travelling frame no longer pays for decoding both registrations.
      if(!this.pieces?.has("standHalf"))this.motionPiece("standHalf");
      else if(!this.standBoundaries)this.standBoundaries=standingEdges(this.parts.wash1_lift[2]);
      else {
        this.standPaints??=new Map();
        for(const [from,to] of [[null,"standHalf"],["standHalf","stand"]]){
          if(this.standPaints.has(from))continue;
          try{this.standPaints.set(from,new RegisteredRise(this,face,p,from,to));}
          catch(e){if(e.name!=="SecurityError")throw e;this.standPaints.set(from,null);}
          break;
        }
      }
    } else if(p.action!=="stand" && this.standPaints) {
      this.standPaints=null;
      this.standBoundaries=null;
    }
    const [a, b, mix] = poseCels(face, p);
    if (p.action === "stand" && face.view === "front" && this.extra.groom && a!==b && mix>0 && mix<1) {
      return this.rising(c,face,p,a,b,mix);
    }
    if (p.wakeProgress != null && a!==b && mix>0 && mix<1) return this.rising(c,face,p,a,b,mix);
    if (p.action === "groom" && face.view === "front" && this.extra.groom) {
      const dressed=this.accessories?.length && this.extra.accessoriesImage && this.extra.groom.bridges?.headTravel;
      if (dressed && this.probe) {
        this.groomHitPaint ??= new GroomPaint(this,face,p);
        return this.groomHitPaint.play(c,p.phase,p.groomRelease || 0);
      }
      this.groomPaint ??= dressed ? new DressedGroomPaint(this,face,p) : new GroomPaint(this,face,p);
      return this.groomPaint.play(c,p.phase,p.groomRelease || 0);
    }
    if (a === b || mix === 0 || mix === 1) return this.cel(c, mix === 1 ? b : a, face, p);
    this.registered(c, a, face, b, face, mix, p);
  }
  setCompact(compact) {
    this.blendScale = compact ? 0.5 : 1.25;
    if (!this.mix) return;
    for (const c of [this.solo, this.mix]) {
      c.canvas.width = Math.ceil(320 * this.blendScale);
      c.canvas.height = Math.ceil(300 * this.blendScale);
    }
  }
  buffers() {
    if (this.mix) return;
    for (const name of ["solo", "mix"]) this[name] = document.createElement("canvas").getContext("2d");
    this.setCompact(this.blendScale === 0.5);
  }
  blend(c, mix, left, right) {
    if (this.probe) {
      if (mix < 0.85) left(c);
      if (mix > 0.15) right(c);
      return;
    }
    this.buffers();
    const solo = this.solo,
      sum = this.mix,
      k = this.blendScale,
      { width: w, height: h } = sum.canvas,
      ground = 276 * k;
    sum.clearRect(0, 0, w, h);
    sum.globalCompositeOperation = "lighter";
    for (const [paint, alpha] of [
      [left, 1 - mix],
      [right, mix]
    ]) {
      solo.clearRect(0, 0, w, h);
      solo.save();
      solo.translate(w / 2, ground);
      solo.scale(k, k);
      paint(solo);
      solo.restore();
      sum.globalAlpha = alpha;
      sum.drawImage(solo.canvas, 0, 0);
    }
    sum.globalAlpha = 1;
    c.drawImage(sum.canvas, -w / (2 * k), -ground / k, w / k, h / k);
  }
  paintTurn(c, turn, p) {
    const t = turnBlend(turn);
    if (turn.waking && this.extra?.frames) {
      this.registered(c, "loaf", turn.from, "sploot", turn.to, t, p);
      return;
    }
    if (this.extra?.frames && turn.from.view === "side" && turn.to.view === "side" && turn.from.dir !== turn.to.dir) {
      // A half-turn passes through the actual front drawing at the apex. Both
      // profiles stay rounded and use the same articulated path for hit testing.
      const u = turn.progress, front = { view: "front", dir: turn.to.dir };
      c.save();
      c.scale(1 - .075 * Math.sin(Math.PI * turn.air) ** 2, 1);
      if (u < .5) this.registered(c, "hopGather", turn.from, null, front, ease(.18, .49, u), p);
      else this.registered(c, null, front, "hopGather", turn.to, ease(.51, .82, u), p);
      c.restore();
      return;
    }
    const throughSide = this.extra?.frames && turn.from.view !== "side" && turn.to.view !== "side" && turn.from.view !== turn.to.view;
    c.save();
    // The back drawing is already narrower than the face. As the shoulder
    // turns into view, allow a little of its width at this intermediate angle.
    c.scale(throughSide ? 1 + .018 * Math.sin(Math.PI * turn.air) ** 2 : turnWidth(turn.air), 1);
    if (throughSide) {
      const side = { view: "side", dir: turn.to.dir };
      if (turn.progress < .5) this.registered(c,null,turn.from,"hopGather",side,ease(.18,.49,turn.progress),p);
      else this.registered(c,"hopGather",side,null,turn.to,ease(.51,.82,turn.progress),p);
    } else if (!t || t === 1) this.paint(c, t === 1 ? turn.to : turn.from, p);
    else if (turn.from.view === "side" || turn.to.view === "side") {
      // At maximum foreshortening, pass a single inked face through the turning head
      // landmark. Mixing both exposures here would briefly show two pairs of ears.
      const from = turn.from.view === "side" ? "hopGather" : null;
      const to = turn.to.view === "side" ? "hopGather" : null;
      this.registered(c, from, turn.from, to, turn.to, t, p);
    } else
      this.blend(
        c,
        t,
        (ctx) => this.paint(ctx, turn.from, p),
        (ctx) => this.paint(ctx, turn.to, p)
      );
    c.restore();
  }
  place(c, x, ground, size, p) {
    c.translate(x, ground - p.height * size);
    c.scale((size / 220) * (1 + p.squash * 0.55), (size / 220) * (1 - p.squash));
    c.rotate(p.pitch * rad);
  }
  contains(x, y, figure) {
    // Reuse the live joint transforms and small one-bit masks. This also works on file://
    // where the browser may forbid reading pixels from a canvas with local image textures.
    if (!this.hitContext) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      this.hitContext = canvas.getContext("2d");
    }
    const c = this.hitContext,
      { cx, ground, size, face, p } = figure,
      turn = p.turn;
    this.probe = { x, y, hit: false };
    c.save();
    this.place(c, cx, ground, size, p);
    if (turn) this.paintTurn(c, turn, p);
    else this.paint(c, face, p);
    const hit = this.probe.hit;
    this.probe = null;
    c.restore();
    return hit;
  }
  coatKey(key,face,p) {
    if (key?.startsWith("coat")) return key;
    if(key==="wash3_cheekUp" && p.phase*groomDuration>=1.73 && p.phase*groomDuration<=3.55){
      const t=(p.phase*groomDuration-1.73)*2/1.82%1;
      const idx=Math.round((.5-.5*Math.cos(2*Math.PI*t))*5);
      return idx===0 ? "coatwipe3" : idx===5 ? "coatwipe4" : "coatwipe34_"+idx;
    }
    if (key?.startsWith("wipe") || key?.startsWith("dig")) return "coat"+key;
    if (!key && face.view==="back") return p.peek>.64 ? "coatPeek" : p.peek>.18 ? "coatPeekMid" : "coatBack";
    const poses={hopGather:"Side",noseLow:"Loaf",hopLoad:"Load",hopAir:"Air",hopLand:"Land",
      loaf:"Loaf",sploot:"Sploot",onFlank:"Flank",halfRoll:"Roll",stand:"Stand",standHalf:"Half",
      stretchLow:"Sploot",stretchYawn:"Sploot",wash1_lift:"Half",wash2_paws:"Lick",
      wash3_cheekUp:"wipe3",wash4_cheekDown:"Rub",wash5_earReach:"Ear",wash6_earStroke:"Rub",wash_earMid:"Ear"};
    return "coat"+(poses[key] || (face.view==="side" ? "Side" : "Front"));
  }
  cloverImage(view) {
    // Make one small cached cutout per view. Feather the short stem where it
    // enters the coat, then put a close contact shadow behind the four leaves.
    const images = this.cloverImages ??= [];
    if (images[view]) return images[view];
    const [x,y] = accessoryRects.clover[view], [w,h] = cloverPins[view].crop;
    const leaf = document.createElement("canvas");
    leaf.width = w + 24;
    leaf.height = h + 24;
    const g = leaf.getContext("2d");
    g.drawImage(this.extra.accessoriesImage,x,y,w,h,12,12,w,h);
    g.globalCompositeOperation = "destination-in";
    const end = view === 1 ? h - 5 : h + 12;
    const tip = g.createLinearGradient(0,end-17,0,end);
    tip.addColorStop(0,"black");
    tip.addColorStop(1,"transparent");
    g.fillStyle = tip;
    g.fillRect(0,0,leaf.width,leaf.height);
    g.globalCompositeOperation = "destination-over";
    g.shadowOffsetY = 5;
    g.shadowBlur = 6;
    g.shadowColor = "rgba(65,35,9,.56)";
    g.drawImage(leaf,0,0);
    return images[view] = leaf;
  }
  dress(placed) {
    this.wear = placed.find(id => id === "bunnyhoodie" || id === "beehat");
    const items = placed.filter(id => Object.hasOwn(accessoryRects,id));
    if (this.groomPaint && String(items)!==String(this.accessories)) this.groomPaint=null;
    this.accessories = items;
  }
  drawAccessories(c, face, p, forceKey, layer="all") {
    if (!this.accessories?.length || !this.extra?.accessoriesImage || this.probe) return;
    const [a,b,mix] = poseCels(face,p);
    let from = a, to = b;
    if (this.wear === "bunnyhoodie") {
      from = this.coatKey(a,face,p);
      to = this.coatKey(b,face,p);
    }
    let key = forceKey === undefined ? (mix < .5 ? from : to) : forceKey;
    if (this.wear === "bunnyhoodie") key = this.coatKey(key,face,p);
    const sideWash = p.action === "groom2" && face.view === "side";
    c.save();
    if (forceKey === undefined && from !== to && mix > 0 && mix < 1 && !sideWash &&
        !(["stand","groom"].includes(p.action) && this.wear !== "bunnyhoodie") && !p.wakeProgress) {
      const reg = this.register(from,face,to,face,mix,p);
      c.transform(reg.sx,0,reg.lean,reg.sy,0,0);
    }
    let view = face.view === "back" ? 2 : 0;
    let eye = [-18.8,-131], crown = [-17,-167], neck = [-17,-81], shoulder = [61,-78];
    let eyeWidth = 138, neckWidth = 112, angle = 0, reverseLens = false, cheek;
    if (view === 2) {
      if (this.wear!=="bunnyhoodie") c.scale(1-.04*p.rear,1+.009*p.breath+.045*p.rear);
      crown = [6*p.peek,-164]; neck = [6*p.peek,-109]; shoulder = [35,-85];
    } else if (p.action==="stand" && face.view==="front" && forceKey===undefined && this.wear!=="bunnyhoodie") {
      // Interpolate both ends of each fitting on the same rise clock as the fur.
      // The half-rise uses the common wash plate, with its own seated jaw height.
      const fitting=(cel)=>{
        if(!cel)return [eye,crown,neck,shoulder,eyeWidth,neckWidth];
        const g=this.geometry(cel,face,p),half=cel==="standHalf";
        const f=half?fittings.wash:fittings.stand;
        const at=(u,v)=>{
          const y=g.top+v*g.h;
          return [g.left+u*g.w+g.lean*y,g.sy*y];
        };
        return [at(f[1],f[2]),at(f[5],f[6]),at(f[7],half ? .61 : f[8]),
          at(half ? .62 : .59,half ? .60 : .55),f[3]*g.w,f[9]*g.w];
      };
      const left=fitting(from),right=fitting(to),lerp=(u,v)=>u+(v-u)*mix;
      [eye,crown,neck,shoulder]=left.slice(0,4).map((point,i)=>point.map((value,k)=>lerp(value,right[i][k])));
      eyeWidth=lerp(left[4],right[4]);neckWidth=lerp(left[5],right[5]);
      cheek=cheeks.stand.map(([x,y])=>[eye[0]+(x/100-.421)*eyeWidth/.69,
        eye[1]+(y/100-.28)*(neck[1]-eye[1])/(.51-.28)]);
    } else if (key) {
      const g = this.geometry(key,face,p);
      c.transform(g.mirror*g.sx,0,g.mirror*g.lean,g.sy,g.mirror*g.dx,0);
      const frame = this.extra.frames[key] || this.extra.frames.wash1_lift;
      const fit = fittings[key] || (key.startsWith("dig") ? fittings.dig : fittings.wash);
      const point = (u,v) => [g.left+u*g.w,g.top+v*g.h];
      const outline=cheeks[key] || (key.startsWith("dig") ? cheeks.dig : null);
      cheek=outline?.map(([x,y])=>point(x/100,y/100));
      view = fit[0]; eye = point(fit[1],fit[2]); eyeWidth = fit[3]*g.w; angle = fit[4]*rad;
      crown = point(fit[5],fit[6]); neck = point(fit[7],fit[8]); neckWidth = fit[9]*g.w;
      shoulder = point(frame.body[0]+.04,frame.body[1]-.19);
      if (key.startsWith("coat")) {
        const lids = frame.lids || [];
        view = lids.length === 1 || face.view === "side" ? 1 : 0;
        if (lids.length) {
          const eyes = lids.map(([,x,y,w,h]) => point(x+w/2,y+h/2));
          eye = eyes[0];
          if (eyes.length === 2) {
            view = 0;
            eye = [(eyes[0][0]+eyes[1][0])/2,(eyes[0][1]+eyes[1][1])/2];
            eyeWidth = Math.hypot(eyes[0][0]-eyes[1][0],eyes[0][1]-eyes[1][1])*1.83;
            angle = Math.atan2(eyes[1][1]-eyes[0][1],eyes[1][0]-eyes[0][0]);
          } else eyeWidth = g.w*.40;
        } else {
          const centre = key.startsWith("coatdig") ? [.195+(frame.head[0]-.27),.60]
            : key.startsWith("coatwipe") ? [frame.head[0]-.03,frame.head[1]-.07] : frame.head;
          eye = point(...centre);
          eyeWidth = g.w*(key.startsWith("coatwipe") ? .29 : view===1 ? .34 : .53);
        }
        if (key === "coatFlank") {angle=-1.77; eyeWidth=g.w*.255;}
        if (key === "coatRoll") reverseLens = true;
        if (hoodGlasses[key]) {
          const [profile,x,y,width,degrees]=hoodGlasses[key];
          view=profile; eye=point(x,y); eyeWidth=g.w*width; angle=degrees*rad;
        }
      }
      if (sideWash) {
        const [,,w,h] = this.parts[key], beat = washingBeat(p), pose = washPose(this.wear==="bunnyhoodie",beat,w,h);
        const deform = ([x,y]) => {
          const at = washPoint((x-g.left)*w/g.w,(y-g.top)*h/g.h,pose);
          return point(at.x/w,at.y/h);
        };
        eye = deform(eye); crown = deform(crown); neck = deform(neck); shoulder = deform(shoulder);
        if (cheek) cheek=cheek.map(deform);
        angle += (riseDegrees*beat.lift-beat.dip)*rad;
      } else if (this.wear !== "bunnyhoodie" && (p.action === "stand" || p.action === "groom") && from !== to) {
        const head = this.landmark("head",face,p), fixed = this.marker(key,face,p,"head");
        c.translate(head.x-fixed.x,head.y-fixed.y);
      }
    }
    const paint = (id, anchor, width, offsetX, offsetY, rotation=angle, flatten=1, underCheek=false) => {
      const rect = accessoryRects[id][view];
      if (!rect) return;
      let height = width * rect[3]/rect[2] * flatten;
      if ((id === "scarf" || id === "collar") && Math.abs(rotation)<.8) {
        // The side fringe hangs at the throat, which moves down as the head rotates.
        const tipX=view===1 ? .12 : id==="scarf" ? .77 : .5;
        const clearance=-anchor[1]-2-Math.sin(rotation)*width*(tipX-offsetX);
        height=Math.min(height,Math.max(1,clearance/(Math.cos(rotation)*(1-offsetY))));
      }
      c.save(); c.translate(...anchor); c.rotate(rotation);
      if (id === "glasses" && reverseLens) c.scale(-1,1);
      if (id === "headapple") {
        // The transparent tufts in the fruit expose the moving crown through this contact shadow.
        c.save();
        const contact=view===1 ? .794 : .828;
        c.translate(0,height*(contact-offsetY)); c.scale(width*.44,height*.078);
        const hollow=c.createRadialGradient(0,0,0,0,0,1);
        hollow.addColorStop(0,"rgba(91,40,13,.46)");
        hollow.addColorStop(.64,"rgba(124,57,25,.21)");
        hollow.addColorStop(1,"rgba(124,57,25,0)");
        c.fillStyle=hollow; c.fillRect(-1,-1,2,2); c.restore();
      }
      const [x,y,w,h]=rect;
      c.drawImage(this.extra.accessoriesImage,x,y+(underCheek ? underCheekOffset : 0),w,h,-width*offsetX,-height*offsetY,width,height);
      c.restore();
    };
    if (layer !== "head") {
      const id=this.accessories.find(item=>item==="collar" || item==="scarf");
      if (id) {
        const neckFit=p.action==="stand" && this.wear!=="bunnyhoodie" ? 1-.14*(p.standRise??p.weight) : 1-.10*(p.groomLift||0);
        const width=neckWidth*neckFit*(id==="collar" ? 1.55 : 1.39);
        const neckAngle=angle+(view===1 ? -.14 : key==="sploot" ? -.35 : 0);
        const band=(tucked=false)=>paint(id,neck,width,.5,view===1 ? .47 : view===2 ? .42 : .25,neckAngle,view===2 ? .72 : .88,tucked);
        if (cheek) {
          // The far lip sinks under the muzzle while the studs and knit project forward.
          const jaw=cheekPath(cheek);
          c.save(); c.clip(jaw); band(true); c.restore();
          jaw.rect(-512,-512,1024,1024);
          c.save(); c.clip(jaw,"evenodd"); band(); c.restore();
        } else band();
      }
    }
    if (layer !== "neck") for (const id of this.accessories) {
      if (id === "glasses") paint(id,eye,eyeWidth*(view===1 ? 1.19 : 1.21),view===1 ? .179 : .5,.43,angle-.023,view===1 ? .72 : .79);
      if (id === "headapple") paint(id,crown,42,.5,.73,angle+.004*p.ear+.035*(p.twist || 0));
      if (id === "kiwitag") paint(id,[crown[0],crown[1]+11],38,.5,.46,angle-.17,.76);
      if (id === "clover") {
        paint(id,crown,31,.67,.91,angle-.25);
        paint(id,shoulder,30,.48,.48,.38+.03*p.breath);
      }
    }
    c.restore();
  }
  clothing(c,face,p,neutralHead=false,forceKey) {
    const layeredWash = face.view==="side" && p.action==="groom2" && washingBeat(p).lift>0;
    const dressedGroom = p.action==="groom" && this.wear!=="bunnyhoodie" && this.groomPaint instanceof DressedGroomPaint;
    if ((!this.poseHeadJoint || neutralHead) && !layeredWash && !dressedGroom) this.drawAccessories(c,face,p,forceKey,neutralHead ? "head" : "all");
    if (this.wear!=="beehat" || !this.extra?.extensionImage || this.probe || (this.poseHeadJoint && !neutralHead)) return;
    const side=face.view==="side" || p.action==="loaf" || forceKey==="loaf", back=face.view==="back";
    const view=back ? 2 : side ? 1 : 0;
    const head=this.landmark("head",face,p,forceKey) || {x:back ? 18*p.peek : -20,y:back ? -138 : -123};
    const low=["dig","loaf","sploot","flop","stretch","sniff","nudge"].includes(p.action);
    const scale=p.action==="stand" ? .88 : 1;
    c.save();
    c.translate(head.x,head.y);
    c.scale(face.view==="side" && face.dir===1 ? -scale : scale,scale);
    if(p.action==="flop" && p.phase>.16)c.rotate(-1.38);
    if(!neutralHead && !side && !back)c.rotate((p.tilt||0)*rad);
    const beat=p.action==="groom2" && side && !forceKey ? washingBeat(p) : null;
    const washTilt=beat ? (riseDegrees*beat.lift-beat.dip)*rad : 0;
    if(washTilt)c.rotate(washTilt);
    if(side)c.translate(14,1);
    const w=back ? 118 : side ? 102 : 119;
    const h=side?62:73, y=-(back ? 88 : side ? (low?67:78) : 102);
    const [u,v,sw,sh]=this.extra.extension.wear["hat"+view];
    const cut=Math.floor(sh*.43), hinge=y+h*cut/sh;
    // The brim stays planted. Shear only the yarn stem and pom above it.
    c.save();
    const sway=.046*p.breath+.14*p.height+.002*p.tilt;
    c.transform(1,0,sway,1,-sway*hinge,0);
    c.drawImage(this.extra.extensionImage,u,v,sw,cut,-w*.5,y,w,hinge-y);
    c.restore();
    c.drawImage(this.extra.extensionImage,u,v+cut,sw,sh-cut,-w*.5,hinge,w,y+h-hinge);
    // The lower half of each ear is inside the cap. Clip the exposed
    // portion to the curved lip of its own opening in cap coordinates.
    const earAt=(name,cx,cy,width,angle)=>{
      c.save();
      c.translate(cx,cy);
      c.beginPath();c.moveTo(-95,-115);c.lineTo(115,-115);c.lineTo(115,-7);
      c.lineTo(width*.28,-3);c.quadraticCurveTo(0,6,-width*.30,-2);
      c.lineTo(-95,-6);c.closePath();c.clip();
      this.stamp(c,name,0,4,width,.5,.91,angle);
      c.restore();
    };
    if(neutralHead || back){
      const left=back ? "bLeft" : "fLeftEar", right=back ? "bRight" : "fRightEar";
      earAt(left,-w*.28,y+h*.49,back?33:32,-8-(p.ear||0)*.45);
      earAt(right,w*.27,y+h*.50,back?32:31,8+(p.ear||0)*.50);
    } else {
      // Side-view paintings already contain the laid-back ears. Expose their
      // actual fur through the near socket, in the very same pose transform.
      c.save();
      c.beginPath();
      if(side){
        c.moveTo(-w*.16,y+h*.44);c.quadraticCurveTo(-w*.04,y+h*.60,w*.08,y+h*.48);
        c.lineTo(w*.77,y+h*.03);c.lineTo(w*.8,y-h*.6);c.lineTo(-w*.12,y-h*.6);c.closePath();
      } else {
        for(const offset of [-.28,.27]){
          const x=w*offset, lip=y+h*.50;
          c.moveTo(x-w*.13,lip-6);c.quadraticCurveTo(x,lip+6,x+w*.13,lip-5);
          c.lineTo(x+w*.24,y-h*.40);c.lineTo(x-w*.24,y-h*.40);c.closePath();
        }
      }
      c.clip();
      if(side)c.translate(-14,-1);
      if(washTilt)c.rotate(-washTilt);
      if(p.action==="flop" && p.phase>.16)c.rotate(1.38);
      if(!side)c.rotate(-(p.tilt||0)*rad);
      c.scale(face.view==="side" && face.dir===1 ? -1/scale : 1/scale,1/scale);
      c.translate(-head.x,-head.y);
      if(forceKey)this.cel(c,forceKey,face,p);else this.paint(c,face,p);
      c.restore();
    }
    // The bent antenna passes in front of the far ear.
    const tip=Math.floor(sh*.29);
    c.save();c.transform(1,0,sway,1,-sway*hinge,0);
    c.drawImage(this.extra.extensionImage,u,v,sw,tip,-w*.5,y,w,h*tip/sh);
    c.restore();
    c.restore();
  }
  draw(c, x, ground, size, face, p, turn) {
    c.save();
    this.place(c, x, ground, size, p);
    const facing = face;
    const neutralFront = (this.wear !== "bunnyhoodie" && (this.wear || this.accessories?.length)) && !turn && !["groom","groom2","stand"].includes(p.action) && facing.view==="front" && poseCels(facing,p).every((v,i)=>i===2 || !v);
    this.poseHeadJoint = neutralFront;
    if (turn) {
      this.turnWear = Boolean(this.wear==="beehat" || this.accessories?.length);
      try { this.paintTurn(c,turn,p); } finally { this.turnWear=false; }
    } else {
      this.paint(c,face,p);
      this.clothing(c,facing,p);
    }
    this.poseHeadJoint = false;
    const burst=p.action==="dig" ? diggingBeat(p.phase*digDuration,p.digAngle).burst : -1;
    if (burst>=0 && !p.groomRelease) {
      c.scale(-face.dir,1);
      for(let i=0;i<3;i++){
        const t=(burst*7+i/3)%1;
        c.globalAlpha=.38*(1-t);
        c.strokeStyle=this.snow?"#fffaf1":"#d3b694"; c.lineWidth=1.5; c.lineCap="round";
        const offset=5*Math.sin((p.digAngle || 0)*rad)/Math.sin(7.5*rad);
        const dx=-86+offset+42*t, dy=1+.42*offset-12*Math.sin(t*Math.PI);
        c.beginPath();c.moveTo(dx,dy);c.quadraticCurveTo(dx+3,dy-2,dx+6,dy-1.5);c.stroke();
      }
    }
    c.restore();
  }
}

// Dress the registered portrait and the clean chest plate before the groom
// painter lays down the moving palms. Its caches live for one outfit only.
class DressedGroomPaint extends GroomPaint {
  constructor(rig,face,p) {
    super(rig,face,p);
    this.calm.dressedPortrait=true;
  }
  dressCoat(c) {
    const plate=c.canvas;
    const {w,h,left,top}=this.geometry, rig=this.rig;
    const [dx,dy]=this.guide.bridges.headTravel;
    const register=ctx=>{
      ctx.translate(dx,dy);ctx.scale(plate.width/w,plate.height/h);ctx.translate(-left,-top);
    };
    if(!this.neckBand && rig.accessories.some(id=>id==="collar" || id==="scarf")){
      // Cut the band with the actual cheek alpha before adding it to the coat.
      const band=document.createElement("canvas");
      band.width=plate.width;band.height=plate.height;
      const ctx=band.getContext("2d");
      register(ctx);
      rig.drawAccessories(ctx,this.face,{...this.calm,groomLift:1},null,"neck");
      ctx.globalCompositeOperation="destination-out";
      rig.part(ctx,"fHead",...rig.art.front.fHead);
      this.neckBand=band;
    }
    if(this.neckBand)c.drawImage(this.neckBand,0,0);
    c.save();register(c);
    rig.drawAccessories(c,this.face,this.calm,null,"head");
    c.restore();
  }
}
export { Puppet, clamp, ease, readMasks, maskAt };
