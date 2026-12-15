// Software path for WebViews with GPU rendering disabled. Match the premultiplied
// texture sampling and use half-open scan lines to avoid seams at shared edges.
function pixels(image, lightOffset) {
  const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, w, h).data;
  canvas.width = canvas.height = 1;
  for (let n = 0; n < data.length; n += 4) {
    const a = data[n + 3] / 255;
    data[n] *= a;
    data[n + 1] *= a;
    data[n + 2] *= a;
  }
  return { data, w, h, lit: (lightOffset || 0) * w * 4 };
}

function texturePixel(dst, pos, src, u, v, tint, opacity, rgb) {
  const { data, w, h } = src;
  // Match CLAMP_TO_EDGE for close-fitting textures such as the ear pin.
  // The first sample can be half a texel outside on either axis.
  const x = Math.floor(u), y = Math.floor(v);
  const at = (w * Math.max(0, y) + Math.max(0, x)) * 4;
  const right = x < 0 || x >= w - 1 ? 0 : 4;
  const down = y < 0 || y >= h - 1 ? at : at + 4 * w;
  const fx = u - x, fy = v - y;
  const a = opacity * (1 - fx) * (1 - fy), b = opacity * fx * (1 - fy);
  const c = opacity * (1 - fx) * fy, d = opacity * fx * fy;
  const alpha = data[at + 3] * a + data[at + right + 3] * b + data[down + 3] * c + data[down + right + 3] * d;
  if (alpha < .5) return;
  const remaining = 1 - alpha / 255;
  for (let n = 0; n < 3; n++) {
    const i = at + n, j = down + n;
    let color = data[i] * a + data[i + right] * b + data[j] * c + data[j + right] * d;
    if (tint) {
      const k = i + src.lit, l = j + src.lit;
      const full = data[k] * a + data[k + right] * b + data[l] * c + data[l + right] * d;
      color += (full - color) * tint;
    }
    if (rgb) color *= rgb[n] / 255;
    dst[pos + n] = color + remaining * dst[pos + n];
  }
  dst[pos + 3] = alpha + remaining * dst[pos + 3];
}

function raster(frame, src, layer, light, factor) {
  const { xy, uv, tri, fur, opacity, fade, tint: rgb } = layer;
  const { width, height, data } = frame;
  const tint = fur ? light : 0;
  for (let n = 0; n < tri.length; n += 3) {
    let i = 2 * tri[n], j = 2 * tri[n + 1], k = 2 * tri[n + 2];
    if (xy[i + 1] < xy[j + 1]) [i, j] = [j, i];
    if (xy[j + 1] < xy[k + 1]) [j, k] = [k, j];
    if (xy[i + 1] < xy[j + 1]) [i, j] = [j, i];
    const x = (185 + xy[i]) * factor - .5, y = (354 - xy[i + 1]) * factor - .5;
    const dx = (xy[j] - xy[i]) * factor, dy = (xy[i + 1] - xy[j + 1]) * factor;
    const ex = (xy[k] - xy[i]) * factor, ey = (xy[i + 1] - xy[k + 1]) * factor;
    const area = dx * ey - dy * ex;
    if (Math.abs(area) < 1e-7) continue;
    const du = (uv[j] - uv[i]) * src.w, dv = (uv[j + 1] - uv[i + 1]) * src.h;
    const eu = (uv[k] - uv[i]) * src.w, ev = (uv[k + 1] - uv[i + 1]) * src.h;
    const ux = (du * ey - eu * dy) / area, uy = (dx * eu - ex * du) / area;
    const vx = (dv * ey - ev * dy) / area, vy = (dx * ev - ex * dv) / area;
    const f = fade ? fade[i / 2] : 1;
    const df = fade ? fade[j / 2] - f : 0, ef = fade ? fade[k / 2] - f : 0;
    const fx = (df * ey - ef * dy) / area, fy = (dx * ef - ex * df) / area;
    const end = Math.min(height, Math.ceil(y + ey));
    for (let row = Math.max(0, Math.ceil(y)); row < end; row++) {
      const r = row - y, a = x + ex * r / ey;
      const b = r < dy ? x + dx * r / dy : x + dx + (ex - dx) * (r - dy) / (ey - dy);
      const left = Math.max(0, Math.ceil(Math.min(a, b))), right = Math.min(width, Math.ceil(Math.max(a, b)));
      let u = uv[i] * src.w - .5 + ux * (left - x) + uy * r;
      let v = uv[i + 1] * src.h - .5 + vx * (left - x) + vy * r;
      for (let col = left; col < right; col++, u += ux, v += vx)
        texturePixel(data, (row * width + col) * 4, src, u, v, tint,
          fade ? opacity * (f + fx * (col - x) + fy * r) : opacity, rgb);
    }
  }
}

export function softwarePainter(factor = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = 370 * factor;
  canvas.height = 380 * factor;
  const ctx = canvas.getContext("2d"), frame = ctx.createImageData(canvas.width, canvas.height);
  const cache = new Map();
  return (book, { layers, light }) => {
    const out = frame.data;
    out.fill(0);
    for (const layer of layers) {
      const image = layer.image ?? book.image;
      if (!cache.has(image)) cache.set(image, pixels(image, book.data.lightOffset));
      raster(frame, cache.get(image), layer, light, factor);
    }
    for (let i = 0; i < out.length; i += 4) {
      if (!out[i + 3] || out[i + 3] === 255) continue;
      const a = 255 / out[i + 3];
      out[i] *= a;
      out[i + 1] *= a;
      out[i + 2] *= a;
    }
    ctx.putImageData(frame, 0, 0);
    return canvas;
  };
}
