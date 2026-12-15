// Runs inside a native WKWebView. Each coat is tested at two actual display
// sizes, including a mid-action wardrobe change and both side directions.
async function checkMovement(rabbit) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 420;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let count = 0;
  const checked = new Set();
  if (rabbit.motionBooks?.size !== 41) throw Error("missing motion assets");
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
      ["stand", .70], ["standLift", .55], ["standHalf", .54],
      ["groom", 1.121], ["groom", 3.46], ["groom", 4.333],
      ["read", 1.58], ["read", 3.12], ["pet", .934], ["drag_hold", .65],
      ["groom2", .6], ["groom2", .94], ["groom2", 2.667],
    ]) {
      const action = name.startsWith("stand") ? "stand" : name === "drag_hold" ? "idle" : name;
      const state = { kind: action, age: 0, rise: name };
      if (action === "stand") rabbit.animate({ state, face: { view: "front", dir: -1 } }, {}, false);
      for (const dir of name === "groom2" ? [-1, 1] : [-1])
        for (const hood of [false, true]) check(state, name, time, width, dir, hood);
    }
  }
  if (checked.size !== 8 || count !== 64) throw Error("incomplete motion probe");
  // The food marker must follow the side muzzle even when the seated
  // nose and the grooming nose are crossfading.
  let noses = 0;
  for (const dir of [-1, 1]) {
    for (const hood of [false, true]) {
      rabbit.dress(hood ? ["bunnyhoodie"] : []);
      const face = { view: "side", dir };
      const state = { kind: "groom2" };
      for (const age of [0, .018, .084, .094, .148, .94, 4.36, 4.402, 4.466, 4.49]) {
        state.age = age;
        const p = { action: state.kind };
        rabbit.animate({ face, state }, p, false);
        const { head, nose } = p.motion.points;
        const reach = (nose.x - head.x) * dir;
        if (!(reach > 25 && reach < 78))
          throw Error("nose drift " + JSON.stringify({ dir, hood, age, reach }));
        noses++;
      }
    }
  }
  rabbit.dress([]);
  // Measure painted eye centres before the lids change. Keep the resting
  // atlas and the start and end of every front action on the same spacing.
  function spacing(x, y) {
    const data = ctx.getImageData(Math.round(x) - 54, Math.round(y) - 14, 108, 28).data;
    let left = 0, right = 0, l = 0, r = 0;
    for (let i = 0; i < data.length; i += 4) {
      const u = i / 4 % 108 - 54;
      if (data[i+3] < 235 || data[i] >= 142 || data[i+1] >= 92 || Math.abs(u) < 17) continue;
      if (u < 0) { left += u; l++; } else { right += u; r++; }
    }
    if (l < 10 || r < 10) throw Error("missing eye ink");
    return right / r - left / l;
  }
  ctx.clearRect(0, 0, 420, 420);
  ctx.save();
  ctx.translate(210, 370);
  rabbit.front(ctx, { action: "idle", load: 0, impact: 0, rear: 0, noseDown: 0,
    press: 0, breath: 0, sniff: 0, chew: 0, ear: 0, tilt: 0, blink: 0 });
  ctx.restore();
  const idle = spacing(192, 239);
  if (Math.abs(idle - 69) > 1) throw Error("resting eye spacing " + idle);
  const next = rabbit.nextRise;
  rabbit.nextRise = 0;
  for (const kind of ["read", "pet", "stand", "stand", "stand", "groom"]) {
    const state = { kind, age: 0 };
    const face = { view: "front", dir: -1 };
    const intro = {};
    rabbit.animate({ state, face }, intro, false);
    const name = intro.motion.name;
    const end = rabbit.motionBooks.get(name).data.moves[name].seconds;
    for (const age of [0, .12, .25, end - .12, end - .01]) {
      state.age = age;
      const p = { action: kind };
      rabbit.animate({ state, face }, p, false);
      ctx.clearRect(0, 0, 420, 420);
      rabbit.draw(ctx, 210, 370, 220, face, p);
      const head = p.motion.points.head;
      const gap = spacing(210 + head.x, 370 + head.y - 7);
      if (Math.abs(gap - idle) > 1) throw Error("eye drift " + JSON.stringify({ name, age, idle, gap }));
    }
  }
  // Check the rendered outline. The chin should slope down into the cheek
  // when the paws separate, and the chest must not pop in as they land.
  for (const hood of [false, true]) {
    rabbit.dress(hood ? ["bunnyhoodie"] : []);
    const face = { view: "side", dir: -1 };
    function groom(age) {
      const pose = { action: "groom2" };
      rabbit.animate({ face, state: { kind: "groom2", age } }, pose, false);
      ctx.clearRect(0, 0, 420, 420);
      rabbit.draw(ctx, 210, 370, 220, face, pose);
      return pose.motion.points.nose;
    }
    const nose = groom(34 / 60);
    const lip = ctx.getImageData(Math.round(210 + nose.x), Math.round(370 + nose.y), 28, 35).data;
    const depths = [1, 5, 8, 12].map(x => {
      let y = 2;
      while (y < 35 && lip[4 * (y * 28 + x) + 3] > 127) y++;
      return y;
    });
    if (depths[3] < 20 || depths[3] - depths[0] < 5 || depths.some((d, i) => i && d < depths[i - 1]))
      throw Error("notched chin " + JSON.stringify({ hood, depths }));
    const chest = [];
    for (let frame = 256; frame <= 265; frame++) {
      groom(frame / 60);
      const row = ctx.getImageData(80, 325, 130, 1).data;
      let edge = 0;
      while (edge < 130 && row[4 * edge + 3] < 128) edge++;
      chest.push(edge);
    }
    if (chest.some((edge, i) => edge < 55 || edge > 74 || (i && Math.abs(edge - chest[i - 1]) > 4)))
      throw Error("chest jump " + JSON.stringify({ hood, chest }));
    // The wash torso must not hide the resting foreleg until the last frame.
    for (const cut of [.014, 4.471]) {
      groom(cut - .0001);
      const previous = ctx.getImageData(166, 319, 33, 23).data;
      groom(cut + .0001);
      const next = ctx.getImageData(166, 319, 33, 23).data;
      let error = 0;
      for (let i = 0; i < previous.length; i++) error += Math.abs(previous[i] - next[i]);
      if (error / previous.length > 1) throw Error("shoulder color jump " + JSON.stringify({ hood, cut }));
    }
    // Compare the two end poses with a normal, breathing idle frame.
    const idle = { action: "idle", height: 0, pitch: 0, squash: 0, breath: .7, ear: 0, blink: 0 };
    ctx.clearRect(0, 0, 420, 420);
    rabbit.animate({ face, state: { kind: "idle", age: 0 }, clock: 0, earAt: 20 }, idle, false);
    if (idle.motion?.name !== "idle_breathe") throw Error("missing seated side rig");
    rabbit.draw(ctx, 210, 370, 220, face, idle);
    const seated = ctx.getImageData(112, 167, 200, 206).data;
    for (const age of [0, 4.5]) {
      const pose = { ...idle, action: "groom2" };
      rabbit.animate({ face, state: { kind: "groom2", age } }, pose, false);
      ctx.clearRect(0, 0, 420, 420);
      rabbit.draw(ctx, 210, 370, 220, face, pose);
      const pixels = ctx.getImageData(112, 167, 200, 206).data;
      if (!pose.motion || pixels.some((v, i) => v !== seated[i]))
        throw Error("wash/idle mismatch " + JSON.stringify({ hood, age }));
    }
  }
  rabbit.dress([]);
  rabbit.nextRise = next;
  return count + " action/coat/size checks, 30 eye positions and " + noses + " nose positions, chin, chest, shoulder color and idle match passed";
}
