import { describe, expect, it } from 'vitest';
import { dieFaces } from '../dieFaces';

const corners = (points: string) => points.split(' ').map((pair) => pair.split(',').map(Number));
const reach = ([x, y]: number[]) => Math.hypot(x - 12, y - 12);

describe('dieFaces', () => {
  it('rests as a D20 does: ten faces seen inside a hexagon, the marked one upright in the middle', () => {
    const faces = dieFaces(0, 0);
    const seen = faces.filter(({ points }) => points);
    expect(faces).toHaveLength(20);
    expect(seen).toHaveLength(10);

    const [top, left, right] = corners(faces[0].points);
    expect(top[0]).toBe(12);
    expect(left[1]).toBe(right[1]);
    expect(top[1]).toBeLessThan(left[1]);

    const rim = new Set(seen.flatMap(({ points }) => points.split(' ')).filter((pair) => reach(corners(pair)[0]) > 10));
    expect(rim.size).toBe(6);
  });

  it('shows every face at some moment of a full tumble and never leaves the hexagon’s circle', () => {
    const shown = new Set<number>();
    for (let step = 0; step < 60; step++) {
      dieFaces((step / 60) * Math.PI * 2, 0).forEach(({ points }, index) => {
        if (!points) return;
        shown.add(index);
        corners(points).forEach((corner) => expect(reach(corner)).toBeLessThan(11));
      });
    }
    expect(shown.size).toBe(20);
  });
});
