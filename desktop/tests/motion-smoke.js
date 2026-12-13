// Runs inside a native WKWebView. Each coat is tested at two actual display
// sizes, including a mid-action wardrobe change and both side directions.
async function checkMovement(rabbit) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 420;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let count = 0;
  const checked = new Set();
  if (rabbit.motionBooks?.size !== 8) throw Error("missing motion assets");
  function check(state, name, time, width, dir, hood) {
    const face = { view: name === "groom2" ? "side" : "front", dir };
    const life = { state, face };
    const p = { action: state.kind };
    state.age = time;
    rabbit.dress(hood ? ["bunnyhoodie"] : []);
    rabbit.animate(life, p, name === "drag_hold");
    if (p.motion?.name !== name) throw Error("expected " + name + ", saw " + p.motion?.name);
    ctx.clearRect(0, 0, 420, 420);
    rabbit.draw(ctx, 210, 370, width, face, p);
    const data = ctx.getImageData(0, 0, 420, 420).data;
    let solid = 0, cream = 0, caramel = 0, bottom = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 246) continue;
      solid++;
      if (data[i] > 192 && data[i + 2] > 160 && data[i] - data[i + 2] < 55) cream++;
      if (data[i] > 140 && data[i] - data[i + 2] > 77 && data[i] > data[i + 1]) caramel++;
      bottom = i / 1680;
    }
    if (solid < .29 * width * width || bottom < 360 || bottom > 376 || !p.motion.points.head ||
        caramel < .025 * width * width || (hood ? cream < .12 * solid : cream > .12 * solid))
      throw Error("bad pose " + JSON.stringify({ name, time, width, dir, hood, solid, cream, caramel, bottom }));
    checked.add(name);
    count++;
  }
  for (const width of [160, 220]) {
    for (const [name, time] of [
      ["stand", .70], ["standLift", .55], ["standHalf", .54], ["groom", 4.333],
      ["read", 1.58], ["read", 3.12], ["pet", .934], ["drag_hold", .65], ["groom2", 2.667],
    ]) {
      const action = name.startsWith("stand") ? "stand" : name === "drag_hold" ? "idle" : name;
      const state = { kind: action, age: 0 };
      if (action === "stand") rabbit.animate({ state, face: { view: "front", dir: -1 } }, {}, false);
      for (const dir of name === "groom2" ? [-1, 1] : [-1])
        for (const hood of [false, true]) check(state, name, time, width, dir, hood);
    }
  }
  if (checked.size !== 8 || count !== 40) throw Error("incomplete motion probe");
  rabbit.dress([]);
  return count + " action/coat/size checks passed";
}
