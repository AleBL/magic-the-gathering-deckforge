import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuFolderOpen, LuTriangleAlert, LuX } from 'react-icons/lu';
import { ImportIcon } from '../icons';
import { SAMPLE_DECK_TEXT } from '../../constants/sampleDeck';
import { dispatchPendingAction } from '../../hooks/usePendingAction';
import { parseDeckText } from '../../services/deckImportService';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { ImportPreview } from './ImportPreview';

interface DeckTextImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (text: string) => void;
  /** Pre-fills the list when the modal opens, e.g. with the sample deck. */
  initialText?: string;
  isImporting: boolean;
  errorMsg: string | null;
}

function DeckTextImportModal({
  isOpen,
  onClose,
  onImport,
  isImporting,
  errorMsg,
  initialText = ''
}: DeckTextImportModalProps) {
  const { t } = useTranslation();
  const [textDeckList, setTextDeckList] = useState('');
  // Mounted even while closed (it renders null), so both are gated on isOpen.
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen);
  useEscapeKey(onClose, isOpen);

  useEffect(() => {
    setTextDeckList(isOpen ? initialText : '');
  }, [isOpen, initialText]);

  const parsed = useMemo(() => (isOpen ? parseDeckText(textDeckList) : []), [isOpen, textDeckList]);
  const copies = parsed.reduce((sum, { quantity }) => sum + quantity, 0);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay animate-fadeIn">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="deck-text-import-title"
        className="modal-container modal-container-medium w-full import-dialog flex flex-col max-h-[90vh] overflow-hidden !p-0"
      >
        {/* Modal Header */}
        <div className="modal-header-container">
          <h3 id="deck-text-import-title" className="modal-title">
            <ImportIcon aria-hidden="true" />
            {t('deck.importTextListTitle')}
          </h3>
          <button type="button" onClick={onClose} aria-label={t('common.close')} className="modal-close-btn">
            <LuX />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 flex flex-col gap-4 overflow-y-auto">
          <p id="deck-text-import-help" className="text-sm text-fg-secondary">
            {t('deck.pasteTextList')}
          </p>

          <div className={parsed.length > 0 ? 'import-split' : 'contents'}>
            <textarea
              rows={10}
              value={textDeckList}
              onChange={(e) => setTextDeckList(e.target.value)}
              disabled={isImporting}
              placeholder="4 Lightning Bolt&#10;2 Llanowar Elves&#10;1 Black Lotus"
              aria-labelledby="deck-text-import-title"
              aria-describedby="deck-text-import-help deck-text-import-count"
              className="w-full text-sm font-mono p-3 bg-surface-2 text-fg border border-line-strong rounded-lg focus:ring-2 focus:ring-focus focus:border-transparent outline-none transition resize-none disabled:opacity-60"
            />
            {parsed.length > 0 ? <ImportPreview parsed={parsed} /> : null}
          </div>

          {/* What the list gives before it is sent: a line that is not a card was only found out
              after the whole lookup. */}
          <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p id="deck-text-import-count" className="text-sm text-fg-secondary" aria-live="polite">
              {parsed.length > 0 ? (
                <>
                  <b className="import-count">{copies}</b> {t('deck.importCount', { count: copies })} ·{' '}
                  <b className="import-count">{parsed.length}</b> {t('deck.importLines', { count: parsed.length })}
                </>
              ) : (
                t('deck.importNothingYet')
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              {textDeckList.trim() ? null : (
                <button type="button" className="ghost-button" onClick={() => setTextDeckList(SAMPLE_DECK_TEXT)}>
                  {t('deck.importSample')}
                </button>
              )}
              <button
                type="button"
                className="secondary-button"
                disabled={isImporting}
                onClick={() => {
                  onClose();
                  dispatchPendingAction('import-deck-file');
                }}
              >
                <LuFolderOpen aria-hidden="true" />
                {t('deck.importOpenFile')}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="text-xs text-danger bg-danger-soft dark:text-danger p-3 rounded-lg border border-danger/40 flex items-center gap-1.5">
              <LuTriangleAlert className="text-danger shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="modal-footer-container">
          <button type="button" onClick={onClose} disabled={isImporting} className="secondary-button">
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={() => onImport(textDeckList)}
            disabled={isImporting || parsed.length === 0}
            className="primary-button disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isImporting ? (
              <>
                <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                {t('deck.importing')}
              </>
            ) : (
              <>
                <ImportIcon />
                {t('deck.importAction')}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeckTextImportModal;
