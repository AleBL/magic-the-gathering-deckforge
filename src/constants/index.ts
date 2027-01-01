import { version as packageVersion, productName as appName, author, repository } from '../../package.json';
import { CardSize, SearchFilters } from '../types';

export const APP_VERSION = packageVersion;
export const APP_NAME = appName;
export const AUTHOR_NAME = author.name;
export const GITHUB_REPO_URL = repository.url;
export const LATEST_RELEASE_PAGE = `${GITHUB_REPO_URL}/releases/latest`;

export const CARD_SIZES: readonly CardSize[] = ['small', 'medium', 'large', 'xlarge'] as const;

export const CARD_GRID_CLASSES: Record<CardSize, string> = {
  small: 'card-grid-small',
  medium: 'card-grid-medium',
  large: 'card-grid-large',
  xlarge: 'card-grid-xlarge'
};

export const EMPTY_SEARCH_FILTERS: SearchFilters = {
  colors: [],
  types: [],
  rarity: '',
  cmc: '',
  text: '',
  excludeText: '',
  keyword: '',
  oracleTag: '',
  power: '',
  toughness: '',
  format: ''
};

export const TOAST_DURATION_MS = 2500;

export const SUPPORTED_LANGUAGES = ['en', 'pt', 'es'] as const;

export const BASIC_LAND_NAMES: readonly string[] = [
  'Plains',
  'Island',
  'Swamp',
  'Mountain',
  'Forest',
  'Wastes',
  'Planície',
  'Ilha',
  'Pântano',
  'Montanha',
  'Floresta',
  'Ermo',
  'Ermos'
] as const;

export const MIN_DECK_SIZE = 60;
export const COMMANDER_DECK_SIZE = 100;

// 1 above the --z-playtest CSS variable (99999) so card details render above the fullscreen playtest overlay.
export const PLAYTEST_CARD_DETAIL_Z_INDEX = 100000;

// Matches the --z-dialog CSS variable (300), one layer above --z-overlay (250): a card
// detail opened from inside a modal has to render above the modal that opened it.
export const NESTED_CARD_DETAIL_Z_INDEX = 300;

// The hand is one row that scrolls sideways, so its cards stay smaller than the battlefield's
// and the table keeps most of the height.
// From lg the hand has the room: 152px cards at xl instead of 128, where the text could not be read.
// Sized in components.css (.playtest-hand-card-size): from lg by the window's height too.
export const PLAYTEST_HAND_CARD_SIZE_CLASSES = 'playtest-hand-card-size';

// lg+ piles stay small: library, graveyard and exile stack in a rail beside the battlefield
// and fit above the hand from 1440x900; in a shorter window the rail scrolls.
export const PLAYTEST_PILE_SIZE_CLASSES =
  'w-24 sm:w-28 md:w-32 lg:w-20 lg:[@media(max-height:940px)]:w-18 aspect-[5/7]';
