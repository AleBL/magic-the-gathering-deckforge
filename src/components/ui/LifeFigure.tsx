import { useEffect, useState } from 'react';

/** How long a run of changes keeps adding to one "−3" before the tag fades. */
const DELTA_WINDOW_MS = 1500;
/** Life at or under this is critical: the figure turns crimson. */
const CRITICAL_LIFE = 5;

interface LifeTrack {
  readonly life: number;
  /** The total before the current run of changes. */
  readonly base: number;
  readonly delta: number;
  /** Counts the changes, so the nudge and the tag replay on each one. */
  readonly bump: number;
}

/**
 * The life total as the book writes a count: in gilt Cinzel Decorative, crimson once critical.
 * Each change nudges it 3px the way it went and shows the run's sum beside it ("−3") for a
 * moment, so a table can read what just happened, not only where it ended.
 */
export function LifeFigure({ life, className = '' }: { readonly life: number; readonly className?: string }) {
  const [track, setTrack] = useState<LifeTrack>({ life, base: life, delta: 0, bump: 0 });

  // Derived during render, React's pattern for state that follows a prop.
  if (track.life !== life) {
    const base = track.delta === 0 ? track.life : track.base;
    setTrack({ life, base, delta: life - base, bump: track.bump + 1 });
  }

  useEffect(() => {
    if (track.bump === 0) return undefined;
    const timer = window.setTimeout(
      () => setTrack((current) => ({ ...current, base: current.life, delta: 0 })),
      DELTA_WINDOW_MS
    );
    return () => window.clearTimeout(timer);
  }, [track.bump]);

  const direction = track.delta < 0 ? 'down' : 'up';

  return (
    <span className={`life-figure ${className}`}>
      <span aria-live="polite" className={life <= CRITICAL_LIFE ? 'text-danger' : 'text-gilt'}>
        <span key={track.bump} className={track.bump > 0 ? `life-nudge-${direction}` : undefined}>
          {life}
        </span>
      </span>
      {track.delta !== 0 ? (
        <span key={`delta-${track.bump}`} aria-hidden="true" className={`life-delta life-delta-${direction}`}>
          {track.delta > 0 ? '+' : '−'}
          {Math.abs(track.delta)}
        </span>
      ) : null}
    </span>
  );
}
