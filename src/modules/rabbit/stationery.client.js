import winter from "./art/winter-layout.client.js";

export const icons = {
  hay: 0,
  carrot: 1,
  ball: 2,
  bed: 3,
  acorn: 4,
  letter: 5,
  snow: 6,
  basket: 7,
  store: 8
};
const goods = ["dandelion", "apple", "strawberry", "applewood", "bell", "toastbed", "knitbed", "mat", "teaset", "lantern", "bunnyhoodie", "beehat", "lacebed", "tent", "cage", "xmastree", "giftbox", "rockinghorse", "openbook", "gingerbread", "collar", "scarf", "headapple", "kiwitag", "glasses", "clover", "earbed"];
let goodsSheet;
export function loadGoods() {
  if (!goodsSheet) {
    goodsSheet = new Image();
    goodsSheet.crossOrigin = "anonymous";
    goodsSheet.src = new URL("./art/goods.webp", import.meta.url).href;
  }
  return goodsSheet;
}
export const stories = {
  santahat: "红帽尖垂在耳朵边，奶白色的绒球跟着一晃一晃。",
  snowscarf: "一朵白雪花落在红围巾上，挨着暖乎乎的下巴。",
  hollybell: "冬青叶下挂着一颗安静的小金铃。",
  emperorcrown: "小兔端端正正地坐好，眼前垂着几串金珠。",
  reindeerhood: "软软的鹿角从帽顶探出来，今天要给谁送礼物呢？",
  policevest: "扣好小背心，带上织带身份牌。今天的巡逻从草架开始。",
  xmastree: "星星挂在最高的枝尖。天暗下来，松针间的小灯就一盏盏亮起来。",
  giftbox: "白纸包裹压着格纹大盒，旁边的绿金小球碰一下就晃。",
  rockinghorse: "奶油白的小木马摇了几下。它贴近木摇杆，偷偷蹭上自己的气味。",
  openbook: "书页里藏着一片四叶草。它把两只前爪轻轻搭上去。",
  gingerbread: "红领结下面点着两颗糖霜扣。嚼完最后一口，它高兴得想跳起来。",
  collar: "黑皮带上的几颗银色小尖锥，在胸口的绒毛间闪着光。",
  scarf: "细细的红线和白线交错，短流苏垂在胸前。",
  headapple: "两只耳朵中间，稳稳顶着一颗带蒂的小红苹果。",
  kiwitag: "额头上贴着一枚黄红色的水果签，金色的小太阳对你笑。",
  glasses: "透过酒红镜框，小兔盯着书上的字，好像真的能读懂。",
  clover: "一枚四叶草斜插在耳根，细细的叶柄藏进绒毛里。",
  bunnyhoodie: "软乎乎的奶白羊羔绒，连帽顶上还立着一对假兔耳。扣好胸口小粉结，只露出圆滚滚的焦糖脸颊。",
  beehat: "焦糖棕和鹅黄一针针钩出来的毛线小帽。两只真耳朵从耳洞探出来，头顶的小毛球跟着一晃一晃。",
  earbed: "垂耳搭在桃粉色的小屋两侧，软软的灰垫刚好托住翻过来的小肚皮。",
  lacebed: "粉白格子裹着一圈软绵绵的蕾丝花边，垫着碎花小棉布。它把下巴搁在花边上，很快就能打起小呼噜。",
  tent: "印着小爪印的八角透气小帐篷，拉开门帘就是一方安心天地。不管是草坡还是雪地，里面都铺着软毯子。",
  cage: "怕它着凉，角落里亮起暖烘烘的小吊灯。草架塞得满当当，透明小门一直敞着，它爱来就来。",
  dandelion: "晒干的鹅黄花瓣还带着草坡的风。它凑近闻了又闻，先咬住最圆的那一朵。",
  apple: "切得薄薄的，果心像一枚小星星。嚼起来咔嚓咔嚓，耳朵都跟着轻轻晃。",
  strawberry: "粉扑扑的一小颗，甜味藏不住。吃完了，它还会把小鼻尖舔得干干净净。",
  applewood: "用细麻绳串起几截带皮的苹果枝。无聊的时候啃两下，木头清香就散开了。",
  bell: "风一过，小铜铃就轻轻晃。没有吵人的响声，只有它竖起耳朵歪着头看。",
  toastbed: "烤得蓬松焦黄的厚吐司，中间压出一块软软的奶油凹陷。它一揣爪窝上去，就像一块刚出炉的小吐司。",
  knitbed: "粗毛线一圈圈织得厚实，里头垫着蓬松的羊羔绒。冬天窝进这里，只肯露出两只小耳朵。",
  mat: "细细密密编出来的干草香气。趴上去凉丝丝的，四只小脚总忍不住往外伸长。",
  teaset: "矮木墩上温着一杯洋甘菊茶。它踮起后脚悄悄张望，好像也在等下午三点。",
  lantern: "吹制玻璃罩像一朵胖乎乎的小蘑菇。天暗下来以后，整个窝里都沾上一层蜂蜜色。",

  bowl: "把今天的小零嘴放进盆里，等它凑过来吃。",
  tunnel: "圆木桶里藏得下整只兔子，偶尔能看见两只耳朵探出来。",
  hay: "草尖还藏着午后的太阳味。最嫩的那一根，它总要留到最后。",
  carrot: "脆生生的一小口，两边的腮帮就轮流鼓起来了。",
  ball: "柳条绕了一圈又一圈。轻轻推给它，圆球便从爪尖滚走。",
  bed: "亚麻边边刚好托住下巴。它有时把脸埋进去，只肯留个圆屁股给你。"
};
let winterSheet;
function winterIcon(name, rect) {
  if (!winterSheet) {
    winterSheet = new Image();
    winterSheet.crossOrigin = "anonymous";
    winterSheet.src = new URL("../art/winter.webp", import.meta.url).href;
  }
  const c = document.createElement("canvas");
  c.width = c.height = 270;
  c.className = "book-icon";
  c.style.background = "none";
  c.setAttribute("aria-hidden", "true");
  const draw = () => {
    const g = c.getContext("2d");
    const scale = 252 / Math.max(rect[2], rect[3]);
    const w = rect[2] * scale, h = rect[3] * scale;
    g.drawImage(winterSheet, ...rect, 135 - w/2, 135 - h/2, w, h);
    if (name === "policevest") g.drawImage(winterSheet, ...winter.type, 135 + w*.01, 135 - h*.258, w*.43, w*.43*.32);
  };
  if (winterSheet.naturalWidth) draw();
  else winterSheet.addEventListener("load", draw, { once: true });
  return c;
}
export function icon(name) {
  const rect = winter[name + (name === "policevest" ? 1 : 0)];
  if (rect) return winterIcon(name, rect);
  const i = document.createElement("i");
  i.className = "book-icon";
  i.setAttribute("aria-hidden", "true");
  if (name === "camera" || name === "album") {
    i.classList.add("photo-icon");
    i.style.backgroundPosition = name === "album" ? "100% 0" : "0 0";
    return i;
  }
  const ix = goods.indexOf(name);
  if (ix >= 0) {
    i.classList.add("goods-icon");
    i.style.backgroundPosition = (ix % 6 * 100 / 5) + "% " + Math.floor(ix / 6) * 100 / 4 + "%";
    return i;
  }
  const cell = icons[name];
  i.style.backgroundPosition = (cell % 3) * 50 + "% " + Math.floor(cell / 3) * 50 + "%";
  return i;
}
export function paintIcon(c, sheet, name, x, y, size) {
  const ix = goods.indexOf(name);
  if (ix >= 0) {
    loadGoods();
    if (goodsSheet.naturalWidth) {
      const side = goodsSheet.naturalWidth / 6;
      c.drawImage(goodsSheet, ix % 6 * side, Math.floor(ix / 6) * side, side, side, x-size/2, y-size/2, size, size);
    }
    return;
  }
  const n = icons[name],
    cell = (sheet.naturalWidth || sheet.width) / 3;
  c.drawImage(
    sheet,
    (n % 3) * cell,
    Math.floor(n / 3) * cell,
    cell,
    cell,
    x - size / 2,
    y - size / 2,
    size,
    size
  );
}

// Convex outline of the opaque wicker illustration in its 144-pixel stationery cell.
// The body rotates around the woven sphere, including its small protruding willow tip.
const wickerHull = [
  [128, 26],
  [139, 50],
  [139, 51],
  [120, 104],
  [112, 117],
  [102, 129],
  [79, 140],
  [74, 141],
  [59, 141],
  [49, 139],
  [29, 130],
  [20, 123],
  [14, 114],
  [4, 94],
  [4, 72],
  [10, 54],
  [14, 47],
  [37, 24],
  [46, 19],
  [49, 18],
  [106, 2],
  [109, 2]
];
export const willowRestAngle = -0.64;
export function willowShape(x, floor, size, angle) {
  const scale = size / 144,
    cs = Math.cos(angle) * scale,
    sn = Math.sin(angle) * scale;
  const vertices = wickerHull.map(([u, v]) => [cs * (u - 64) - sn * (v - 79), sn * (u - 64) + cs * (v - 79)]);
  const y = floor - Math.max(...vertices.map((v) => v[1]));
  const edge = (dir) => {
    // Average the ends of a flat side to touch the ink rather than the corner of its box.
    const near = Math.min(...vertices.map((v) => dir * v[0]));
    const points = vertices.filter((v) => dir * v[0] <= near + size * 0.008);
    return { x: x + dir * near, y: y + points.reduce((sum, v) => sum + v[1], 0) / points.length };
  };
  return { x, y, size, angle, edge };
}
export function paintWillow(c, sheet, ball) {
  c.save();
  c.translate(ball.x, ball.y);
  c.rotate(ball.angle);
  paintIcon(c, sheet, "ball", ball.size * (0.5 - 64 / 144), ball.size * (0.5 - 79 / 144), ball.size);
  c.restore();
}

export const furnishingSize = {earbed:.36, toastbed:.22, knitbed:.22, mat:.16, bell:.10, applewood:.08, teaset:.12, lantern:.14, lacebed:.24, tent:.40, cage:.38, xmastree:.34, giftbox:.13, rockinghorse:.20, openbook:.20};
export const isWearable = id => Object.hasOwn(winter, id + "0") || ["bunnyhoodie","beehat","scarf","collar","headapple","kiwitag","clover","glasses"].includes(id);
export function furnitureTask(id, visit, random = Math.random) {
  if (["bed","lacebed","toastbed","knitbed","mat"].includes(id) && random() < .25)
    return {key:"dig", follow:visit % 2 ? "sploot" : "loaf"};
  switch(id) {
    case "xmastree": return random()<.18 ? "binky" : visit%2 ? "chin" : "sniff";
    case "giftbox": return random()<.14 ? "binky" : {key:"sniff",follow:"dig"};
    case "rockinghorse": return visit%2 ? "chin" : "tilt";
    case "openbook": return visit%3===2 ? "chin" : "read";
    case "earbed": return visit % 2 ? "loaf" : "flop";
    case "toastbed": return visit % 4 === 3 ? "sploot" : "loaf";
    case "knitbed": return visit % 2 ? "flop" : "loaf";
    case "bed":
    case "lacebed": return ["loaf","sploot","flop"][visit % 3];
    case "tent": return ["loaf","peek",{key:"dig",follow:"loaf"}][visit % 3];
    case "cage": return ["loaf","sploot","nibble"][visit % 3];
    case "mat": return visit % 2 ? "sploot" : "flop";
    case "applewood": return {key:"sniff",follow:"nibble"};
    case "bell": return {key:visit%2?"alert":"listen",follow:"tilt"};
    case "teaset": return "stand";
    case "lantern": return visit%2?"peek":"loaf";
  }
}
// Solve the floor pivot from the painted edge, including perspective on snow.
export function furnishingTrip(o, task, life, pack, width, height, puppet) {
  if (!o || !width || !height) return null;
  const center = (o.x+o.w*.5)/width;
  const read = task === "read";
  const dir = center < .24 ? -1 : center > .76 ? 1 : life.x < center ? 1 : -1;
  const target = o.name === "xmastree" ? .28 : o.name === "rockinghorse" ? .33 : .39;
  const edgeX = o.x + o.w*(read ? .50 : .50-dir*target);
  const edgeY = o.y + o.h*(read ? .53 : o.name === "openbook" ? .66 : .80);
  let x = center, y = o.base/height;
  const tip = read ? {x:-5,y:0} : puppet.landmark("nose",{view:"side",dir},
    {...life.pose(),action:"chin",phase:.5,twist:0,breath:0,sniff:0,push:.65},"noseLow");
  for (let i=0;i<5;i++) {
    const scale = pack.size(width,height,x,y)/220;
    x = Math.min(.93,Math.max(.07,(edgeX-tip.x*scale)/width));
    y = Math.min(.952,Math.max(pack.floor(x),(edgeY-(tip.y+(read?0:4))*scale)/height));
  }
  const after = typeof task === "string" ? {key:task,dir} : {...task,dir};
  return {key:"go",x,y,after};
}

// A refresh or switching scenery may repeat the same snapshot. React to additions
// only; a removed item can be placed again until it has actually been visited.
export function placementVisits() {
  let previous;
  const waiting = new Set(), seen = new Set();
  return {
    update(placed) {
      const next = new Set(placed.filter(id => !isWearable(id)));
      for (const id of waiting) if (!next.has(id)) waiting.delete(id);
      if (previous) for (const id of next)
        if (!previous.has(id) && !seen.has(id)) waiting.add(id);
      previous = next;
    },
    take(things) {
      for (const id of waiting) {
        const o = things.find(o => o.name === id);
        if (o) { waiting.delete(id); seen.add(id); return o; }
      }
    }
  };
}
export function shelterTrip(things,visit,width,height) {
  const shelters = things.filter(o => o.name === "tent" || o.name === "cage");
  if (!shelters.length) return null;
  const o = shelters[visit % shelters.length];
  const after = furnitureTask(o.name,visit);
  const x = o.name === "tent" ? .5 : after === "nibble" ? .65 : .32;
  return {key:"go", x:(o.x+o.w*x)/width, y:(o.y+o.h*.74)/height, after};
}
// Let the animal recede to blanket scale at the doorway, including when the
// walking floor clips the final waypoint on a shallow screen.
export function shelterPlacement(things,x,ground,size) {
  for (const o of things) {
    if(o.name!=="tent" && o.name!=="cage") continue;
    const u=(x-o.x)/o.w, v=(ground-o.y)/o.h;
    const door = o.name==="tent" ? .50 : .48;
    const horizontal = Math.max(0,Math.min(1,(.39-Math.abs(u-door))/.16));
    const vertical = Math.max(0,Math.min(1,(1.18-v)/.18,(v-.48)/.17));
    const depth = horizontal*vertical;
    const blanket = o.name==="cage" ? .67 : .69;
    if(depth>0) return {
      ground:ground-Math.max(0,v-blanket)*o.h*depth,
      size:size+(Math.min(size,o.h*(o.name==="tent" ? .195 : .265))-size)*depth
    };
  }
  return {ground,size};
}
export function drawTentRim(c,sheet,things,x,y,light) {
  const o=things.find(o=>(o.name==="tent" || o.name==="cage") &&
    Math.abs(x-o.x-o.w*.48)<o.w*.29 && y>=o.y+o.h*.57 && y<o.y+o.h*.84);
  if(!o) return;
  c.save();
  c.translate(o.x,o.y); c.scale(o.w,o.h);
  if(o.name==="cage" && light==="night"){
    const glow=c.createRadialGradient(.28,.51,.015,.31,.57,.27);
    glow.addColorStop(0,"rgba(255,185,85,.27)");glow.addColorStop(1,"rgba(255,196,104,0)");
    c.fillStyle=glow;c.fillRect(.035,.27,.62,.46);
  }
  c.beginPath();
  if(o.name==="tent"){
    // Lower piping and both upright edges of the open front panel.
    c.rect(.29,.685,.43,.049);c.rect(.289,.49,.026,.20);c.rect(.688,.49,.024,.20);
  } else {
    c.rect(.035,.712,.78,.055);c.rect(.814,.34,.018,.37);
  }
  c.clip();
  paintIcon(c,sheet,o.name,.5,.5,1);
  c.restore();
}
export function snackTask(id, random = Math.random){
  if ((id === "gingerbread" && random() < .75) ||
      (["strawberry","apple"].includes(id) && random() < .35)) return {key:"eat",follow:"binky"};
  if(id==="dandelion") return {key:"sniff", follow:"eat"};
  return {key:"eat",follow:id==="strawberry"?"groom2":id==="apple"?"apple-heart":null};
}
const groundInk = {xmastree:[.476,.27],giftbox:[.452,.37],rockinghorse:[.445,.41],openbook:[.309,.44]};
export function drawFurnishing(c, sheet, o, clock, light) {
  const {name,w,h}=o, age=clock-(o.touched??-10), swing=age<2?Math.exp(-2*age)*Math.sin(12*age):0;
  c.save();c.translate(o.x+w/2,o.y+h/2);
  if (groundInk[name]) {
    const [base,span] = groundInk[name];
    c.save(); c.translate(0,h*base); c.scale(w*span,h*.042);
    const shade = c.createRadialGradient(0,0,0,0,0,1);
    shade.addColorStop(0,"rgba(85,58,45,.2)"); shade.addColorStop(1,"rgba(85,58,45,0)");
    c.fillStyle=shade; c.fillRect(-1,-1,2,2); c.restore();
  }
  if (name === "rockinghorse" || name === "xmastree") {
    c.translate(0,.43*h);
    c.rotate(swing * (name === "rockinghorse" ? .19 : .025));
    c.translate(0,-.43*h);
  }
  if (name === "giftbox") c.translate(w*.032*swing,0);
  if(name==="applewood") c.rotate(swing*.09);
  if(name==="bell" && swing){
    // Keep the wooden stand fixed. Only the string and suspended brass bell swing.
    const bellPath=()=>c.rect(-w*.15,-h*.12,w*.3,h*.39);
    c.save();c.beginPath();c.rect(-w/2,-h/2,w,h);bellPath();c.clip("evenodd");
    paintIcon(c,sheet,name,0,0,w);c.restore();
    c.save();c.translate(0,-h*.12);c.rotate(swing*.17);c.translate(0,h*.12);
    c.beginPath();bellPath();c.clip();paintIcon(c,sheet,name,0,0,w);c.restore();
  } else paintIcon(c,sheet,name,0,0,w);
  if(name==="bell" && age<2){
    c.strokeStyle="rgba(135,100,65,"+(.23*(1-age/2))+")";c.beginPath();
    c.arc(0,-h*.11,w*.24,.9,1.6);c.stroke();
  }
  if(name==="teaset" && light!=="day"){
    const t=clock%2/2;c.strokeStyle="rgba(248,227,195,"+(.34*Math.sin(t*Math.PI))+")";c.beginPath();
    c.moveTo(-w*.16,-h*(.22+t*.1));c.quadraticCurveTo(-w*.10,-h*.4,-w*(.16+.02*Math.sin(clock)),-h*(.4+t*.14));c.stroke();
  }
  if (name === "giftbox" && age < 1.5) {
    c.save();
    c.fillStyle = "#ecc072";
    c.globalAlpha *= Math.sin(Math.PI*age/1.5);
    for (let i=0;i<5;i++) {
      c.save(); c.translate((i-2)*w*(.10+.07*age), -h*(.32+.3*age+.06*Math.sin(i*8)));
      c.scale(w*.034,w*.034); c.beginPath();
      c.moveTo(0,-1.3); c.quadraticCurveTo(.14,-.18,1,0); c.quadraticCurveTo(.14,.18,0,1.3);
      c.quadraticCurveTo(-.14,.18,-1,0); c.quadraticCurveTo(-.14,-.18,0,-1.3); c.fill(); c.restore();
    }
    c.restore();
  }
  if (name === "xmastree" && light !== "day") {
    for (const [x,y,i] of [[0,-.29,0],[-.09,-.14,1],[.13,-.08,2],[-.21,.14,3],[.05,.24,4],[.22,.27,5]]) {
      const radius = w*(.043+.015*Math.sin(clock*1.65+i));
      const glow = c.createRadialGradient(x*w,y*h,0,x*w,y*h,radius);
      glow.addColorStop(0,"#fff3bfe8"); glow.addColorStop(.25,"#ffda8580"); glow.addColorStop(1,"#ffd37900");
      c.fillStyle=glow; c.fillRect(x*w-radius,y*h-radius,2*radius,2*radius);
    }
  }
  if((name==="lantern" || name==="cage" || name==="xmastree") && light!=="day"){
    if(name==="cage") c.translate(-w*.20,-h*.04);
    const glow=c.createRadialGradient(0,0,0,0,0,w*(name==="cage" ? .39 : .76));
    glow.addColorStop(0,"rgba(255,195,99,"+((name==="cage" ? .43 : .23)+.14*Math.abs(swing))+")");glow.addColorStop(1,"rgba(255,207,123,0)");
    c.fillStyle=glow;c.fillRect(-w,-w,2*w,2*w);
  }
  c.restore();
}
export function petals(c,x,y,size,age){
  if(age>1.5)return;
  c.save();c.fillStyle="rgba(225,192,109,"+(.6*(1-age/1.5))+")";
  for(const direction of [-1,1]){c.beginPath();c.ellipse(x+direction*size*.08*age,y-size*.1*age,size*.017,size*.008,direction*age,0,Math.PI*2);c.fill();}
  c.restore();
}
