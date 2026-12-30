import { logger } from '../utils/logger';
import { isBrowserOffline } from '../utils/scryfallSearch';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../types/Card';
import { DeckFormat } from '../types/Deck';
import type { EditableDeck } from '../store/useDeckStore';
import {
  parseDeckText,
  fetchCardsFromParsedList,
  formatForImport,
  ImportProgressData
} from '../services/deckImportService';

export function useDeckTextImport(
  editingDeckId: string | null,
  editingDeckName: string,
  editingDeckFormat: DeckFormat,
  onLoadDeckToEdit: (deck: EditableDeck) => void,
  showToast: (text: string) => void,
  setIsTextImportOpen: (isOpen: boolean) => void
) {
  const { t, i18n } = useTranslation();
  const [importProgress, setImportProgress] = useState<ImportProgressData>({
    isImporting: false,
    current: 0,
    total: 0,
    message: ''
  });
  const [missingCards, setMissingCards] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isProgressModalOpen, setIsProgressModalOpen] = useState(false);
  const [importedCardsCache, setImportedCardsCache] = useState<Card[]>([]);

  const importTextDeck = async (text: string) => {
    const parsed = parseDeckText(text);
    if (parsed.length === 0) return;

    setIsProgressModalOpen(true);
    setImportProgress({
      isImporting: true,
      current: 0,
      total: parsed.length,
      message: t('common.loading')
    });
    setErrorMsg(null);
    setMissingCards([]);
    setImportedCardsCache([]);

    try {
      const { cards: finalCards, missing } = await fetchCardsFromParsedList(
        parsed,
        i18n.language || 'en',
        setImportProgress,
        t
      );

      setMissingCards(missing);

      if (finalCards.length > 0) {
        setImportedCardsCache(finalCards);
        setImportProgress((prev) => ({ ...prev, isImporting: false, current: prev.total }));
      } else {
        // `fetchCardsFromParsedList` swallows per-card network failures and returns an
        // empty list, which is indistinguishable from every name being wrong. Offline, the
        // lookups never happened — blaming the user's spelling sends them to fix nothing.
        setErrorMsg(isBrowserOffline() ? t('search.noConnection') : t('deck.importError'));
        setImportProgress((prev) => ({ ...prev, isImporting: false }));
      }
    } catch (err: unknown) {
      logger.error('Failed to import deck from text:', err);
      if (err instanceof Error && err.message === 'ScryfallOffline') {
        setErrorMsg(t('search.scryfallUnavailable'));
      } else if (err instanceof Error && err.message === 'ScryfallRateLimited') {
        setErrorMsg(t('search.rateLimited'));
      } else {
        setErrorMsg(isBrowserOffline() ? t('search.noConnection') : t('deck.importError'));
      }
      setImportProgress((prev) => ({ ...prev, isImporting: false }));
    }
  };

  const finishImport = () => {
    setIsProgressModalOpen(false);
    if (importedCardsCache.length > 0) {
      onLoadDeckToEdit({
        id: editingDeckId || '',
        name: editingDeckName || t('deck.importedDeckName'),
        format: formatForImport(importedCardsCache, editingDeckId, editingDeckFormat),
        cards: importedCardsCache
      });
      showToast(t('deck.deckImported'));
      setIsTextImportOpen(false);
    }
  };

  return {
    isImporting: importProgress.isImporting,
    errorMsg,
    setErrorMsg,
    importTextDeck,
    isProgressModalOpen,
    setIsProgressModalOpen,
    importProgress,
    missingCards,
    finishImport
  };
}
