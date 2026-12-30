import { SVGProps, useEffect, useRef } from 'react';
import { isStill } from '../../utils/travel';
import { dieFaces } from './dieFaces';

const ROLL_MS = 1250;
const REST_MS = 850;

/** A D20 thrown on the table, landing on its gold face: once when it has a value to show, over and over without. */
export function RollingDie({
  value,
  className = '',
  ...props
}: Omit<SVGProps<SVGSVGElement>, 'values'> & { readonly value?: number }) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const faces = [...ref.current!.querySelectorAll('polygon')];
    const figure = ref.current!.querySelector('text');
    const paint = (progress: number) => {
      const eased = 1 - (1 - progress) ** 3;
      const hop = Math.abs(Math.sin(eased * Math.PI * 3)) * (1 - progress) * 4.5;
      dieFaces((eased - 1) * Math.PI * 4, hop).forEach(({ points, light }, index) => {
        faces[index].setAttribute('points', points);
        faces[index].style.setProperty('--light', `${Math.round(46 + 54 * light)}%`);
      });
      figure?.setAttribute('opacity', progress === 1 ? '1' : '0');
    };
    if (isStill()) return paint(1);

    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const elapsed = Math.max(0, now - start);
      paint(Math.min(1, (value ? elapsed : elapsed % (ROLL_MS + REST_MS)) / ROLL_MS));
      if (!value || elapsed < ROLL_MS) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <svg
      ref={ref}
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      focusable="false"
      aria-hidden="true"
      {...props}
      className={`glyph rolling-die ${className}`}
    >
      {Array.from({ length: 20 }, (_, index) => (
        <polygon key={index} />
      ))}
      {value ? (
        <text x="12" y="13.9" textAnchor="middle">
          {value}
        </text>
      ) : null}
    </svg>
  );
}
