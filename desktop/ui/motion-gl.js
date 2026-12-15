// One transparent offscreen surface. The existing stage still handles light,
// snapshots, props, alpha hit regions and desktop z-order.
const vertex = `#version 300 es
in vec2 pos;
in vec2 uv;
in vec2 ink;
out vec2 at;
out vec2 tone;
void main() {
  gl_Position = vec4(pos.x / 185., (pos.y - 164.) / 190., 0., 1.);
  at = uv;
  tone = ink;
}`;
const fragment = `#version 300 es
precision highp float;
uniform sampler2D atlas;
uniform float offset;
uniform vec3 tint;
in vec2 at;
in vec2 tone;
out vec4 pixel;
void main() {
  vec4 color = texture(atlas, at);
  if (tone.y > 0.) color = mix(color, texture(atlas, at + vec2(0., offset)), tone.y);
  pixel = color * vec4(tint, 1.) * tone.x;
}`;

export function gpuPainter(factor, failed) {
  const canvas = document.createElement("canvas");
  canvas.width = 370 * factor;
  canvas.height = 380 * factor;
  const gl = canvas.getContext("webgl2", {
    alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true,
    depth: false, stencil: false, powerPreference: "low-power",
  });
  if (!gl) return null;
  canvas.addEventListener("webglcontextlost", failed, { once: true });
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const offset = gl.getUniformLocation(program, "offset"), tint = gl.getUniformLocation(program, "tint");
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  for (const [i, key] of ["pos", "uv", "ink"].entries()) {
    const loc = gl.getAttribLocation(program, key);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 24, i * 8);
  }
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const textures = new Map();
  function texture(image) {
    if (textures.has(image)) return textures.get(image);
    const tex = gl.createTexture(), target = gl.TEXTURE_2D;
    gl.bindTexture(target, tex);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(target, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    if (gl.getError() !== gl.NO_ERROR) return null;
    textures.set(image, tex);
    return tex;
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let points = new Float32Array(4096 * 6), indices = new Uint16Array(24576);
  return (book, { layers, light }) => {
    if (gl.isContextLost()) return null;
    gl.uniform1f(offset, (book.data.lightOffset || 0) / book.image.naturalHeight);
    gl.clear(gl.COLOR_BUFFER_BIT);
    let count = 0, size = 0;
    for (const layer of layers) {
      count += layer.xy.length / 2;
      size += layer.tri.length;
    }
    if (points.length < count * 6) points = new Float32Array(count * 6);
    if (indices.length < size) indices = new Uint16Array(size);
    // Preserve draw order. The collar may be behind the chin while the
    // lenses need to sit between the eyes and the approaching wash paw.
    const batches = [];
    let a = 0, b = 0, batch;
    for (const { xy, uv, tri, opacity, fur, image = book.image, tint: rgb, fade } of layers) {
      if (batch?.image !== image || batch?.rgb !== rgb) {
        batch = { image, rgb, start: b, count: 0 };
        batches.push(batch);
      }
      batch.count += tri.length;
      const start = a / 6;
      for (let k = 0; k < xy.length; k += 2) {
        points[a++] = xy[k]; points[a++] = xy[k + 1];
        points[a++] = uv[k]; points[a++] = uv[k + 1];
        points[a++] = fade ? opacity * fade[k / 2] : opacity; points[a++] = fur ? light : 0;
      }
      for (let k = 0; k < tri.length; k++) indices[b++] = tri[k] + start;
    }
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STREAM_DRAW, 0, a);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STREAM_DRAW, 0, b);
    for (const { image, rgb, start, count } of batches) {
      const tex = texture(image);
      if (!tex) return null;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (rgb) gl.uniform3f(tint, rgb[0] / 255, rgb[1] / 255, rgb[2] / 255);
      else gl.uniform3f(tint, 1, 1, 1);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, start * 2);
    }
    return canvas;
  };
}
