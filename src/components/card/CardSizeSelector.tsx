import { useTranslation } from 'react-i18next';
import { CardSize } from '../../types';
import { CARD_SIZES } from '../../constants';
import { SegmentedControl } from '../ui/SegmentedControl';

interface CardSizeSelectorProps {
  selectedSize: CardSize;
  onSizeChange: (size: CardSize) => void;
  /** The control's name beside it, where no heading above says it already. */
  hasLabel?: boolean;
}

/** A card as it lies on the page: name, picture, text. */
function CardMark({ size }: { size: CardSize }) {
  return (
    <svg viewBox="0 0 20 28" className="card-size-mark" data-size={size} aria-hidden="true">
      <rect x="1" y="1" width="18" height="26" rx="2.5" />
      <path d="M4 3.5h12v2.5H4zM4 17.5h12v6.5H4z" />
      <path d="M4 7.5h12v8.5H4z" className="card-size-art" />
    </svg>
  );
}

// The four sizes are drawn, not lettered: "P M G GG" read as a shirt's.
function CardSizeSelector({ selectedSize, onSizeChange, hasLabel = false }: CardSizeSelectorProps) {
  const { t } = useTranslation();
  const control = (
    <SegmentedControl
      ariaLabel={t('search.cardSize')}
      value={selectedSize}
      onChange={onSizeChange}
      options={CARD_SIZES.map((size) => ({
        value: size,
        label: <CardMark size={size} />,
        ariaLabel: t(`search.${size}`),
        title: t('search.cardSizeIs', { size: t(`search.${size}`) })
      }))}
      className="w-auto"
      optionClassName="flex-1 sm:flex-auto min-h-[44px] sm:min-h-9 px-2.5"
    />
  );
  if (!hasLabel) return control;
  return (
    <div className="flex items-center gap-2 text-sm whitespace-nowrap text-fg-secondary">
      <span aria-hidden="true">{t('search.cardSize')}</span>
      {control}
    </div>
  );
}

export default CardSizeSelector;
