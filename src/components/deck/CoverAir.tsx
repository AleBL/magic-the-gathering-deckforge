import { CSSProperties } from 'react';

/** Fixed places, so the same deck always opens on the same air: x%, seconds, delay, size, sway. */
const MOTES = [
  [24, 9, 0, 6, 18],
  [29, 12, 3.4, 4, -14],
  [34, 10, 6.1, 5, 22],
  [38, 14, 1.2, 3, -20],
  [43, 9.5, 4.6, 8, 16],
  [47, 13, 8.2, 4, -12],
  [51, 10.5, 2.3, 6, 24],
  [55, 12.5, 5.5, 7, -18],
  [59, 9, 7.4, 4, 14],
  [63, 13.5, 0.8, 5, -22],
  [67, 11, 3.9, 8, 12],
  [71, 12, 6.8, 4, -16],
  [75, 9.5, 2.9, 6, 20],
  [79, 14, 9.3, 3, -18],
  [83, 10, 5.1, 7, -12],
  [87, 12, 1.7, 5, 18],
  [91, 11, 7.9, 4, -20],
  [95, 13, 4.2, 6, 14]
] as const;

// Rain falls thicker than the rest: every drop has a second one between it and the next.
const DROPS = [...MOTES, ...MOTES.map(([x, t, d, s, sway]) => [x + 2.1, t * 0.8, d + 2.7, s, sway] as const)];

/** The air over an open deck's cover, in the deck's color: rain, leaves, feathers, violet lights or embers. */
export function CoverAir({ cloth }: { readonly cloth: string }) {
  return (
    <span className="cover-air" data-cloth={cloth} aria-hidden="true">
      {(cloth === 'U' ? DROPS : MOTES).map(([x, seconds, delay, size, sway]) => (
        <span
          key={x}
          style={
            {
              '--x': `${x}%`,
              '--t': `${seconds}s`,
              '--d': `${-delay}s`,
              '--s': `${size}px`,
              '--sway': `${sway}px`
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}
