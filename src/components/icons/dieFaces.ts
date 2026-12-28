type Point = readonly [x: number, y: number, z: number];

const at = (degrees: number, radius: number, z: number): Point => {
  const angle = (degrees * Math.PI) / 180;
  return [radius * Math.cos(angle), radius * Math.sin(angle), z];
};
const opposite = (face: Point[]) => face.map(([x, y, z]): Point => [-x, -y, -z]);

// An icosahedron resting on a face and seen from above: that face's corners stand at 1/φ of the outline.
const TOP = [90, 210, 330].map((degrees) => at(degrees, 0.618, 0.8092));
const RIM = [150, 270, 30].map((degrees) => at(degrees, 1, 0.191));
const LOW = opposite(RIM);
const SEEN = [
  TOP,
  ...[0, 1, 2].flatMap((i) => [
    [TOP[i], RIM[i], TOP[(i + 1) % 3]],
    [TOP[i], RIM[i], LOW[(i + 1) % 3]],
    [TOP[i], RIM[(i + 2) % 3], LOW[(i + 1) % 3]]
  ])
];
const FACES = [...SEEN, ...SEEN.map(opposite)];

const AXIS: Point = [0.74, 0.62, 0.26];
const LIGHT: Point = [-0.45, 0.55, 0.7];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Rodrigues' rotation of a point about the axis the die tumbles on. */
function tumbled(point: Point, angle: number): Point {
  const [x, y, z] = point;
  const [u, v, w] = AXIS;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const along = dot(AXIS, point) * (1 - cos);
  return [
    u * along + x * cos + (v * z - w * y) * sin,
    v * along + y * cos + (w * x - u * z) * sin,
    w * along + z * cos + (u * y - v * x) * sin
  ];
}

/** The die's twenty faces on a 24px square, the marked one first; `points` is empty for a face turned away. */
export function dieFaces(angle: number, hop: number): { points: string; light: number }[] {
  return FACES.map((face) => {
    const corners = face.map((point) => tumbled(point, angle));
    // A regular solid's face looks the way its centre points; 2.42 brings the sum of its corners to length 1.
    const facing = (axis: 0 | 1 | 2) => (corners[0][axis] + corners[1][axis] + corners[2][axis]) / 2.42;
    const normal: Point = [facing(0), facing(1), facing(2)];
    if (normal[2] <= 0.02) return { points: '', light: 0 };
    return {
      points: corners.map(([x, y]) => `${(12 + x * 10.8).toFixed(2)},${(12 - hop - y * 10.8).toFixed(2)}`).join(' '),
      light: Math.max(0, dot(normal, LIGHT))
    };
  });
}
