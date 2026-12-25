import { useTranslation } from 'react-i18next';
import { LuEllipsis } from 'react-icons/lu';
import { dispatchPendingAction } from '../../hooks/usePendingAction';

/**
 * Phones: the open deck's main actions stay in reach of the thumb. The toolbars that carry them are
 * hidden below `sm`; "More" opens the page menu, whose button is at the top of the window. Above the
 * layers the cards use inside themselves (up to z-30), which painted over the buttons.
 */
export function DeckPhoneActions({ isEmpty }: { readonly isEmpty: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="deck-phone-actions sm:hidden sticky bottom-0 z-40 flex gap-2 border-t border-line bg-surface-0 px-4 py-2">
      <button
        type="button"
        className="secondary-button flex-1 h-11"
        onClick={() => dispatchPendingAction('playtest-deck')}
        disabled={isEmpty}
      >
        {t('playtest.playtest')}
      </button>
      {/* Edit leads: building a deck is done far more often than testing it. */}
      <button
        type="button"
        className="primary-button flex-1 h-11"
        onClick={() => dispatchPendingAction('edit-selected-deck')}
      >
        {t('common.edit')}
      </button>
      <button
        type="button"
        className="secondary-button h-11 shrink-0"
        aria-haspopup="dialog"
        onClick={() => dispatchPendingAction('open-page-menu')}
      >
        <LuEllipsis aria-hidden="true" />
        {t('collection.moreActions')}
      </button>
    </div>
  );
}
