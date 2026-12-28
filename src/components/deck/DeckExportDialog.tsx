import { logger } from '../../utils/logger';
import { KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuLink, LuX } from 'react-icons/lu';
import { CopyIcon, DownloadIcon, ExportIcon, FileCodeIcon, PortraitIcon, ScrollIcon, SwordsIcon } from '../icons';
import { DeckZone } from '../../types/enums';
import { Deck } from '../../types/Deck';
import { ShowToastFn } from '../../types/Toast';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useSwipeToClose } from '../../hooks/useSwipeToClose';
import { buildDeckFileContent, buildShareUrl } from '../../services/deckShare';
import { deckExportFileName, deckToArenaText, deckToDecText, deckToListText } from '../../utils/deckText';
import { downloadAsText, downloadBlob } from '../../services/fileDownload';
import { renderDeckImage } from '../../utils/deckImage';

interface DeckExportDialogProps {
  deck: Deck;
  onExportJson: (deck: Deck) => void;
  onExportDec: (deck: Deck) => void;
  onCancel: () => void;
  showToast: ShowToastFn;
}

const FORMATS = [
  { id: 'arena', icon: SwordsIcon },
  { id: 'list', icon: ScrollIcon },
  { id: 'link', icon: LuLink },
  { id: 'image', icon: PortraitIcon },
  { id: 'dec', icon: FileCodeIcon },
  { id: 'deck', icon: ExportIcon },
  { id: 'json', icon: FileCodeIcon }
] as const;
type Format = (typeof FORMATS)[number]['id'];
/** These leave as a file; the others are copied. */
const FILES: readonly Format[] = ['image', 'dec', 'deck', 'json'];
const COPIED_MS = 2200;

const asDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Failed to read the deck image'));
    reader.readAsDataURL(blob);
  });

/** The deck's picture, drawn only while its format is the one chosen. */
function useDeckPicture(deck: Deck, isWanted: boolean) {
  const [picture, setPicture] = useState<{ blob: Blob; url: string } | 'failed' | null>(null);
  useEffect(() => {
    if (!isWanted) return undefined;
    let isGone = false;
    renderDeckImage(deck)
      .then(async (blob) => {
        // A data address: the desktop app's security policy refuses blob: pictures.
        const url = await asDataUrl(blob);
        if (!isGone) setPicture({ blob, url });
      })
      .catch((error: unknown) => {
        logger.error('Failed to export deck image:', error);
        if (!isGone) setPicture('failed');
      });
    return () => {
      isGone = true;
      setPicture(null);
    };
  }, [deck, isWanted]);
  return picture;
}

/** Every way out of the app for a deck: the formats on one side, what leaves on the other. */
export function DeckExportDialog({ deck, onExportJson, onExportDec, onCancel, showToast }: DeckExportDialogProps) {
  const { t } = useTranslation();
  const dialogRef = useFocusTrap<HTMLDivElement>(true);
  useEscapeKey(onCancel);
  const { onTouchStart, onTouchMove, onTouchEnd, panelStyle } = useSwipeToClose<HTMLDivElement>(onCancel);
  const [format, setFormat] = useState<Format>('arena');
  const [isCopied, setIsCopied] = useState(false);
  const tabsRef = useRef<HTMLDivElement>(null);
  const picture = useDeckPicture(deck, format === 'image');

  useEffect(() => {
    if (!isCopied) return undefined;
    const timer = setTimeout(() => setIsCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [isCopied]);

  const text = useMemo(() => {
    if (format === 'arena') return deckToArenaText(deck.cards);
    if (format === 'list') return deckToListText(deck.cards);
    if (format === 'link') return buildShareUrl(deck);
    if (format === 'dec') return deckToDecText(deck);
    return null;
  }, [deck, format]);

  const countIn = (zone: DeckZone) => deck.cards.filter((card) => (card.zone ?? DeckZone.MAIN) === zone).length;
  const [main, side, maybe] = [DeckZone.MAIN, DeckZone.SIDEBOARD, DeckZone.MAYBEBOARD].map(countIn);
  const isFile = FILES.includes(format);

  const choose = (next: Format) => {
    setFormat(next);
    setIsCopied(false);
  };
  const handleTabKeys = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = FORMATS.findIndex(({ id }) => id === format);
    const next = FORMATS[(index + step + FORMATS.length) % FORMATS.length].id;
    choose(next);
    tabsRef.current?.querySelector<HTMLButtonElement>(`#export-tab-${next}`)?.focus();
  };

  const run = async () => {
    if (format === 'json') onExportJson(deck);
    else if (format === 'dec') onExportDec(deck);
    else if (format === 'deck') downloadAsText(buildDeckFileContent(deck), deckExportFileName(deck, 'deck'));
    else if (format === 'image') {
      if (picture && picture !== 'failed') downloadBlob(picture.blob, deckExportFileName(deck, 'png'));
    } else {
      try {
        await navigator.clipboard.writeText(text ?? '');
        setIsCopied(true);
      } catch (error) {
        logger.error('Failed to copy to clipboard:', error);
        showToast(t('export.copyFailed'), 'error');
      }
    }
  };

  const actionLabel = isCopied ? t('export.copied') : t(isFile ? `export.save.${format}` : `export.copy.${format}`);
  return (
    // Backdrop click is a mouse-only convenience; Escape and the close button cover the keyboard.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
    <div
      className="modal-overlay modal-overlay-sheet z-[var(--z-overlay)]"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="deck-export-dialog-title"
        className="modal-container modal-sheet-panel export-window animate-fadeIn"
        style={panelStyle}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        <div className="export-grabber sm:hidden" aria-hidden="true">
          <div className="w-10 h-1.5 rounded-full bg-surface-3" />
        </div>
        <div className="export-window-head">
          <h3 id="deck-export-dialog-title" className="modal-title min-w-0">
            <ExportIcon aria-hidden="true" />
            <span className="truncate">
              {t('deck.export')} {deck.name}
            </span>
          </h3>
          <button type="button" className="modal-close-btn" onClick={onCancel} aria-label={t('common.close')}>
            <LuX aria-hidden="true" />
          </button>
        </div>

        <div
          ref={tabsRef}
          role="tablist"
          aria-label={t('export.formats')}
          aria-orientation="vertical"
          className="export-tabs"
        >
          {FORMATS.map(({ id, icon: Icon }) => (
            <button
              key={id}
              id={`export-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={format === id}
              aria-controls="export-panel"
              tabIndex={format === id ? 0 : -1}
              onClick={() => choose(id)}
              onKeyDown={handleTabKeys}
              className="export-tab"
            >
              <Icon aria-hidden="true" />
              {t(`export.format.${id}`)}
            </button>
          ))}
        </div>

        <div id="export-panel" role="tabpanel" aria-labelledby={`export-tab-${format}`} className="export-panel">
          <p className="text-sm text-fg-secondary">{t(`export.hint.${format}`)}</p>
          {text === null ? (
            <div className="export-preview export-preview-picture">
              {format !== 'image' ? (
                <span className="export-file">
                  <FileCodeIcon aria-hidden="true" />
                  {deckExportFileName(deck, format)}
                </span>
              ) : picture === 'failed' ? (
                <p className="text-sm text-danger">{t('common.unexpectedError')}</p>
              ) : picture ? (
                <img src={picture.url} alt={t('export.imageAlt', { name: deck.name })} />
              ) : (
                <p className="text-sm text-fg-muted">{t('export.drawing')}</p>
              )}
            </div>
          ) : (
            <textarea
              readOnly
              value={text}
              rows={format === 'link' ? 4 : 12}
              aria-label={t(`export.format.${format}`)}
              onFocus={(event) => event.currentTarget.select()}
              className="export-preview custom-scrollbar"
              data-wraps={format === 'link' || undefined}
            />
          )}
          <div className="export-foot">
            <p className="text-sm text-fg-muted">
              {t('export.countMain', { count: main })}
              {side > 0 ? ` · ${t('export.countSide', { count: side })}` : ''}
              {maybe > 0
                ? ` · ${t(format === 'arena' || format === 'dec' ? 'export.maybeOut' : 'export.countMaybe', { count: maybe })}`
                : ''}
            </p>
            <button
              type="button"
              className="primary-button export-action"
              data-copied={isCopied || undefined}
              disabled={format === 'image' && (!picture || picture === 'failed')}
              onClick={run}
            >
              {isCopied ? (
                <LuCheck aria-hidden="true" />
              ) : isFile ? (
                <DownloadIcon aria-hidden="true" />
              ) : (
                <CopyIcon aria-hidden="true" />
              )}
              <span aria-live="polite">{actionLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
