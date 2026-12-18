import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuZap } from 'react-icons/lu';
import { useDeckStore } from '../../store/useDeckStore';
import { DeckFormat } from '../../types/Deck';
import { DECK_FORMAT_OPTIONS } from '../../constants/deckFormats';
import { formatLabelKey } from '../../utils/formatLabel';
import { AutosaveIndicator } from './AutosaveIndicator';

/**
 * On the search page while a deck is being edited: a ruled line at the top of the page naming
 * the deck the results go into, with Done. It used to be a band under the header, between the
 * desk and the book, where the book's other tabs were drawn over it and all but vanished.
 */
function EditingDeckBanner() {
  const { t } = useTranslation();
  const editingDeck = useDeckStore((state) => state.editingDeck);
  const onCancelEdit = useDeckStore((state) => state.cancelEdit);
  const { deckName, deckFormat } = editingDeck;
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEditingFormat, setIsEditingFormat] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const formatSelectRef = useRef<HTMLSelectElement>(null);

  const updateDeckName = useDeckStore((state) => state.updateDeckName);
  const updateDeckFormat = useDeckStore((state) => state.updateDeckFormat);

  useEffect(() => {
    if (isEditingName) nameInputRef.current?.focus();
  }, [isEditingName]);

  useEffect(() => {
    if (isEditingFormat) formatSelectRef.current?.focus();
  }, [isEditingFormat]);

  if (!editingDeck.deckId) return null;

  return (
    <div className="editing-banner">
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <div className="flex flex-col min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-0.5 min-w-0">
            <span className="text-xs font-semibold text-warning flex items-center gap-1 leading-none shrink-0">
              <LuZap className="text-xs shrink-0" />
              {t('deck.editingDeck')}
            </span>
            <AutosaveIndicator />
          </div>
          <div className="flex items-center gap-2 w-full min-w-0">
            {isEditingName ? (
              <input
                ref={nameInputRef}
                type="text"
                value={deckName}
                onChange={(e) => updateDeckName(e.target.value)}
                onBlur={(e) => {
                  setIsEditingName(false);
                  if (!e.target.value.trim()) updateDeckName(t('deck.unnamedDeck'));
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === 'Escape') {
                    e.currentTarget.blur();
                  }
                }}
                className="bg-surface-1 text-fg text-sm font-semibold border border-line-strong rounded px-2 py-0.5 w-1/3 min-w-[120px] focus:outline-none focus:border-warning focus:ring-1 focus:ring-warning/40"
              />
            ) : (
              <button
                type="button"
                className="font-semibold text-sm text-fg flex items-baseline leading-tight min-w-0 gap-2 truncate flex-shrink cursor-pointer hover:text-warning transition-colors text-left"
                onClick={() => setIsEditingName(true)}
                title={t('deck.editDeckInfo')}
              >
                {deckName}
              </button>
            )}

            {isEditingFormat ? (
              <select
                ref={formatSelectRef}
                value={deckFormat}
                onChange={(e) => {
                  updateDeckFormat(e.target.value as DeckFormat);
                  setIsEditingFormat(false);
                }}
                onBlur={() => setIsEditingFormat(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' || e.key === 'Enter') {
                    setIsEditingFormat(false);
                  }
                }}
                className="bg-surface-1 text-fg text-xs font-semibold border border-line-strong rounded px-1 py-0.5 focus:outline-none focus:border-focus focus:ring-1 focus:ring-focus/40 cursor-pointer"
              >
                {DECK_FORMAT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.labelKey)}
                  </option>
                ))}
              </select>
            ) : (
              <button
                type="button"
                className="text-xs bg-surface-1 text-fg hover:bg-surface-2 px-1.5 py-0.5 rounded font-semibold shrink-0 border border-line-strong cursor-pointer transition-colors"
                onClick={() => setIsEditingFormat(true)}
                title={t('deck.editDeckInfo')}
              >
                {t(formatLabelKey(deckFormat))}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Right: the same "Done" the editor shows. Autosave means leaving loses nothing, so it
          is a neutral action, not a red cancel. */}
      <div className="flex gap-1.5 shrink-0">
        <button type="button" onClick={onCancelEdit} className="secondary-button">
          <LuCheck className="shrink-0" aria-hidden="true" />
          {t('deck.finishEditing')}
        </button>
      </div>
    </div>
  );
}

export default EditingDeckBanner;
