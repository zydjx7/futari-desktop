import test from "node:test";
import assert from "node:assert/strict";
import front from "../ui/art/motion-front.js";
import side from "../ui/art/motion-side.js";
import { alignSeatedSide, meshPlayer } from "../ui/motion-mesh.js";

test("bare and hood use the same clock, non-inverted triangles and planted feet", () => {
  let frames = 0;
  for (const book of [front, side]) {
    const paint = meshPlayer(book);
    const winding = new WeakMap();
    for (const [name, clip] of Object.entries(book.moves)) {
      for (const dressed of [false, true]) {
        const feet = new Map();
        for (let n = 0; n <= Math.ceil(clip.seconds * book.fps); n++) {
          const time = Math.min(clip.seconds, n / book.fps);
          const { layers } = paint(name, dressed, time);
          if (name === "groom2") alignSeatedSide(layers, dressed, time, clip.seconds);
          const state = name + "/" + dressed + "/" + n;
          assert.ok(layers.length > 2, state);
          let vertices = 0;
          for (const mesh of layers) {
            const { tri, xy, opacity, type } = mesh;
            assert.ok(opacity > 0 && opacity <= 1, state);
            vertices += xy.length / 2;
            for (let i = 0; i < xy.length; i += 2) {
              if (!(Math.abs(xy[i]) < 184 && xy[i + 1] > -25 && xy[i + 1] < 353)) assert.fail("viewport " + state);
            }
            if (type === "foot" && opacity > .95 && Math.min(time, clip.seconds - time) >= .26) {
              // After the reveal, UV depth .874 is the sole. Depth 1 includes
              // transparent padding which expands as the instep is exposed.
              const mid = xy[16], sole = xy[17] * .252 + xy[11] * .748;
              if (!feet.has(mesh)) feet.set(mesh, mid);
              assert.ok(Math.abs(mid - feet.get(mesh)) <= 1 && Math.abs(sole) <= 1, "foot " + state);
            }
            if (!winding.has(mesh)) winding.set(mesh, new Int8Array(tri.length / 3));
            const signs = winding.get(mesh);
            for (let k = 0; k < tri.length; k += 3) {
              const i = tri[k] * 2, j = tri[k + 1] * 2, l = tri[k + 2] * 2;
              const area = (xy[j] - xy[i]) * (xy[l + 1] - xy[i + 1])
                - (xy[l] - xy[i]) * (xy[j + 1] - xy[i + 1]);
              const sign = Math.sign(area);
              if (!signs[k / 3]) signs[k / 3] = sign;
              if (!sign || signs[k / 3] !== sign) assert.fail("triangle " + state + "/" + k);
            }
          }
          assert.ok(vertices < 65536, state);
          frames++;
        }
        if (name.startsWith("stand") || name === "groom") assert.equal(feet.size, 2, name);
      }
    }
  }
  assert.ok(frames > 6200);
});

test("the three rises have different heights, share the same light and keep the hood material", () => {
  const paint = meshPlayer(front);
  const heights = [];
  for (const [name, time] of [["standLift", .55], ["standHalf", .54], ["stand", .7]]) {
    const peak = paint(name, false, time);
    assert.equal(peak.light, 1);
    assert.equal(peak.layers.filter(x => x.fur).length, 1);
    heights.push(Math.max(...peak.layers.flatMap(x => Array.from(x.xy).filter((_, i) => i % 2))));
    assert.equal(paint(name, true, time).layers.some(x => x.fur), false);
    assert.equal(paint(name, false, .19).light, 0);
    assert.equal(paint(name, false, front.moves[name].seconds).light, 0);
  }
  assert.ok(heights[0] < heights[1] && heights[1] < heights[2]);
});
