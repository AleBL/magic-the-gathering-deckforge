import { scryfallNamedImageUrl } from '../constants/urls';
import { Card } from '../types/Card';
import { MANA_COLOR_TO_BASIC_LAND } from './deckStatistics';

function basicLand(name: string): Card {
  const color = Object.entries(MANA_COLOR_TO_BASIC_LAND).find(([, land]) => land === name)?.[0];
  const image = scryfallNamedImageUrl(name);
  return {
    id: `${name.toLowerCase()}-basic-land`,
    oracle_id: `basic-land-oracle-${name.toLowerCase()}`,
    name,
    printed_name: name,
    type_line: name === 'Wastes' ? 'Basic Land' : `Basic Land — ${name}`,
    printed_type_line: 'Terreno Básico',
    mana_cost: '',
    cmc: 0,
    rarity: 'common',
    set_name: 'Standard Basic Lands',
    colors: [],
    // Wastes makes {C}, which is not a color.
    color_identity: color && color !== 'C' ? [color] : [],
    image_uris: { small: image, normal: image, large: image, png: image }
  };
}

/** The basic lands of a mana base suggestion, one card for each copy. */
export const basicLandCards = (counts: Record<string, number>): Card[] =>
  Object.entries(counts).flatMap(([name, count]) => Array.from({ length: count }, () => basicLand(name)));
