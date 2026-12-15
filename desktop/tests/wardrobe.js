// Run with the prepared desktop assets in WebKit or Chromium.
async function checkWardrobe(rabbit) {
  const winter = ["santahat","snowscarf","hollybell","emperorcrown","reindeerhood","policevest"];
  const outfits = winter.map(item => [item]);
  for (const face of [[],["glasses"]]) {
    outfits.push([...face,"bunnyhoodie"]);
    for (const head of ["","kiwitag","headapple","clover","beehat"])
      for (const neck of ["","scarf","collar"])
        outfits.push([...face,head,neck].filter(Boolean));
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 240;
  const c = canvas.getContext("2d", {willReadFrequently:true});
  const hashes = new Set();
  let count = 0;
  const previous = rabbit.nextRise;
  for (const items of outfits) {
    rabbit.dress(items);
    rabbit.nextRise = 0;
    for (const [name,age,dir=-1] of [
      ["drag_hold",.65],["landed",.12],["pet",.94],["stand",.72],
      ["standLift",.55],["standHalf",.54],["read",3.12],
      ["groom",1.12],["groom2",.94],["groom2",1.65,1],
    ]) {
      const kind = name.startsWith("stand") ? "stand" : name === "drag_hold" ? "idle" : name;
      const state = {kind,age:0};
      const face = {view:name === "groom2" ? "side" : "front",dir};
      const pose = {action:kind};
      if (kind === "stand") rabbit.animate({state,face},{},false);
      state.age = age;
      rabbit.animate({state,face},pose,name === "drag_hold");
      if (pose.motion?.name !== (name === "landed" ? "standLift" : name))
        throw Error("Missing motion " + name + " for " + items);
      c.clearRect(0,0,240,240);
      rabbit.draw(c,120,220,134,face,pose);
      const pixels = c.getImageData(0,0,240,240).data;
      let solid = 0, hash = 2166136261;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i+3] >= 240) solid++;
        if (name === "drag_hold") hash = Math.imul(hash ^ pixels[i],16777619);
      }
      if (solid < 4000) throw Error("Empty frame " + items + "/" + name);
      if (name === "drag_hold") hashes.add(hash);
      count++;
    }
  }
  rabbit.dress([]);
  rabbit.nextRise = previous;
  if (hashes.size !== outfits.length) throw Error("Lost accessory in drag pose: " + hashes.size);
  return outfits.length + " distinct outfits including all six winter items, " + count + " motion frames";
}
