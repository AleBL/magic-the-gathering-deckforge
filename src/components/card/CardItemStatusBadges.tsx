import { useTranslation } from 'react-i18next';
import { BanIcon, CrownIcon, ErrorIcon, WarningIcon } from '../icons';

interface CardItemStatusBadgesProps {
  readonly isCommander: boolean;
  readonly isBanned: boolean;
  readonly isRestricted: boolean;
  readonly isInvalid: boolean;
  readonly isInactiveToken: boolean;
}

/** The top-corner overlay badges: commander crown, banned/restricted/invalid, inactive token. */
export function CardItemStatusBadges({
  isCommander,
  isBanned,
  isRestricted,
  isInvalid,
  isInactiveToken
}: CardItemStatusBadgesProps) {
  const { t } = useTranslation();

  if (!isCommander && !isBanned && !isRestricted && !isInvalid && !isInactiveToken) return null;

  // The badges sit at the top of the art box, not on the frame's top bar: there they covered the
  // card name and the mana cost, the two things a player reads first. The fills are solid, so
  // they carry no backdrop blur. A small card has no room for two in a row: the second goes under.
  return (
    <div className="pointer-events-none absolute inset-x-2 top-[12%] z-10 flex flex-wrap gap-1">
      {isCommander && (
        <div className="bg-warning-fill text-on-warning px-2 py-0.5 rounded-full text-xs font-semibold shadow-md border border-warning flex items-center gap-1 select-none">
          <CrownIcon className="shrink-0" aria-hidden="true" />
          {t('cardDetails.commanderBadge')}
        </div>
      )}

      {isBanned && (
        <div className="ml-auto bg-danger-fill text-on-danger px-2 py-0.5 rounded-full text-xs font-semibold shadow-md border border-danger flex items-center gap-1 select-none">
          <BanIcon className="shrink-0" aria-hidden="true" />
          {t('cardDetails.banned')}
        </div>
      )}

      {isRestricted && (
        <div className="ml-auto bg-warning-fill text-on-warning px-2 py-0.5 rounded-full text-xs font-semibold shadow-md border border-warning flex items-center gap-1 select-none">
          <WarningIcon className="shrink-0" aria-hidden="true" />
          {t('cardDetails.restricted')}
        </div>
      )}

      {isInvalid && (
        <div
          title={t('cardDetails.invalidInFormatHint')}
          className="pointer-events-auto ml-auto bg-surface-3 text-fg px-2 py-0.5 rounded-full text-xs font-semibold shadow-md border border-accent/50 flex items-center gap-1 select-none"
        >
          <ErrorIcon className="shrink-0" aria-hidden="true" />
          {t('cardDetails.invalidInFormat')}
        </div>
      )}

      {isInactiveToken && (
        <div className="bg-slate-800/95 dark:bg-slate-900/95 text-slate-350 dark:text-slate-400 px-2 py-0.5 rounded-md text-xs font-semibold shadow-md border border-slate-700/60 flex items-center gap-1 select-none">
          <span className="w-1 h-1 rounded-full bg-slate-400" />
          {t('common.inactive')}
        </div>
      )}
    </div>
  );
}
