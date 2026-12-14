import rects from "./vendor/art/accessories-layout.client.js";

// Use the same sampled bone as the first crown vertex. Front plates have a
// single rigid joint. The profile blends two weighted meshes during a wash.
// All offsets are in the unmirrored rig so both directions use the same fit.
function headFrame({layers, joints}) {
  let weight = 0, x = 0, y = 0, angle = 0;
  for (const { anchor, xy, bind, opacity } of layers) {
    if (anchor !== "head" || opacity <= 0) continue;
    const j = 6 * bind[1];
    angle += opacity * Math.atan2(-joints[j+2], joints[j]);
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    for (let i = 0; i < xy.length; i += 2) {
      l = Math.min(l, xy[i]); r = Math.max(r, xy[i]);
      t = Math.min(t, xy[i+1]); b = Math.max(b, xy[i+1]);
    }
    weight += opacity;
    x += opacity * (l + r) / 2;
    y -= opacity * (t + b) / 2;
  }
  return weight && {x:x/weight, y:y/weight, angle:angle/weight};
}

export function paintWardrobe(rabbit, book, frame, name, paint) {
  const {layers, light} = frame;
  const items = rabbit.accessories || [];
  const hat = rabbit.wear === "beehat";
  if (!hat && !items.length) return paint(book,frame);
  const head = headFrame(frame);
  if (!head) return paint(book,frame);
  const side = name === "groom2", hood = rabbit.wear === "bunnyhoodie";
  const neck = items.find(id => id === "collar" || id === "scarf");
  const headIndex = layers.findIndex(l => l.anchor === "head");
  // Front paws pass in front of the muzzle. A hood has a painted-in nose,
  // and the last set of glove meshes begins at 217 in the front atlas.
  let end = layers.length;
  if (name === "groom" || side) {
    const glove = hood && !side ? layers.findIndex(l => l.bind === book.data.shapes[217]?.bind)
      : layers.map(l => l.anchor).lastIndexOf("nose") + 1;
    if (glove > headIndex) end = glove;
  }
  const ctx = rabbit.outfitLayer ??= document.createElement("canvas").getContext("2d");
  function draw(start, stop) {
    if (stop <= start) return;
    const part = paint(book,{layers:layers.slice(start,stop),light});
    if (ctx.canvas.width !== part.width || ctx.canvas.height !== part.height) {
      ctx.canvas.width = part.width;
      ctx.canvas.height = part.height;
    }
    if (!start) ctx.clearRect(0,0,part.width,part.height);
    ctx.drawImage(part,0,0);
  }
  function atHead(fn) {
    ctx.save();
    const ratio = ctx.canvas.width / 370;
    ctx.scale(ratio,ratio);
    ctx.translate(185+head.x,354+head.y);
    ctx.rotate(head.angle);
    fn();
    ctx.restore();
  }
  function item(id,x,y,w,ax,ay,rotation=0,flatten=1) {
    const rect = rects[id][side ? 1 : 0];
    if (!rect) return;
    const h = w * rect[3] / rect[2] * flatten;
    ctx.save();
    ctx.translate(x,y); ctx.rotate(rotation);
    ctx.drawImage(rabbit.extra.accessoriesImage,...rect,-ax*w,-ay*h,w,h);
    ctx.restore();
  }
  if (neck) {
    draw(0,headIndex);
    atHead(() => item(neck,side ? 13 : 0,side ? 38 : 43,
      (neck === "scarf" ? 148 : 158) * (side ? .8 : 1),.5,side ? .44 : .25,side ? -.14 : 0,.88));
  }
  draw(neck ? headIndex : 0,end);
  atHead(() => {
    if (hat) {
      const rect = rabbit.extra.extension.wear[side ? "hat1" : "hat0"];
      ctx.drawImage(rabbit.extra.extensionImage,...rect,side ? -42 : -59,side ? -82 : -94,
        side ? 100 : 118,side ? 61 : 70);
    }
    for (const id of items) {
      if (id === "glasses") {
        if (side) item(id,hood ? -11 : -21,-6,78,.179,.43,-.023,.72);
        else item(id,0,hood ? -10 : -7,hood ? 124 : 158,.5,.43,-.023,.79);
      }
      if (id === "kiwitag") item(id,0,-32,38,.5,.46,-.17,.76);
      if (id === "headapple") item(id,0,-43,42,.5,.73);
      if (id === "clover") {
        item(id,0,-43,31,.67,.91,-.25);
        item(id,side ? 42 : 58,48,30,.48,.48,.38);
      }
    }
  });
  draw(end,layers.length);
  return ctx.canvas;
}
