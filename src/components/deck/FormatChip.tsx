import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuX } from 'react-icons/lu';
import { formatLabelKey } from '../../utils/formatLabel';

interface FormatChipProps {
  readonly format: string;
  readonly isValid: boolean;
  /** `large` sits beside an open deck's title; the default fits a library row. */
  readonly size?: 'small' | 'large';
}

/**
 * A deck's format and its verdict on one chip: the format named, then a check or a cross in
 * the pass or fail colour. The word, the mark and its label all carry the verdict, so it
 * never rests on colour alone.
 */
export function FormatChip({ format, isValid, size = 'small' }: FormatChipProps) {
  const { t } = useTranslation();
  // A deck that turns legal while shown gets its check stamped on (a deck shown legal does not).
  const [shownValid] = useState(isValid);
  const formatName = t(formatLabelKey(format));
  const verdict = isValid ? t('validation.valid') : t('validation.invalid');
  const Mark = isValid ? LuCheck : LuX;

  return (
    <span
      className={`format-chip ${isValid ? 'format-chip-pass' : 'format-chip-fail'} ${size === 'large' ? 'format-chip-large' : ''}`}
      title={`${formatName}: ${verdict}`}
    >
      <span>{formatName}</span>
      <Mark
        key={String(isValid)}
        className={`shrink-0 ${isValid && !shownValid ? 'validity-stamp' : ''}`}
        role="img"
        aria-label={verdict}
      />
    </span>
  );
}
