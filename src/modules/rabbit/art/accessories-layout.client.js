// Cropped rectangles in front, left profile and rear order.
export default {
  collar: [[3, 2, 417, 295], [427, 2, 378, 294], [851, 2, 388, 200]],
  scarf: [[3, 312, 409, 357], [427, 312, 389, 398], [851, 312, 418, 258]],
  glasses: [[3, 716, 415, 180], [427, 716, 399, 182], null],
  clover: [[4, 1044, 224, 219], [260, 1044, 248, 206], [516, 1044, 234, 228]],
  headapple: [[4, 1300, 231, 248], [260, 1300, 228, 248], [516, 1300, 231, 248]],
  kiwitag: [[4, 1556, 248, 221], [260, 1556, 211, 248], null],
};

// The crown and the part of the stem that disappears into the fur, per view.
// Offsets here use screen axes, measured from the head joint in its local frame.
export const cloverPins = [
  { x: 29, y: 9, turn: .27, width: 35, crop: [188, 194] },
  { x: 13, y: 6, turn: .34, width: 34, crop: [157, 161] },
  { x: -27, y: 9, turn: -.31, width: 34, crop: [177, 184] },
];

// With a folded ear the insertion point moves inward, in head coordinates.
const tuckedPins = {
  hopLoad: { ...cloverPins[1], y: -3 },
  hopAir: { ...cloverPins[1], y: 4 },
  stretchYawn: { ...cloverPins[1], y: -1 },
  halfRoll: { ...cloverPins[0], x: 12, y: 6 },
  onFlank: { ...cloverPins[0], x: 10, y: -1 },
  sploot: { ...cloverPins[0], x: 23, y: 1 },
  loaf: { ...cloverPins[0], y: 5.5 },
  pet: { ...cloverPins[0], y: 13 },
};
export const cloverPin = (view, pose) => tuckedPins[pose] || cloverPins[view];

// The reclining rabbit needs clearance at the Y nose. Both halves evaluate
// the same curve from the centre of the bridge to the outside of the frame.
export function sleepingLens(x) {
  const q = x - .5, t = 2 * Math.abs(q);
  const spread = .072 * Math.min(1, t / .28) * Math.max(0, 1 - Math.max(0, t - .28) / .55);
  const outer = .26 * Math.max(0, (t - .56) / .44) ** 1.75;
  const arch = .105 * Math.max(0, 1 - (t / .57) ** 2);
  return { u: x - Math.sign(q) * spread, drop: outer - arch };
}

// Coordinates are fractions of the trimmed painting, independent of screen scale.
// The first two neck views also have a feathered upper seam for the area under the jaw.
export const underCheekOffset = 1810;

// Closed-eye paintings without lid rectangles. Centre, width and tilt refer to the actual lens pair.
export const hoodGlasses = {
  coatRub: [1,.405,.398,.52,-5],
  coatLick: [0,.383,.511,.62,1],
  coatEar: [0,.437,.424,.60,-2],
};

// The side lens is centred over the near eye. Paired lenses use the eye midpoint.
export const fittings = {
  hopGather: [1,.212,.398,.43,0,.335,.235,.34,.63,.39],
  hopLoad: [1,.19,.44,.43,-8,.36,.29,.33,.68,.40],
  hopAir: [1,.157,.425,.39,0,.27,.25,.30,.65,.37],
  hopLand: [1,.18,.41,.43,-5,.31,.22,.32,.65,.39],
  noseLow: [1,.13,.73,.42,-15,.25,.42,.404,.68,.32],
  loaf: [0,.272,.401,.47,3,.33,.213,.29,.65,.46],
  halfRoll: [0,.334,.48,.49,-24,.30,.29,.38,.68,.51],
  onFlank: [0,.264,.635,.325,-96,.176,.53,.352,.545,.29],
  sploot: [0,.207,.55,.35,-6,.21,.28,.33,.75,.30],
  stretchLow: [1,.249,.595,.41,-8,.31,.385,.32,.775,.40],
  stretchYawn: [1,.25,.46,.41,-14,.33,.25,.34,.71,.41],
  dig: [1,.21,.55,.40,-6,.32,.37,.33,.72,.39],
  stand: [0,.421,.28,.69,0,.44,.155,.42,.51,.65],
  wash: [0,.414,.375,.51,0,.425,.235,.407,.535,.50],
};

// Closed lower-cheek contours on the trimmed cels, in hundredths of the image.
// Each side wash carries the same contour through the head deformation as its eye.
export const cheeks = {
  hopGather:[[0,37],[25,23],[46,31],[51,51],[47,60],[33,67],[17,68],[4,62],[0,54]],
  hopLoad:[[0,42],[26,26],[44,36],[46,55],[42,69],[27,77],[10,75],[0,67]],
  hopAir:[[0,42],[21,24],[39,30],[43,54],[44,64],[35,73],[17,76],[2,68]],
  hopLand:[[0,42],[24,23],[44,28],[47,54],[44,65],[30,72],[12,72],[1,65]],
  noseLow:[[0,73],[12,53],[34,41],[39,53],[39,73],[31,91],[20,98],[7,100],[0,94]],
  dig:[[4,61],[23,35],[42,39],[46,52],[45,64],[35,76],[17,78],[6,71]],
  loaf:[[3,47],[17,29],[46,28],[55,45],[55,64],[50,75],[38,79],[27,77],[20,72],[12,78],[4,77]],
  sploot:[[0,68],[11,42],[35,42],[43,59],[43,80],[36,92],[26,92],[19,86],[13,91],[4,92]],
  halfRoll:[[9,55],[24,36],[46,23],[56,28],[62,47],[56,59],[42,67],[30,76],[16,85],[10,84]],
  onFlank:[[17,37],[28,34],[39,41],[42,56],[39,64],[40,78],[41,96],[37,100],[23,99],[17,87]],
  stretchLow:[[10,65],[19,44],[39,39],[45,52],[46,73],[44,83],[29,88],[12,83]],
  stretchYawn:[[10,51],[16,38],[37,35],[45,53],[45,72],[35,80],[16,80],[10,72]],
  stand:[[7,29],[25,17],[65,16],[76,27],[79,48],[67,52],[44,50],[37,46],[30,49],[11,51]],
};

// Painted naps, in fractions of each nap image. mirror: the nap faces right, so side-view paintings flip.
// Face and neck points are [u, v] within the sleeping painting. Widths are
// fractions of that painting. The entire frame follows the slant of the eyes.
// overNeck over a collar or scarf, chin also over a collar's front, temples over a glasses arm in profile.
// Polygons are [x, y] in hundredths of the nap's width and height; ellipses [cx, cy, rx, ry, degrees] take both
// radii in hundredths of its width.
const nearEar = [[32,24],[37,19],[45,17],[52,18],[57,22],[58,28],[57,34],[50,36],[42,35],[35,32]];
export const napFittings = {
  roundnap: { view: 1, mirror: true, scale: .5, eye: [.768, .47], eyeWidth: .35, angle: -8, bridge: .16, brow: [.80, .35],
    crown: [.72, .26], top: [.71, .175], neck: [.51, .59], neckWidth: .32, neckAngle: -60,
    overNeck: [[[55,22],[62,17],[72,20],[82,27],[90,35],[96,45],[98,58],[96,70],[89,75],[76,78],[63,77],[55,73],
      [50,66],[49,56],[51,46],[54,38],[55,30]], nearEar],
    chin: [[[50,66],[55,73],[63,77],[76,78],[89,75],[96,70],[100,70],[100,98],[44,98],[44,74]]],
    // Glasses sit level; their arm runs back into the fluffy fur behind the cheek, on its way to the ear.
    temples: [nearEar, [46.5, 41.5, 7, 3, 0]] },
  bellynap: { view: 0, mirror: false, scale: .5, eye: [.572, .231], eyeWidth: .252, angle: 19.32, arched: true,
    brow: [.60, .155], crown: [.62, .155], top: [.615, .10], neck: [.52, .40], neckWidth: .23, neckAngle: 18,
    overNeck: [[[30,27],[33,33],[40,35],[47,36],[53,37],[60,39],[66,41],[71,42],[74,38],[76,30],[74,18],[66,8],[54,5],
      [42,8],[34,15]], [38.5,42,5,6.5,-30], [59.5,48.8,6.4,4.8,-15]] },
};
// The hoodie naps keep the bare naps' face; a hoodie leaves only the glasses to wear. The hood swallows their arm
// in profile; in front view they sit in the hood opening, the far lens just in front of its rim.
napFittings.roundnapHoodie = { ...napFittings.roundnap,
  temples: [[[69.2,12.3],[65.9,9.4],[60.2,6.8],[52.2,5.5],[46.1,6.1],[44.1,7.2],[41.6,11.8],[42,15.4],[41.2,16.2],
    [39.2,16.4],[36.7,18.6],[27.8,20],[20.3,24.6],[14.4,28.5],[9.7,35.5],[5.3,42.8],[2.7,52.9],[2.2,61.6],[58.8,61.6],
    [55.5,58.1],[55.2,54.2],[55.9,50],[57.3,45.4],[60.8,38.8],[66.1,32],[69.8,28.9],[69.8,14]]] };
napFittings.bellynapHoodie = { ...napFittings.bellynap };
// The cap naps keep the bare naps' face. The cap and the ears through its holes cover a glasses arm in profile
// and, behind the head, the nape of a collar or scarf.
const cap = [[32.3,22.6],[33,30],[32,31.4],[36.6,34.6],[40,34.4],[40.5,38.8],[41.2,40.8],[43.4,43.6],[47.7,45.4],
  [58.6,45.6],[86.4,39.9],[89.8,39.9],[91.7,40.8],[91.7,35.5],[91.1,32.5],[89.2,30.9],[82.7,21.9],[73.3,14.7],[68.1,12.5],
  [68,9.6],[65.9,5.7],[63.3,3.5],[59.2,2],[50.9,2.6],[49.4,5.7],[49.5,8.3],[50.5,10.1],[50.3,12.1],[43.9,12.7],[39.8,14.7],
  [37.3,18.9],[36.4,19.7],[34.8,19.5],[33.3,20.4]];
napFittings.roundnapBeehat = { ...napFittings.roundnap, overNeck: [...napFittings.roundnap.overNeck, cap], temples: [cap] };
napFittings.bellynapBeehat = { ...napFittings.bellynap };
