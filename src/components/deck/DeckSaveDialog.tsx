import { useTranslation } from 'react-i18next';
import { LuCheck, LuX } from 'react-icons/lu';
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
        className="modal-container modal-container-medium w-full max-h-[90dvh] flex flex-col !p-0 overflow-hidden animate-fadeIn mx-auto"
      >
        <div className="min-h-0 overflow-y-auto p-6 pb-0 md:p-8 md:pb-0">
          <h3 id="deck-save-title" className="text-xl font-semibold text-fg mb-4">
            {title ?? t('deck.saveDeck')}
          </h3>

          <div className="space-y-4 mb-6">
            <div>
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

        <div className="flex gap-3 border-t border-line px-6 py-4 md:px-8">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-2 bg-surface-3 hover:bg-surface-3 text-fg rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
          >
            <LuX />
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={onSave}
            className="flex-1 px-4 py-2 bg-primary hover:bg-primary-hover text-on-primary rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
          >
            <LuCheck />
            {confirmLabel ?? t('deck.save')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeckSaveDialog;
