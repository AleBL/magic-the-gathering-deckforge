import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck } from 'react-icons/lu';
import { formatLabelKey } from '../../utils/formatLabel';

interface FormatChipProps {
  readonly format: string;
  readonly isValid: boolean;
  /** `large` sits beside an open deck's title; the default fits a library row. */
  readonly size?: 'small' | 'large';
}

/**
 * A deck's format and its verdict on one chip: the format named, then a check or the word
 * "invalid" in the pass or fail colour, so the verdict never rests on colour alone. A cross in the
 * word's place read as a button that removes the format.
 */
export function FormatChip({ format, isValid, size = 'small' }: FormatChipProps) {
  const { t } = useTranslation();
  // A deck that turns legal while shown gets its check stamped on (a deck shown legal does not).
  const [shownValid] = useState(isValid);
  const formatName = t(formatLabelKey(format));
  // In a list, and on a phone, the chip has a narrow place: "Moderno (Modern)" keeps to its first name there.
  const [, shortName, otherName] = /^(.+?)( \(.+\))?$/.exec(formatName) ?? ['', formatName];
  const verdict = isValid ? t('validation.valid') : t('validation.invalid');

  return (
    <span
      className={`format-chip ${isValid ? 'format-chip-pass' : 'format-chip-fail'} ${size === 'large' ? 'format-chip-large' : ''}`}
      title={`${formatName}: ${verdict}`}
    >
      <span>
        {shortName}
        {size === 'large' && otherName ? <span className="max-sm:hidden">{otherName}</span> : null}
      </span>
      {isValid ? (
        <LuCheck className={`shrink-0 ${shownValid ? '' : 'validity-stamp'}`} role="img" aria-label={verdict} />
      ) : (
        <span className="format-chip-word">{verdict.toLowerCase()}</span>
      )}
    </span>
  );
}
