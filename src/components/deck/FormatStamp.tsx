import { useTranslation } from 'react-i18next';
import { LuCheck, LuX } from 'react-icons/lu';
import { formatLabelKey } from '../../utils/formatLabel';

interface FormatStampProps {
  readonly format: string;
  readonly isValid: boolean;
  /** `large` sits beside an open deck's title; the default fits a library row. */
  readonly size?: 'small' | 'large';
}

/**
 * A deck's format punched like a smith's stamp, in the pass or the fail ink. The word, the
 * mark and its label all carry the verdict, so it never rests on colour alone.
 */
export function FormatStamp({ format, isValid, size = 'small' }: FormatStampProps) {
  const { t } = useTranslation();
  const formatName = t(formatLabelKey(format));
  const verdict = isValid ? t('validation.valid') : t('validation.invalid');
  const Mark = isValid ? LuCheck : LuX;

  return (
    <span
      className={`format-stamp ${isValid ? 'format-stamp-pass' : 'format-stamp-fail'} ${size === 'large' ? 'format-stamp-large' : ''}`}
      title={`${formatName}: ${verdict}`}
    >
      <span>{formatName}</span>
      <Mark className="shrink-0" role="img" aria-label={verdict} />
    </span>
  );
}
