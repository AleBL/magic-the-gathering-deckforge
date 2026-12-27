import { useState } from 'react';
import { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { LuChevronDown, LuChevronUp } from 'react-icons/lu';
import { SuccessIcon, WarningIcon } from '../icons';
import { useNoteList } from '../../hooks/useNoteList';
import { ValidationResult, ValidationError } from '../../utils/deckValidator';
import { formatLabelKey } from '../../utils/formatLabel';

interface DeckValidationBadgeProps {
  validation: ValidationResult;
  formatKey: string;
  /** Where the format tag beside the name already carries the check, a valid deck needs no line. */
  hideWhenValid?: boolean;
}

/** The first problem in a few words, for the closed line; the list below has the full sentences. */
function shortReason({ key, params }: ValidationError, t: TFunction, format: string): string {
  // The two size problems: what is missing, or what is over where the size is exact, not the total.
  if (typeof params?.size === 'number') {
    const missing = params.size - Number(params.count);
    return t(missing > 0 ? 'validation.short.missingCards' : 'validation.short.extraCards', {
      count: Math.abs(missing),
      size: params.size
    });
  }
  return t(`validation.short.${key}`, { ...params, defaultValue: t(`validation.${key}`, { ...params, format }) });
}

/** The open deck's verdict and its problems. A library row shows the same verdict as a FormatChip. */
function DeckValidationBadge({ validation, formatKey, hideWhenValid = false }: DeckValidationBadgeProps) {
  const { t } = useTranslation();
  const { noteRef, isOpen: isExpanded, toggle, listTabIndex } = useNoteList<HTMLDivElement>();

  const hasErrors = validation.errors.length > 0;
  const format = t(formatLabelKey(formatKey));
  const [firstError] = validation.errors;
  const summary = firstError ? shortReason(firstError, t, format) : null;
  const StatusIcon = validation.isValid ? SuccessIcon : WarningIcon;
  // Shown legal from the start, the check sits still; turned legal while editing, it is stamped.
  const [shownValid] = useState(validation.isValid);

  // Valid is the ordinary state, so it is a line of text rather than a green panel: the panel
  // outranked the list it described and, on a phone, pushed the first card off the screen.
  // Only a problem earns the banner.
  if (validation.isValid && !hasErrors) {
    if (hideWhenValid) return null;
    return (
      <p className="flex items-center gap-2 text-sm text-fg-secondary">
        <SuccessIcon className={`shrink-0 text-success ${shownValid ? '' : 'validity-stamp'}`} aria-hidden="true" />
        {t('validation.validFor', { format })}
      </p>
    );
  }

  return (
    <div
      ref={noteRef}
      className={`alert-banner ${validation.isValid ? 'alert-banner-success' : 'alert-banner-danger'}`}
    >
      <button
        type="button"
        onClick={() => hasErrors && toggle()}
        className={`validation-badge-header select-none flex justify-between items-center gap-3 w-full text-left p-1 rounded ${hasErrors ? 'cursor-pointer hover:bg-surface-2 transition-colors duration-150' : ''}`}
        aria-expanded={hasErrors ? isExpanded : undefined}
        disabled={!hasErrors}
      >
        <span className="flex min-w-0 items-center gap-x-2">
          <StatusIcon
            className={`shrink-0 ${validation.isValid ? 'text-success' : 'text-danger'}`}
            aria-hidden="true"
          />
          <span className="font-medium text-fg min-w-0">
            {validation.isValid ? (
              t('validation.validFor', { format })
            ) : (
              <>
                <span className="line-clamp-1 max-sm:hidden">{summary}</span>
                <span className="sm:hidden">{t('validation.issueCount', { count: validation.errors.length })}</span>
              </>
            )}
          </span>
          {/* A phone keeps the line to the verdict too; opened, the list has every reason. */}
          {validation.errors.length > 1 ? (
            <span className="shrink-0 text-fg-muted max-sm:hidden">
              {t('validation.moreIssues', { count: validation.errors.length - 1 })}
            </span>
          ) : null}
        </span>
        {hasErrors ? (
          <span className="text-fg-muted shrink-0">
            {isExpanded ? <LuChevronUp className="w-3.5 h-3.5" /> : <LuChevronDown className="w-3.5 h-3.5" />}
          </span>
        ) : null}
      </button>

      {hasErrors && isExpanded ? (
        <ul tabIndex={listTabIndex} className="mt-2 space-y-1 text-sm border-t border-line pt-2 list-disc pl-5">
          {validation.errors.map((err: ValidationError, i: number) => (
            <li key={i} className="text-fg-secondary">
              {t(`validation.${err.key}`, { ...err.params, format }) as string}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export default DeckValidationBadge;
