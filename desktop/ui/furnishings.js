import { furnitureChannel } from "./furniture-channel.js";
import { applyLegacyMatte } from "./legacy-ui.js";
import { drawFurnishing, loadGoods } from "./vendor/stationery.js";
applyLegacyMatte();
let frame;
loadGoods();

const publish = furnitureChannel(data => {
  if (!Array.isArray(data?.tiles)) return;
  cancelAnimationFrame(frame);
  const trees = [];
  const start = performance.now()/1000;
  const props = data.tiles.map(({x, y, width, height, pixels,tree}) => {
    const tile = document.createElement("canvas");
    tile.width = pixels.width;
    tile.height = pixels.height;
    Object.assign(tile.style, {
      left: x + "px", top: y + "px", width: width + "px", height: height + "px",
    });
    tile.getContext("2d").putImageData(pixels, 0, 0);
    if (tree) trees.push({tile,width,height,tree});
    return tile;
  });
  document.body.replaceChildren(...props);
  function glow(now) {
    if (!trees.length) return;
    for (const {tile,width,height,tree} of trees) {
      const c = tile.getContext("2d"), clock = now/1000;
      c.setTransform(tile.width/width,0,0,tile.height/height,0,0);
      c.clearRect(0,0,width,height);
      drawFurnishing(c,null,{...tree,name:"xmastree",touched:start-tree.age},clock,tree.light);
    }
    frame = requestAnimationFrame(glow);
  }
  if (trees.length) frame = requestAnimationFrame(glow);
});
publish("ready");
