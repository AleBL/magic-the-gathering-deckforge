import { useTranslation } from 'react-i18next';
import { CardSize } from '../../types';
import { CARD_SIZES } from '../../constants';
import { SegmentedControl } from '../ui/SegmentedControl';

interface CardSizeSelectorProps {
  selectedSize: CardSize;
  onSizeChange: (size: CardSize) => void;
}

function CardSizeSelector({ selectedSize, onSizeChange }: CardSizeSelectorProps) {
  const { t } = useTranslation();

  return (
    // No visible caption: the four sizes read as a size picker on their own, and the row is
    // tighter without it. The group keeps the name for screen readers.
    <SegmentedControl
      ariaLabel={t('search.cardSize')}
      value={selectedSize}
      onChange={onSizeChange}
      options={CARD_SIZES.map((size) => ({
        value: size,
        label: t(`search.${size}Initial`),
        ariaLabel: t(`search.${size}`),
        title: t(`search.${size}`)
      }))}
      className="w-auto"
      optionClassName="flex-1 sm:flex-none min-h-[44px] sm:min-h-0 px-3 sm:px-4"
    />
  );
}

export default CardSizeSelector;
