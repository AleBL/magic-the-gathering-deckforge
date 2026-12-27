import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { LuX } from 'react-icons/lu';
import { InfoIcon, PrinterIcon, WaitingIcon } from '../icons';
import { Card } from '../../types/Card';
import { DeckRelatedToken } from '../../types/Deck';
import { DeckZone } from '../../types/enums';
import { useProxyPrint, resolveFaceImageUrl } from '../../hooks/useProxyPrint';
import { ProxyPrintSettingsBar } from '../deck/ProxyPrintSettingsBar';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { localizedCardName } from '../../utils/cardFaces';

interface DeckProxyPrintProps {
  isOpen: boolean;
  onClose: () => void;
  cards: Card[];
  deckName?: string;
  deckRelatedTokens?: DeckRelatedToken[];
  defaultZone?: DeckZone;
}

function DeckProxyPrint({
  isOpen,
  onClose,
  cards,
  deckRelatedTokens = [],
  defaultZone = DeckZone.MAIN
}: DeckProxyPrintProps) {
  const { t } = useTranslation();
  const {
    useRealSize,
    setUseRealSize,
    spacing,
    setSpacing,
    cuttingGuide,
    setCuttingGuide,
    cardsPerRow,
    setCardsPerRow,
    zoneFilter,
    setZoneFilter,
    pageSize,
    setPageSize,
    orientation,
    setOrientation,
    isPrinting,
    printRootRef,
    tokenCards,
    mainCards,
    sideboardCards,
    maybeboardCards,
    calculatedColumns,
    calculatedRows,
    cardsPerPage,
    cssGridGapValue,
    printGridGapValue,
    borderStyle,
    facesToPrint,
    chunkedCards,
    estimatedPages,
    currentPaperWidthMm,
    currentPaperHeightMm,
    handlePrint
  } = useProxyPrint({ cards, deckRelatedTokens, defaultZone });

  // Mounted even while closed (it renders null), so both are gated on isOpen.
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen);
  useEscapeKey(onClose, isOpen);

  if (!isOpen) return null;
  const backs = facesToPrint.filter(({ faceIndex }) => faceIndex > 0).length;

  return (
    <>
      <div className="modal-overlay animate-fadeIn" style={{ zIndex: 9999 }}>
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="proxy-print-title"
          className="proxy-modal-container"
        >
          <div className="modal-header-container">
            <h3 id="proxy-print-title" className="modal-title">
              <PrinterIcon className="text-gilt" />
              {t('print.printProxies')}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('common.close')}
              className="text-fg-muted hover:text-fg-secondary p-1.5 rounded-lg hover:bg-surface-2 transition cursor-pointer"
            >
              <LuX />
            </button>
          </div>

          <ProxyPrintSettingsBar
            useRealSize={useRealSize}
            setUseRealSize={setUseRealSize}
            zoneFilter={zoneFilter}
            setZoneFilter={setZoneFilter}
            pageSize={pageSize}
            setPageSize={setPageSize}
            orientation={orientation}
            setOrientation={setOrientation}
            cardsPerRow={cardsPerRow}
            setCardsPerRow={setCardsPerRow}
            spacing={spacing}
            setSpacing={setSpacing}
            cuttingGuide={cuttingGuide}
            setCuttingGuide={setCuttingGuide}
            mainCount={mainCards.length}
            sideboardCount={sideboardCards.length}
            maybeboardCount={maybeboardCards.length}
            tokenCount={tokenCards.length}
          />

          <p className="flex items-start gap-2 px-5 pt-3 text-sm text-fg-secondary">
            <InfoIcon className="mt-1 shrink-0 text-gilt" aria-hidden="true" />
            {useRealSize ? t('print.sizeRealNote') : t('print.sizeFitNote')}
          </p>

          {/* Focusable, so the keyboard can scroll the sheets. */}
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
          <div className="proxy-preview-scroll" role="region" tabIndex={0} aria-label={t('print.preview')}>
            <div className="flex flex-col items-center gap-12 bg-surface-2 rounded-xl px-4 pt-11 pb-6">
              {chunkedCards.length === 0 ? (
                <div className="text-fg-muted py-12">{t('search.noResults')}</div>
              ) : (
                chunkedCards.map((pageCards, pageIndex) => (
                  <div
                    key={pageIndex}
                    className="bg-white text-slate-950 shadow-2xl border border-line-strong relative flex flex-col shrink-0 select-none rounded-lg p-6"
                    style={{
                      width: orientation === 'portrait' ? '170mm' : '240mm',
                      aspectRatio: orientation === 'portrait' ? '210/297' : '297/210',
                      padding: '5mm',
                      boxSizing: 'border-box'
                    }}
                  >
                    <span className="absolute -top-7 left-0 text-sm text-fg-secondary select-none">
                      {t('print.pageOf', { page: pageIndex + 1, total: estimatedPages })}
                    </span>

                    <div
                      className="grid w-full h-full"
                      style={{
                        gridTemplateColumns: `repeat(${calculatedColumns}, 1fr)`,
                        gridTemplateRows: useRealSize
                          ? `repeat(${calculatedRows}, minmax(0, 1fr))`
                          : `repeat(${calculatedRows}, max-content)`,
                        alignContent: useRealSize ? 'center' : 'start',
                        gap: cssGridGapValue,
                        justifyContent: 'center'
                      }}
                    >
                      {pageCards.map(({ card, faceIndex }, cardIndex) => {
                        const cardImageUrl = resolveFaceImageUrl(card, faceIndex);
                        return (
                          <div
                            key={cardIndex}
                            className="proxy-card-cell border"
                            style={{
                              aspectRatio: '63/88',
                              border: borderStyle,
                              borderRadius: cuttingGuide !== 'none' ? '4px' : '0'
                            }}
                          >
                            {cardImageUrl ? (
                              <img src={cardImageUrl} alt={localizedCardName(card)} className="proxy-card-image" />
                            ) : (
                              <div className="proxy-card-placeholder">
                                <span className="text-xs text-fg-muted text-center px-1 font-semibold">
                                  {localizedCardName(card)}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="modal-footer-container">
            <span className="flex-1 text-left text-sm text-fg-secondary">
              <b className="font-semibold text-fg">{t('print.sheets', { count: estimatedPages })}</b>{' '}
              {t('print.perSheet', { count: cardsPerPage })}{' '}
              {t('deck.cardCount', { count: facesToPrint.length - backs })}
              {backs > 0 ? ` ${t('print.plusBacks', { count: backs })}` : ''}.
            </span>
            <button type="button" onClick={onClose} disabled={isPrinting} className="secondary-button text-sm px-4">
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={isPrinting}
              className="primary-button text-sm px-4 flex items-center gap-2"
            >
              {isPrinting ? <WaitingIcon className="text-xs shrink-0" /> : <PrinterIcon className="text-xs shrink-0" />}
              {isPrinting ? t('print.preparing') : t('print.printAll')}
            </button>
          </div>
        </div>
      </div>

      {/* Print-only DOM node — visible to browser (so images load) but invisible on screen */}
      {createPortal(
        <div
          ref={printRootRef}
          id="proxy-print-root"
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '1px',
            height: '1px',
            overflow: 'hidden',
            background: 'white',
            zIndex: -1,
            pointerEvents: 'none',
            visibility: 'hidden'
          }}
        >
          {chunkedCards.map((pageCards, pageIndex) => (
            <div
              key={pageIndex}
              className="print-page"
              style={{
                width: orientation === 'portrait' ? `${currentPaperWidthMm}mm` : `${currentPaperHeightMm}mm`,
                height: orientation === 'portrait' ? `${currentPaperHeightMm}mm` : `${currentPaperWidthMm}mm`,
                padding: '5mm',
                boxSizing: 'border-box',
                pageBreakAfter: 'always',
                breakAfter: 'page',
                display: 'grid',
                gridTemplateColumns: useRealSize
                  ? `repeat(${calculatedColumns}, 63mm)`
                  : `repeat(${calculatedColumns}, 1fr)`,
                gridTemplateRows: useRealSize
                  ? `repeat(${calculatedRows}, 88mm)`
                  : `repeat(${calculatedRows}, max-content)`,
                alignContent: useRealSize ? 'center' : 'start',
                gap: useRealSize ? printGridGapValue : cssGridGapValue,
                justifyContent: 'center',
                background: 'white',
                overflow: 'hidden'
              }}
            >
              {pageCards.map(({ card, faceIndex, id }, cardIndex) => {
                const cardImageUrl = resolveFaceImageUrl(card, faceIndex);

                return (
                  <div
                    key={`print-${id}-${cardIndex}`}
                    style={{
                      width: useRealSize ? '63mm' : '100%',
                      height: useRealSize ? '88mm' : 'auto',
                      aspectRatio: useRealSize ? 'auto' : '63/88',
                      boxSizing: 'border-box',
                      border: borderStyle,
                      borderRadius: cuttingGuide !== 'none' ? '1.5mm' : '0',
                      overflow: 'hidden',
                      breakInside: 'avoid',
                      background: '#1a1a1a',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      alignSelf: 'center'
                    }}
                  >
                    {cardImageUrl ? (
                      <img
                        src={cardImageUrl}
                        alt={localizedCardName(card)}
                        loading="eager"
                        decoding="sync"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    ) : (
                      <span
                        style={{
                          fontSize: '8px',
                          color: '#aaa',
                          textAlign: 'center',
                          padding: '4px',
                          fontFamily: 'system-ui, sans-serif'
                        }}
                      >
                        {localizedCardName(card)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>,
        document.body
      )}
    </>
  );
}

export default DeckProxyPrint;
