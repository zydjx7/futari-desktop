// Leave a little more space in front of the rabbit while keeping ears and feet in frame.
export function rabbitPortrait(pixels, width, height, left, top, extent, facing) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3] < 24) continue;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
  }
  if (x1 < x0) return null;
  const w = (x1 - x0 + 1) * extent / width;
  const h = (y1 - y0 + 1) * extent / height;
  const side = 1.32 * Math.max(w, h);
  return {
    x: left + (x0 * extent / width) + w / 2 + facing * side * 0.04,
    y: top + (y0 * extent / height) + h / 2 - side * 0.02,
    side,
  };
}

export function clearPack(strip = false, pointToWalk = false) {
  return {
    floor: () => (strip ? 0.77 : pointToWalk ? 0.01 : 0.25),
    depth: () => 0.75,
    wander(i, x) {
      if (i % 5 === 1) return { key: "peek" };
      if (i % 5 === 3) return { key: "back" };
      const xx =
        x > 0.5 ? 0.12 + Math.random() * 0.24 : 0.62 + Math.random() * 0.24;
      return {
        key: "go",
        x: xx,
        y: strip ? 0.78 : 0.3 + Math.random() * 0.6,
        gait: i % 3 === 0 ? "walk" : "hop",
        after: i % 3 === 1 ? "rest" : "peek",
      };
    },
  };
}
// One CSS-pixel reference for the pet and its furniture across desktop backgrounds.
export function desktopSize(width, height, percent = 100) {
  return Math.max(48, Math.min(82, width * 0.1, height * 0.13)) *
    Math.max(50, Math.min(200, percent)) / 100;
}

// Foot of the resting pose, measured in each illustration's local square.
// Use the same point for voluntary naps, the sleep button and edge clamping.
const nestAnchors = {
  bed:      [.50, .63],
  toastbed: [.46, .60],
  knitbed:  [.50, .54],
  lacebed:  [.50, .56],
  earbed:   [.39, .805],
};

export const isNest = name => Object.hasOwn(nestAnchors, name);
export const nestRestFraction = name => nestAnchors[name][1];
export const nestRestX = name => nestAnchors[name][0];

// Only the occupied shelter travels with a floating rabbit. Keep a small
// exit margin so the breathing motion cannot toggle its window every frame.
export function occupiedShelter(things, x, ground, sleeping, previous) {
  const bed = things.find(o => isNest(o.name) && o.name === sleeping);
  if (bed) return bed.name;
  return things.find(o => {
    const nest = isNest(o.name);
    if (!nest && o.name !== "tent" && o.name !== "cage") return false;
    const extra = previous === o.name ? .05 : 0;
    const u = (x - o.x) / o.w, v = (ground - o.y) / o.h;
    const center = o.name === "cage" ? .48 : .5;
    return Math.abs(u - center) < (nest ? .44 : .39) + extra &&
      v >= (nest ? .4 : .48) - extra && v <= (nest ? 1 : 1.18) + extra;
  })?.name ?? null;
}

export function nestDestination(nest, width, height) {
  const [u,v] = nestAnchors[nest.name] ?? [.5,.72];
  return { key: "go", x: (nest.x + nest.w * u) / width, y: (nest.y + nest.h * v) / height };
}

export function field(view, width, height, ratio) {
  const { screen, work } = view.display,
    s = view.settings;
  const workBox = {
    x: (work.x - screen.x) / ratio,
    y: (work.y - screen.y) / ratio,
    w: work.w / ratio,
    h: work.h / ratio,
  };
  const base = desktopSize(width, height, s.rabbit_scale);
  if (view.playMode || s.mode === "desktop" || s.patrol === "full")
    return { ...workBox, size: base, strip: false };
  if (s.patrol === "taskbar") {
    return {
      x: workBox.x,
      y: workBox.y + workBox.h - base * 1.65,
      w: workBox.w,
      h: base * 1.65,
      size: base,
      strip: true,
    };
  }
  if (s.patrol === "corner") {
    const w = Math.min(330, workBox.w),
      h = Math.min(216, workBox.h);
    return {
      x: workBox.x + workBox.w - w,
      y: workBox.y + workBox.h - h,
      w,
      h,
      size: base,
      strip: false,
    };
  }
  if (s.patrol === "custom" && s.fence) {
    const f = s.fence,
      w = f.w * width,
      h = f.h * height;
    return {
      x: f.x * width,
      y: f.y * height,
      w,
      h,
      size: base,
      strip: false,
    };
  }
  return { ...workBox, size: base, strip: false };
}
export function location(field, x, y) {
  const pad = Math.min(field.w * 0.45, field.size * 0.74),
    head = Math.min(field.h - 1, field.size * 1.35);
  return {
    x: field.x + pad + x * (field.w - 2 * pad),
    ground: field.y + (field.strip ? field.h : head + y * (field.h - head)),
  };
}
export function inverse(field, x, y) {
  const pad = Math.min(field.w * 0.45, field.size * 0.74),
    head = Math.min(field.h - 1, field.size * 1.35);
  return {
    x: Math.max(
      0.01,
      Math.min(0.99, (x - field.x - pad) / Math.max(1, field.w - 2 * pad)),
    ),
    y: field.strip
      ? 0.78
      : Math.max(
          0.01,
          Math.min(0.98, (y - field.y - head) / Math.max(1, field.h - head)),
        ),
  };
}
// Each run is inward-rounded. Transparent gaps between ears stay open to other applications.
export function alphaRuns(pixels, n, cssW, cssH, dpr, occludes) {
  const w = Math.round(cssW * dpr),
    h = Math.round(cssH * dpr),
    rows = [],
    prev = new Map();
  for (let y = 0; y < n; y++) {
    const top = Math.round((y * h) / n),
      bottom = Math.round(((y + 1) * h) / n);
    if (top === bottom) continue;
    const next = new Map();
    for (let x = 0; x < n; ) {
      const on = (i) =>
        pixels[4 * (y * n + i) + 3] > 36 &&
        !occludes?.((i + 0.5) / n, (y + 0.5) / n);
      if (!on(x)) {
        x++;
        continue;
      }
      const start = x++;
      while (x < n && on(x)) x++;
      const l = Math.ceil((start * w) / n),
        r = Math.floor((x * w) / n);
      if (r <= l) continue;
      const key = l + "," + r;
      let row = prev.get(key);
      if (row && row[3] === top) row[3] = bottom;
      else {
        row = [l, top, r, bottom];
        rows.push(row);
      }
      next.set(key, row);
    }
    prev.clear();
    for (const [k, v] of next) prev.set(k, v);
  }
  return { w, h, rows };
}
export function alphaRunsBox(pixels, cols, rowsN, cssW, cssH, dpr) {
  const w = Math.max(1, Math.round(cssW * dpr)),
    h = Math.max(1, Math.round(cssH * dpr)),
    rows = [],
    prev = new Map();
  for (let y = 0; y < rowsN; y++) {
    const top = Math.round((y * h) / rowsN),
      bottom = Math.round(((y + 1) * h) / rowsN);
    if (top === bottom) continue;
    const next = new Map();
    for (let x = 0; x < cols; ) {
      if (pixels[4 * (y * cols + x) + 3] <= 36) {
        x++;
        continue;
      }
      const start = x++;
      while (x < cols && pixels[4 * (y * cols + x) + 3] > 36) x++;
      const l = Math.ceil((start * w) / cols),
        r = Math.floor((x * w) / cols);
      if (r <= l) continue;
      const key = l + "," + r;
      let row = prev.get(key);
      if (row && row[3] === top) row[3] = bottom;
      else {
        row = [l, top, r, bottom];
        rows.push(row);
      }
      next.set(key, row);
    }
    prev.clear();
    for (const [k, v] of next) prev.set(k, v);
  }
  return { w, h, rows };
}

// Each native panel has its own origin. Keep gaps transparent even when the
// rabbit and a much larger furnishing share a floating panel.
export function combineHits(parts) {
  let x = Infinity, y = Infinity, right = -Infinity, bottom = -Infinity;
  const rows = [];
  for (const part of parts) {
    if (!part) continue;
    for (const [l,t,r,b] of part.rows) {
      const run = [part.x+l,part.y+t,part.x+r,part.y+b];
      x = Math.min(x,run[0]); y = Math.min(y,run[1]);
      right = Math.max(right,run[2]); bottom = Math.max(bottom,run[3]);
      rows.push(run);
    }
  }
  if (!rows.length) return {x:0,y:0,w:1,h:1,rows};
  for (const row of rows) {
    row[0]-=x; row[1]-=y; row[2]-=x; row[3]-=y;
  }
  return {x,y,w:right-x,h:bottom-y,rows};
}

export function hitContains(hit, px, py) {
  const x = px-hit.x, y = py-hit.y;
  return hit.rows.some(([l,t,r,b]) => x>=l && x<r && y>=t && y<b);
}
