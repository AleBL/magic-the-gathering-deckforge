import { useTranslation } from 'react-i18next';
import { LuBan } from 'react-icons/lu';
import { ErrorIcon, WarningIcon } from '../icons';
import { cardFormatStatus } from '../../utils/deckValidator';

/** Why a card cannot be played as it is in the deck's format; nothing for a card that can. */
export function CardStatusChip({ status }: { readonly status: ReturnType<typeof cardFormatStatus> }) {
  const { t } = useTranslation();
  if (status === 'banned') {
    return (
      <span className="deck-card-status-chip-banned">
        <LuBan className="text-danger text-xs shrink-0" />
        {t('cardDetails.banned')}
      </span>
    );
  }
  if (status === 'restricted') {
    return (
      <span className="deck-card-status-chip-restricted">
        <WarningIcon className="text-warning text-xs shrink-0" />
        {t('cardDetails.restricted')}
      </span>
    );
  }
  if (status === 'invalid') {
    return (
      <span className="deck-card-status-chip-invalid" title={t('cardDetails.invalidInFormatHint')}>
        <ErrorIcon className="text-accent text-xs shrink-0" />
        {t('cardDetails.invalidInFormat')}
      </span>
    );
  }
  return null;
}
