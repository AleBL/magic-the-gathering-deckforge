import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import type { Card } from '../../types/Card';

export interface CardDetailStepsProps {
  /** The open card and the list it was opened from; with no list, or a list of one, nothing is drawn. */
  readonly cardId: string;
  readonly siblings?: Card[];
  readonly onStep?: (card: Card) => void;
  /** The arrow keys walk the cards too; one of the two copies on the sheet listens. */
  readonly hasKeys?: boolean;
  readonly className?: string;
}

/** Previous and next card of the list the sheet was opened from, without going back to it. */
export function CardDetailSteps({
  cardId,
  siblings = [],
  onStep,
  hasKeys = false,
  className = ''
}: CardDetailStepsProps) {
  const { t } = useTranslation();
  const position = siblings.findIndex((sibling) => sibling.id === cardId);
  const isShown = !!onStep && position !== -1 && siblings.length > 1;

  useEffect(() => {
    if (!hasKeys || !isShown) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
      if ((event.target as HTMLElement).closest('input, select, textarea, [role="radio"]')) return;
      const next = siblings[position + step];
      if (next) onStep(next);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasKeys, isShown, siblings, position, onStep]);

  if (!isShown) return null;

  return (
    <div className={`card-steps ${className}`} role="group" aria-label={t('cardDetails.stepsLabel')}>
      <button
        type="button"
        onClick={() => onStep(siblings[position - 1])}
        disabled={position === 0}
        aria-label={t('cardDetails.previousCard')}
        title={t('cardDetails.previousCard')}
      >
        <LuChevronLeft aria-hidden="true" />
      </button>
      <span aria-live="polite">{t('cardDetails.cardOf', { position: position + 1, total: siblings.length })}</span>
      <button
        type="button"
        onClick={() => onStep(siblings[position + 1])}
        disabled={position === siblings.length - 1}
        aria-label={t('cardDetails.nextCard')}
        title={t('cardDetails.nextCard')}
      >
        <LuChevronRight aria-hidden="true" />
      </button>
    </div>
  );
}
