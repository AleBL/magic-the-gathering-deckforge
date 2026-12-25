import { useTranslation } from 'react-i18next';
import { GrimoireIcon } from '../icons';
import { DeckFormat } from '../../types/Deck';
import { DECK_FORMAT_OPTIONS } from '../../constants/deckFormats';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';

interface DeckSaveDialogProps {
  deckName: string;
  deckFormat: DeckFormat;
  onDeckNameChange: (name: string) => void;
  onDeckFormatChange: (format: DeckFormat) => void;
  onSave: () => void;
  onCancel: () => void;
  /** Heading override — defaults to "Save Deck"; "New deck" when starting one. */
  title?: string;
  /** Confirm button label — defaults to "Save"; "Create deck" when starting one. */
  confirmLabel?: string;
}

function DeckSaveDialog({
  deckName,
  deckFormat,
  onDeckNameChange,
  onDeckFormatChange,
  onSave,
  onCancel,
  title,
  confirmLabel
}: DeckSaveDialogProps) {
  const { t } = useTranslation();
  const dialogRef = useFocusTrap<HTMLDivElement>(true);
  useEscapeKey(onCancel);

  return (
    <div className="modal-overlay" style={{ zIndex: 1000 }}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="deck-save-title"
        className="modal-container w-full max-w-4xl max-h-[90dvh] flex flex-col !p-0 overflow-hidden animate-fadeIn mx-auto"
      >
        <div className="min-h-0 overflow-y-auto p-6 pb-0 md:p-8 md:pb-0">
          <h3 id="deck-save-title" className="modal-title mb-4">
            {title ?? t('deck.saveDeck')}
          </h3>

          <div className="new-deck">
            <div className="new-deck-book" data-cloth="C" aria-hidden="true">
              <span className="new-deck-book-emblem">
                <GrimoireIcon />
              </span>
              <span className="new-deck-book-name" data-empty={!deckName.trim() || undefined}>
                {deckName.trim() || t('deck.newBookPlaceholder')}
              </span>
              <span key={deckFormat} className="new-deck-book-format">
                {t(DECK_FORMAT_OPTIONS.find(({ value }) => value === deckFormat)?.labelKey ?? '')}
              </span>
            </div>
            <div className="space-y-4 min-w-0">
              <div className="new-deck-name">
                <label htmlFor="deck-name-input" className="form-label block mb-1 font-semibold text-fg-secondary">
                  {t('deck.deckNamePlaceholder')}
                </label>
                <input
                  id="deck-name-input"
                  type="text"
                  value={deckName}
                  onChange={(e) => onDeckNameChange(e.target.value)}
                  placeholder={t('deck.deckNamePlaceholder')}
                  className="w-full px-4 py-2 border border-line-strong rounded-lg bg-surface-1 text-fg focus:ring-2 focus:ring-focus"
                />
              </div>

              <fieldset className="format-choice">
                <legend className="form-label mb-1 font-semibold text-fg-secondary">{t('validation.format')}</legend>
                {DECK_FORMAT_OPTIONS.map((format) => (
                  <label key={format.value}>
                    <input
                      type="radio"
                      name="deck-format"
                      value={format.value}
                      checked={deckFormat === format.value}
                      onChange={() => onDeckFormatChange(format.value)}
                    />
                    <span className="format-choice-name">{t(format.labelKey)}</span>
                    <span className="format-choice-rule">{t(`validation.formatRules.${format.value}`)}</span>
                  </label>
                ))}
              </fieldset>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-line px-6 py-4 md:px-8">
          <button type="button" onClick={onCancel} className="secondary-button max-sm:flex-1">
            {t('common.cancel')}
          </button>
          <button type="button" onClick={onSave} className="primary-button max-sm:flex-1">
            {confirmLabel ?? t('deck.save')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeckSaveDialog;
