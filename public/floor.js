export const lanes = [-5.2, 0, 5.2];
export const nearest = (x) => Math.max(0, Math.min(2, Math.round(x / 5.2) + 1));
export const free = (x, z) =>
  (Math.abs(z) > 9.96 || Math.abs(x - lanes[nearest(x)]) < 1.46) &&
  (z < 12.18 || lanes.every((a) => Math.abs(x - a - 1.2) > 1.04));
export function route(T, start, short = false) {
  const V = T.Vector3;
  const points = [];
  for (let k = 0; k < (short ? 1 : 3); k++) {
    const x = lanes[(start + k) % 3],
      dir = k % 2 ? -1 : 1;
    if (!k) points.push(new V(x, 1.58, 12));
    points.push(new V(x, 1.58, 8.3 * dir));
    if (short) {
      points.push(new V(x, 1.58, 5));
      break;
    }
    points.push(new V(x, 1.58, 0), new V(x, 1.58, -8.3 * dir));
    if (k < 2) {
      const target = lanes[(start + k + 1) % 3],
        s = Math.sign(target - x);
      points.push(
        new V(x + 0.38 * s, 1.58, -10.55 * dir),
        new V(x + 1.4 * s, 1.58, -11 * dir),
        new V(target - 1.4 * s, 1.58, -11 * dir),
        new V(target - 0.38 * s, 1.58, -10.55 * dir),
      );
    } else points.push(new V(x, 1.58, -10.6));
  }
  const path = new T.CatmullRomCurve3(points);
  return path;
}
