import { useTranslation } from 'react-i18next';
import { LuCheck } from 'react-icons/lu';
import { OpenBookIcon } from '../icons';
import { APP_EVENTS, emitAppEvent } from '../../constants/appEvents';
import { useDeckStore } from '../../store/useDeckStore';
import { formatLabelKey } from '../../utils/formatLabel';
import { SearchAddTarget } from '../card/SearchAddTarget';
import { AutosaveIndicator } from './AutosaveIndicator';

/**
 * The first line of the search page: which deck the results go into and, while one is being
 * edited, the way back to it and Done. Its name and format are changed in the editor.
 */
function EditingDeckBanner() {
  const { t } = useTranslation();
  const { deckId, deckFormat } = useDeckStore((state) => state.editingDeck);
  const cardCount = useDeckStore((state) => state.currentDeck.length);
  const onCancelEdit = useDeckStore((state) => state.cancelEdit);

  if (!deckId) {
    return (
      <div className="editing-banner">
        <SearchAddTarget />
      </div>
    );
  }

  return (
    <div className="editing-banner editing-banner-open">
      <SearchAddTarget />
      <span className="truncate text-fg-secondary max-xl:hidden">
        {t(formatLabelKey(deckFormat))} · {t('deck.cardCount', { count: cardCount })}
      </span>
      <AutosaveIndicator />
      <div className="ml-auto flex shrink-0 gap-2">
        {/* On a phone the bar at the bottom already leads there. */}
        <button
          type="button"
          onClick={() => emitAppEvent(APP_EVENTS.navigateTab, 'deck')}
          className="secondary-button max-sm:hidden"
        >
          <OpenBookIcon className="shrink-0" aria-hidden="true" />
          {t('deck.openEditor')}
        </button>
        {/* Autosave means leaving loses nothing, so it is a neutral action, not a red cancel. */}
        <button type="button" onClick={onCancelEdit} className="secondary-button">
          <LuCheck className="shrink-0" aria-hidden="true" />
          {t('deck.finishEditing')}
        </button>
      </div>
    </div>
  );
}

export default EditingDeckBanner;
