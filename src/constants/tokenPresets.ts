export interface TokenPreset {
  id: string;
  name: string;
  type_line: string;
  colors: string[];
  power?: string;
  toughness?: string;
  oracle_text: string;
  rarity: string;
  set_name: string;
  localeKey: string;
  imageUrl?: string;
}

export const tokenPresets: TokenPreset[] = [
  {
    id: 'token-soldier',
    name: 'Soldier',
    type_line: 'Token Creature — Soldier',
    colors: ['W'],
    power: '1',
    toughness: '1',
    oracle_text: '',
    rarity: 'common',
    set_name: 'Tokens',
    localeKey: 'soldierToken',
    imageUrl: 'https://cards.scryfall.io/normal/front/d/e/dede70d6-ff7d-4171-bc01-f2f2cf53c5f4.jpg'
  },
  {
    id: 'token-zombie',
    name: 'Zombie',
    type_line: 'Token Creature — Zombie',
    colors: ['B'],
    power: '2',
    toughness: '2',
    oracle_text: '',
    rarity: 'common',
    set_name: 'Tokens',
    localeKey: 'zombieToken',
    imageUrl: 'https://cards.scryfall.io/normal/front/a/1/a1cd54b2-4d57-41ab-851c-6d9b936d5ad0.jpg'
  },
  {
    id: 'token-goblin',
    name: 'Goblin',
    type_line: 'Token Creature — Goblin',
    colors: ['R'],
    power: '1',
    toughness: '1',
    oracle_text: 'Haste',
    rarity: 'common',
    set_name: 'Tokens',
    localeKey: 'goblinToken',
    imageUrl: 'https://cards.scryfall.io/normal/front/1/7/17b2b73b-b27b-4bb8-86d1-d227c244bebf.jpg'
  },
  {
    id: 'token-thopter',
    name: 'Thopter',
    type_line: 'Token Artifact Creature — Thopter',
    colors: [],
    power: '1',
    toughness: '1',
    oracle_text: 'Flying',
    rarity: 'common',
    set_name: 'Tokens',
    localeKey: 'thopterToken',
    imageUrl: 'https://cards.scryfall.io/normal/front/7/8/7864f164-9b68-4b6c-918e-4a6c6e6e6e6e.jpg'
  },
  {
    id: 'token-saproling',
    name: 'Saproling',
    type_line: 'Token Creature — Saproling',
    colors: ['G'],
    power: '1',
    toughness: '1',
    oracle_text: '',
    rarity: 'common',
    set_name: 'Tokens',
    localeKey: 'saprolingToken',
    imageUrl: 'https://cards.scryfall.io/normal/front/d/a/da908b98-ea24-4f3b-ba2c-ed4a0e980ea2.jpg'
  },
  {
    id: 'token-bird',
    name: 'Bird',
    type_line: 'Token Creature — Bird',
    colors: ['U'],
    power: '1',
    toughness: '1',
    oracle_text: 'Flying',
    rarity: 'common',
    set_name: 'Tokens',
    localeKey: 'birdToken',
    imageUrl: 'https://cards.scryfall.io/normal/front/b/d/bd42c4db-9cb8-4f81-a9c4-dc1e35f8d386.jpg'
  },
  {
    id: 'token-beast',
    name: 'Beast',
    type_line: 'Token Creature — Beast',
    colors: ['G'],
    power: '3',
    toughness: '3',
    oracle_text: '',
    rarity: 'common',
    set_name: 'Tokens',
    localeKey: 'beastToken',
    imageUrl: 'https://cards.scryfall.io/normal/front/b/d/bdc35353-8b77-4b7b-89da-0b89da1be79b.jpg'
  },
  {
    id: 'token-treasure',
    name: 'Treasure',
    type_line: 'Token Artifact — Treasure',
    colors: [],
    oracle_text: '{T}, Sacrifice: Add one mana of any color.',
    rarity: 'common',
    set_name: 'Tokens',
    localeKey: 'treasureToken',
    imageUrl: 'https://cards.scryfall.io/normal/front/c/c/ccb10a30-e380-482d-88b9-ebcba6e8a7ea.jpg'
  },
  {
    id: 'token-food',
    name: 'Food',
    type_line: 'Token Artifact — Food',
    colors: [],
    oracle_text: '{2}, {T}, Sacrifice: You gain 3 life.',
    rarity: 'common',
    set_name: 'Tokens',
    localeKey: 'foodToken',
    imageUrl: 'https://cards.scryfall.io/normal/front/b/6/b66e0766-3d23-455b-80a5-fdb242fbcfb8.jpg'
  }
];
