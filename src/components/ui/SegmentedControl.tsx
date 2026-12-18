import { KeyboardEvent, ReactNode, useLayoutEffect, useRef, useState } from 'react';

export interface SegmentedOption<T extends string> {
  readonly value: T;
  readonly label: ReactNode;
  /** The name read out when the visible label is an abbreviation or an icon. */
  readonly ariaLabel?: string;
  readonly title?: string;
}

interface SegmentedControlProps<T extends string> {
  readonly options: readonly SegmentedOption<T>[];
  readonly value: T;
  readonly onChange: (value: T) => void;
  readonly ariaLabel: string;
  readonly className?: string;
  /** Extra classes for each option, to size it for the row it sits in. */
  readonly optionClassName?: string;
}

/**
 * One choice out of a few, side by side: the card size, the deck's view. The chosen one takes
 * the selection's sea-green tint and edge, drawn once and slid from option to option (200ms),
 * so the eye follows the change instead of seeing two segments blink.
 *
 * A radio group: Tab reaches the chosen option, the arrow keys move the choice.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
  optionClassName = ''
}: SegmentedControlProps<T>) {
  const rootRef = useRef<HTMLDivElement>(null);
  // The options are usually built inline: their values, not the array, say when to measure again.
  const optionsKey = options.map((option) => option.value).join('|');
  const [mark, setMark] = useState<{ x: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const place = () => {
      const checked = root.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]');
      const next = checked ? { x: checked.offsetLeft, width: checked.offsetWidth } : null;
      setMark((current) => (current && next && current.x === next.x && current.width === next.width ? current : next));
    };
    place();
    // The labels' web font and a wrapping row both move the options after the first layout.
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(place);
    observer.observe(root);
    return () => observer.disconnect();
  }, [value, optionsKey]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = options.findIndex((option) => option.value === value);
    const next = options[(index + step + options.length) % options.length];
    onChange(next.value);
    rootRef.current?.querySelector<HTMLButtonElement>(`[data-value="${next.value}"]`)?.focus();
  };

  return (
    <div ref={rootRef} role="radiogroup" aria-label={ariaLabel} className={`segmented ${className}`}>
      {mark ? (
        <span
          aria-hidden="true"
          className="segmented-mark"
          style={{ width: mark.width, transform: `translateX(${mark.x}px)` }}
        />
      ) : null}
      {options.map((option) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            data-value={option.value}
            aria-checked={checked}
            aria-label={option.ariaLabel}
            title={option.title}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={onKeyDown}
            className={`segmented-option ${optionClassName}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
