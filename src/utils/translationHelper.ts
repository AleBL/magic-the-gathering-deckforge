import { printingKey } from './printingKey';
import { logger } from './logger';
import { pacedFetch, searchLine } from '../services/scryfallPacing';
import { Card } from '../types/Card';
import i18n from '../plugins/i18n';
import { chunksOf } from './chunksOf';
import { dispatchToast } from './toastHelper';
import { gathererImageUrl, scryfallSearchUrl } from '../constants/urls';

const hasPriceData = (prices?: Card['prices']): boolean =>
  !!prices && [prices.usd, prices.usd_foil, prices.eur, prices.eur_foil].some((v) => v != null && v !== '');

// Batched because the whole query travels in the URL, and one oracle_id term is ~50 chars.
const BATCH_SIZE = 20;

/** The printings in a language that match any of the query terms. */
async function searchInLanguage(terms: string[], targetLang: string): Promise<Card[]> {
  // Scryfall's `lang:` takes the bare code, so a browser locale like "en-US" has to be cut.
  const lang = (targetLang || 'en').split('-')[0].toLowerCase();
  const found: Card[] = [];

  for (const batch of chunksOf(terms, BATCH_SIZE)) {
    // The parentheses are load-bearing: Scryfall binds adjacency tighter than OR, so without
    // them `lang:` constrains only the last term and every other card comes back in English.
    // `include:extras` is what makes tokens and emblems, hidden from default search, resolve
    // to their localized printing instead of their English name.
    const query = `(${batch.join(' OR ')}) lang:${lang} include:extras`;

    try {
      const response = await pacedFetch(searchLine, scryfallSearchUrl(query));
      if (!response.ok) continue;
      const json = await response.json();
      if (!Array.isArray(json.data)) continue;
      json.data.forEach((card: Card & { multiverse_ids?: number[] }) => {
        const multiverseId = card.multiverse_ids?.[0];
        const image_uris = card.image_uris || { small: '', normal: '', large: '', png: '' };
        const gatherer = (multiverseId ? gathererImageUrl(multiverseId) : '') || image_uris.gatherer;
        found.push({ ...card, image_uris: { ...image_uris, gatherer } });
      });
    } catch (error) {
      logger.error('Failed to translate card batch:', error);
      dispatchToast(i18n.t('common.errorTranslatingBatch') as string, 'error');
    }
  }
  return found;
}

const printingOf = (card: Card) => printingKey(card.set, card.collector_number);

/**
 * Keeps the edition a list asked for. `translated` holds another printing of each card, whichever
 * Scryfall has in the reader's language: right for a bare name, wrong for "(2X2) 117". Such a card
 * takes its own printing in that language, or its English one with the translated words.
 */
export async function localizePrintings(
  cards: Card[],
  translated: Card[],
  isAskedPrinting: (card: Card) => boolean,
  targetLang: string
): Promise<Card[]> {
  const strayed = (card: Card, index: number) =>
    isAskedPrinting(card) && printingOf(card) !== printingOf(translated[index]);
  const terms = new Set(cards.filter(strayed).map((card) => `(e:${card.set} cn:"${card.collector_number}")`));
  const own = new Map((await searchInLanguage([...terms], targetLang)).map((card) => [printingOf(card), card]));

  return cards.map((card, index) => {
    const { printed_name, printed_type_line, printed_text } = translated[index];
    if (!strayed(card, index)) return translated[index];
    const localized = own.get(printingOf(card));
    const isPictured = localized?.image_uris?.normal || localized?.card_faces?.[0]?.image_uris?.normal;
    return localized && isPictured
      ? { ...localized, prices: hasPriceData(localized.prices) ? localized.prices : card.prices }
      : { ...card, printed_name, printed_type_line, printed_text };
  });
}

/** Order is preserved, and any card the API cannot translate comes back untouched. */
export async function translateCards(cards: Card[], targetLang: string): Promise<Card[]> {
  const oracleIds = new Set(cards.flatMap((card) => card.oracle_id ?? []));
  const translatedMap = new Map<string, Card>();
  for (const card of await searchInLanguage(
    [...oracleIds].map((id) => `oracle_id:${id}`),
    targetLang
  )) {
    if (card.oracle_id) translatedMap.set(card.oracle_id, card);
  }

  return cards.map((card) => {
    if (!card.oracle_id || !translatedMap.has(card.oracle_id)) return card;

    const translated = translatedMap.get(card.oracle_id)!;
    const hasImage = translated.image_uris?.normal || translated.card_faces?.[0]?.image_uris?.normal;
    const originalHasImage = card.image_uris?.normal || card.card_faces?.[0]?.image_uris?.normal;

    let result: Card = translated;

    if (!hasImage && originalHasImage) {
      const gatherer = translated.image_uris?.gatherer;
      result = {
        ...translated,
        image_uris: card.image_uris
          ? {
              ...card.image_uris,
              gatherer: gatherer || card.image_uris.gatherer
            }
          : gatherer
            ? { small: '', normal: '', large: '', png: '', gatherer }
            : undefined,
        card_faces: card.card_faces
      };
    }

    // Localized printings very often ship with no price at all, and dropping the English
    // printing's prices would blank out the value of every imported deck.
    if (!hasPriceData(result.prices) && hasPriceData(card.prices)) {
      result = { ...result, prices: card.prices };
    }

    return result;
  });
}
