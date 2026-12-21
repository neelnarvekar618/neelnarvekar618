export const zones = [
  [9,10,11,7,2], [0,3,1,14,8], [4,5,13,12,6],
  [15,34], [16], [17], [18,23], [19], [20], [21,22],
  [24], [25], [26,27], [28,31], [29,30], [32,33],
];
export const lanes = zones.map((_, i) => (i - 1) * 5.2);
export const nearest = (x) => Math.max(0, Math.min(lanes.length - 1, Math.round(x / 5.2) + 1));
export const free = (x, z) =>
  (Math.abs(z) > 9.96 || Math.abs(x - lanes[nearest(x)]) < 1.46) &&
  (z < 12.18 || lanes.every((a) => Math.abs(x - a - 1.2) > 1.04));
export function route(T, start, short = false) {
  const V = T.Vector3;
  const points = [];
  for (let k = 0; k < (short ? 1 : lanes.length); k++) {
    const x = lanes[(start + k) % lanes.length],
      dir = k % 2 ? -1 : 1;
    if (!k) points.push(new V(x, 1.58, 12));
    points.push(new V(x, 1.58, 8.3 * dir));
    if (short) {
      points.push(new V(x, 1.58, 5));
      break;
    }
    points.push(new V(x, 1.58, 0), new V(x, 1.58, -8.3 * dir));
    if (k < lanes.length - 1) {
      const target = lanes[(start + k + 1) % lanes.length],
        s = Math.sign(target - x);
      points.push(
        new V(x + 0.38 * s, 1.58, -10.55 * dir),
        new V(x + 1.4 * s, 1.58, -11 * dir),
        ...Array.from({length: Math.max(0, Math.round(Math.abs(target-x)/5.2)-1)},
          (_, j) => new V(x + (j+1)*s*5.2, 1.58, -11*dir)),
        new V(target - 1.4 * s, 1.58, -11 * dir),
        new V(target - 0.38 * s, 1.58, -10.55 * dir),
      );
    } else points.push(new V(x, 1.58, -10.6 * dir));
  }
  const path = new T.CatmullRomCurve3(points);
  path.arcLengthDivisions = 4096;
  return path;
}
