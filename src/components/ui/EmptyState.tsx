import React from 'react';
import { useTranslation } from 'react-i18next';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  compact?: boolean;
  description?: string;
  /** Quieter alternatives shown next to the primary action, e.g. on a first run. */
  secondaryActions?: { label: string; onClick: () => void }[];
  action?: {
    label: string;
    onClick: () => void;
  };
  suggestions?: {
    label: string;
    onClick: () => void;
  }[];
}

const RAYS = Array.from({ length: 41 }, (_, i) => {
  const angle = Math.PI + (Math.PI * i) / 40;
  const at = (turn: number, reach: number) =>
    `${(Math.cos(angle + turn) * reach).toFixed(1)} ${(Math.sin(angle + turn) * reach * 0.66 + 32).toFixed(1)}`;
  return `M${at(-0.011, 40)}L${at(0, i % 2 ? 66 : 86)}L${at(0.011, 40)}Z`;
}).join('');
const GROUND = [36, 41, 46, 51, 56]
  .map((y, i) => `M${15 * i - 84} ${y}H${84 - 15 * i}V${y + 1.2 - i * 0.12}H${15 * i - 84}Z`)
  .join('');

/** The engraver's rays behind the drawing, long and short in turn, over a ground of hatching. */
function Rays() {
  return (
    <svg viewBox="-100 -62 200 124" className="state-plate-rays">
      <path d={RAYS + GROUND} />
    </svg>
  );
}

/**
 * An empty page in the book's own hand: the title in Cinzel, a short gilt rule, one line, one
 * action. It used to be an icon in a grey circle over a sans title, the SaaS empty state the rest
 * of the book had left. `compact` is the note inside a small panel: icon and line, no title.
 */
function EmptyState({ icon, title, compact, description, action, secondaryActions, suggestions }: EmptyStateProps) {
  const { t } = useTranslation();

  if (compact) {
    return (
      <div className="flex flex-col items-center justify-center gap-1 px-3 py-2 text-center animate-fadeIn">
        {icon ? <span className="text-base text-gilt">{icon}</span> : null}
        <p className="text-xs font-semibold text-fg-secondary text-balance">{title}</p>
        {description ? <p className="text-xs text-fg-muted text-pretty">{description}</p> : null}
      </div>
    );
  }

  return (
    <div className="state-note animate-fadeIn">
      {icon ? (
        <span className="state-plate" aria-hidden="true">
          <Rays />
          {icon}
        </span>
      ) : null}
      <h2 className="state-note-title">{title}</h2>
      <span className="state-note-rule" aria-hidden="true" />
      {description ? <p className="state-note-line">{description}</p> : null}

      {action || secondaryActions?.length ? (
        <div className="state-note-actions">
          {action ? (
            <button type="button" onClick={action.onClick} className="primary-button">
              {action.label}
            </button>
          ) : null}
          {secondaryActions?.map((secondary) => (
            <button key={secondary.label} type="button" onClick={secondary.onClick} className="secondary-button">
              {secondary.label}
            </button>
          ))}
        </div>
      ) : null}

      {suggestions && suggestions.length > 0 ? (
        <div className="mt-2 flex w-full flex-col items-center gap-2.5">
          <span className="text-xs font-semibold text-fg-muted">{t('common.suggestions')}</span>
          <div className="flex flex-wrap justify-center gap-2">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.label}
                type="button"
                onClick={suggestion.onClick}
                className="min-h-9 rounded-full border border-line-strong bg-surface-1 px-3.5 font-book text-[length:calc(16px*var(--text-k,1))] text-fg-secondary transition-colors hover:border-accent hover:text-accent"
              >
                {suggestion.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default EmptyState;
