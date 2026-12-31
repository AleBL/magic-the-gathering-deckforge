import { Card } from '../types/Card';
import { CardSize } from '../types';
import locales from '../locales';
import { scryfallNamedImageUrl, scryfallPrintingUrl } from '../constants/urls';

const BASIC_LANDS = ['plains', 'island', 'swamp', 'mountain', 'forest', 'wastes'] as const;

const IMAGE_VERSION = { small: 'small', medium: 'normal', large: 'large', xlarge: 'png' } as const satisfies Record<
  CardSize,
  string
>;
type ImageVersion = (typeof IMAGE_VERSION)[CardSize];

const frontImages = (card: Card) => card.image_uris ?? card.card_faces?.[0]?.image_uris;

/** Any printing of a basic land, matched by its name in any of the app's languages. */
const basicLandImage = (card: Card): string => {
  const name = card.name?.toLowerCase();
  const land = BASIC_LANDS.find(
    (key) =>
      key === name || Object.values(locales).some(({ translations }) => translations.land[key].toLowerCase() === name)
  );
  return land ? scryfallNamedImageUrl(land) : '';
};

/** Reprints never printed in English, and the English set with their cards under the same numbers. */
const ENGLISH_SETS: Record<string, string> = { '4bb': '4ed', fbb: '3ed', bchr: 'chr' };

/** The English picture of a localized card's own printing, '' for a card that is in English. */
export const englishPrintingImage = (card: Card, version: ImageVersion | 'art_crop'): string => {
  if (!card.lang || card.lang === 'en' || !card.set || !card.collector_number) return '';
  const set = ENGLISH_SETS[card.set] ?? card.set;
  return `${scryfallPrintingUrl(set, card.collector_number, 'en')}?format=image&version=${version}`;
};

/**
 * A localized printing whose scan Scryfall does not have shows the "Localized image not
 * available" stand-in. The English scan of the same printing is a better picture of the card.
 */
const englishScan = (card: Card, version: ImageVersion): string =>
  card.image_status === 'placeholder' || card.image_status === 'missing' ? englishPrintingImage(card, version) : '';

/** URL of the best available image for the card. */
export const getCardImageUrl = (card: Card): string =>
  card.selectedPrintImageUri ||
  card.image_uris?.gatherer ||
  englishScan(card, 'normal') ||
  frontImages(card)?.normal ||
  frontImages(card)?.large ||
  basicLandImage(card);

/** URL of the card's image at the size a grid shows it. */
export const getCardItemImageUrl = (card: Card, size: CardSize): string =>
  card.selectedPrintImageUri ||
  englishScan(card, IMAGE_VERSION[size]) ||
  card.image_uris?.gatherer ||
  frontImages(card)?.[IMAGE_VERSION[size]] ||
  basicLandImage(card);

/** URL of the art crop image for the card, often used as backgrounds. */
export const getCardArtCropUrl = (card: Card): string => {
  const images = frontImages(card);
  return images?.art_crop || images?.normal || images?.large || basicLandImage(card);
};
