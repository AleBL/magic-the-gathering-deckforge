import { Card } from '../types/Card';
import { Deck } from '../types/Deck';
import i18n from '../plugins/i18n';
import { DeckZone, GroupCriteria, SortCriteria } from '../types/enums';
import { formatLabelKey } from './formatLabel';
import { frontTypeLine, localizedCardName } from './cardFaces';
import { cardArtCrop, DEFAULT_COVER_FOCUS, largeCardArt, resolveDeckCoverCard } from './deckCover';
import { groupCards, translateGroupTitle } from './deckGrouping';
import { inZone } from './deckText';
import { getSymbolUrl } from './symbolHelper';

export interface DecklistLine {
  count: number;
  name: string;
}

/** Groups a flat card array into `{ count, name }` lines sorted by card name. */
export function buildDecklistLines(cards: Card[]): DecklistLine[] {
  const counts = new Map<string, number>();
  for (const card of cards) counts.set(card.name, (counts.get(card.name) ?? 0) + 1);
  return Array.from(counts, ([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));
}

const isLand = (card: Card): boolean => /\bland\b|terreno|tierra/.test(frontTypeLine(card));

/** Copies per converted mana cost, bucketed 0..6 with index 7 meaning "7+". Lands excluded. */
export function buildManaCurve(cards: Card[]): number[] {
  const curve = new Array<number>(8).fill(0);
  for (const card of cards) {
    if (isLand(card)) continue;
    const cmc = Math.max(0, Math.floor(card.cmc ?? 0));
    curve[Math.min(cmc, 7)] += 1;
  }
  return curve;
}

export const COLOR_ORDER = ['W', 'U', 'B', 'R', 'G'] as const;
export type DeckColor = (typeof COLOR_ORDER)[number];

/** Copies contributing to each colour of the deck's identity. */
export function buildColorCounts(cards: Card[]): Record<DeckColor, number> {
  const counts = { W: 0, U: 0, B: 0, R: 0, G: 0 } as Record<DeckColor, number>;
  for (const card of cards) {
    for (const color of card.color_identity ?? []) {
      if ((COLOR_ORDER as readonly string[]).includes(color)) counts[color as DeckColor] += 1;
    }
  }
  return counts;
}

const TYPE_MATCHERS: { key: string; re: RegExp }[] = [
  { key: 'Creature', re: /creature|criatura/i },
  { key: 'Instant', re: /instant|instantânea|instantanea|instantáneo/i },
  { key: 'Sorcery', re: /sorcery|feitiço|feitico|conjuro/i },
  { key: 'Artifact', re: /artifact|artefato|artefacto/i },
  { key: 'Enchantment', re: /enchantment|encantamento/i },
  { key: 'Planeswalker', re: /planeswalker/i },
  { key: 'Land', re: /\bland\b|terreno|tierra/i }
];

/** Copies per primary card type, highest first, skipping empty buckets. */
export function buildTypeCounts(cards: Card[]): { key: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const card of cards) {
    const line = card.type_line ?? '';
    const match = TYPE_MATCHERS.find((entry) => entry.re.test(line));
    const key = match ? match.key : 'Other';
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Array.from(counts, ([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count);
}

const PAPER = '#fffbf2';
const INK = '#1f160f';
const SOFT_INK = '#4a3624';
const GILT = '#6b4c0e';
const RUBRIC = '#9c3416';
const LINE = 'rgba(31,22,15,0.22)';
const DISPLAY = "'Grimoire Figures', 'Cinzel Variable', Georgia, serif";
const BOOK = "'Alegreya Variable', Georgia, serif";
const SANS = "'Alegreya Sans', sans-serif";

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/** The cover at its sharpest scan, or the card's own when that one does not load. */
async function loadCoverArt(deck: Deck): Promise<HTMLImageElement | null> {
  const cover = resolveDeckCoverCard(deck);
  const own = cardArtCrop(cover);
  return own ? ((await loadImage(largeCardArt(cover) ?? own)) ?? loadImage(own)) : null;
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const W = 1200;
const EDGE = 18;
const COLUMNS = 3;
const ROW = 31;
const HEADING = 50;
/** The page above the list: the name, the curve and the cover. */
const HEAD_H = 296;

interface ListRow {
  /** Copies; none on a heading. */
  count?: number;
  text: string;
  cost?: string[];
}

/** The deck as the app lists it: a heading for each type, then a line for each card. */
function listRows(cards: Card[]): ListRow[] {
  const t = i18n.t.bind(i18n) as (key: string) => string;
  const linesOf = (group: Card[]): ListRow[] => {
    const lines = new Map<string, ListRow>();
    for (const card of group) {
      const text = localizedCardName(card);
      const line = lines.get(text) ?? { text, count: 0, cost: card.mana_cost?.split('//')[0].match(/{[^}]+}/g) ?? [] };
      line.count = (line.count ?? 0) + 1;
      lines.set(text, line);
    }
    return [...lines.values()];
  };
  const main = groupCards(inZone(cards, DeckZone.MAIN), GroupCriteria.TYPE, SortCriteria.CMC);
  const groups = [
    { title: t('cardDetails.commanderBadge'), cards: cards.filter((card) => card.isCommander) },
    ...main.map((group) => ({ title: translateGroupTitle(group.title, t), cards: group.cards })),
    { title: t('strategy.sideboard'), cards: inZone(cards, DeckZone.SIDEBOARD) }
  ].filter((group) => group.cards.length > 0);
  return groups.flatMap(({ title, cards: group }) => [{ text: `${title}  ${group.length}` }, ...linesOf(group)]);
}

const heightOf = (row: ListRow) => (row.count ? ROW : HEADING);

/** Fills the columns evenly; a heading never stays alone at a column's foot. */
function inColumns(rows: ListRow[]): ListRow[][] {
  const target = rows.reduce((sum, row) => sum + heightOf(row), 0) / COLUMNS;
  const columns: ListRow[][] = [[]];
  let used = 0;
  rows.forEach((row, index) => {
    const isLoneHeading = !row.count && used + heightOf(row) + ROW > target;
    if (columns.length < COLUMNS && columns.at(-1)?.length && (used >= target || isLoneHeading) && index > 0) {
      columns.push([]);
      used = 0;
    }
    columns.at(-1)?.push(row);
    used += heightOf(row);
  });
  return columns;
}

function shorten(ctx: CanvasRenderingContext2D, text: string, room: number): string {
  if (ctx.measureText(text).width <= room) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > room) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

/**
 * A page of the book to share: the cover fading into the paper, the deck's name, its curve and
 * its whole list. Canvas API only, no rendering dependency.
 */
export async function renderDeckImage(deck: Deck): Promise<Blob> {
  const played = [...deck.cards.filter((card) => card.isCommander), ...inZone(deck.cards, DeckZone.MAIN)];
  const columns = inColumns(listRows(deck.cards));
  const listH = Math.max(0, ...columns.map((rows) => rows.reduce((sum, row) => sum + heightOf(row), 0)));
  const H = HEAD_H + listH + 74;
  const scale = 2;

  const canvas = document.createElement('canvas');
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.scale(scale, scale);

  const colors = COLOR_ORDER.filter((color) => buildColorCounts(played)[color] > 0).map((color) => `{${color}}`);
  const symbols = new Map<string, HTMLImageElement | null>();
  const wanted = new Set([...colors, ...columns.flat().flatMap((row) => row.cost ?? [])]);
  const [art] = await Promise.all([
    loadCoverArt(deck),
    ...[...wanted].map(async (symbol) => symbols.set(symbol, await loadImage(getSymbolUrl(symbol)))),
    ...[`600 20px ${DISPLAY}`, `500 20px ${BOOK}`, `400 20px ${SANS}`, `700 20px ${SANS}`].map((font) =>
      document.fonts?.load(font)
    )
  ]);
  const drawSymbols = (list: string[], right: number, y: number, size: number) =>
    list.forEach((symbol, index) => {
      const img = symbols.get(symbol);
      if (img) ctx.drawImage(img, right - (list.length - index) * (size + 3), y, size, size);
    });

  // The desk, then the page with its gilt line.
  ctx.fillStyle = '#1e3a2f';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PAPER;
  roundedRect(ctx, EDGE, EDGE, W - EDGE * 2, H - EDGE * 2, 10);
  ctx.fill();

  if (art) {
    const artX = 470;
    const artW = W - EDGE - artX;
    const artH = HEAD_H - EDGE;
    const ratio = Math.max(artW / art.width, artH / art.height);
    const focus = (deck.coverFocus ?? DEFAULT_COVER_FOCUS) / 100;
    ctx.save();
    roundedRect(ctx, EDGE, EDGE, W - EDGE * 2, H - EDGE * 2, 10);
    ctx.clip();
    ctx.beginPath();
    ctx.rect(artX, EDGE, artW, artH);
    ctx.clip();
    ctx.drawImage(
      art,
      artX + (artW - art.width * ratio) / 2,
      EDGE + (artH - art.height * ratio) * focus,
      art.width * ratio,
      art.height * ratio
    );
    const side = ctx.createLinearGradient(artX, 0, artX + 260, 0);
    side.addColorStop(0, 'rgba(255,251,242,1)');
    side.addColorStop(1, 'rgba(255,251,242,0)');
    ctx.fillStyle = side;
    ctx.fillRect(artX, EDGE, 260, artH);
    const foot = ctx.createLinearGradient(0, HEAD_H - 90, 0, HEAD_H);
    foot.addColorStop(0, 'rgba(255,251,242,0)');
    foot.addColorStop(1, 'rgba(255,251,242,1)');
    ctx.fillStyle = foot;
    ctx.fillRect(artX, HEAD_H - 90, artW, 90);
    ctx.restore();
  }
  ctx.strokeStyle = GILT;
  ctx.lineWidth = 2;
  roundedRect(ctx, EDGE + 7, EDGE + 7, W - EDGE * 2 - 14, H - EDGE * 2 - 14, 6);
  ctx.stroke();

  const x = 60;
  ctx.fillStyle = INK;
  // A long name gets smaller before it is cut, and stops where the art takes the page.
  const titleRoom = 560;
  for (let size = 50; size >= 34; size -= 4) {
    ctx.font = `600 ${size}px ${DISPLAY}`;
    if (ctx.measureText(deck.name).width <= titleRoom) break;
  }
  ctx.fillText(shorten(ctx, deck.name, titleRoom), x, 108);
  drawSymbols(colors, x + colors.length * 37, 130, 34);
  ctx.fillStyle = SOFT_INK;
  ctx.font = `400 25px ${SANS}`;
  const countLabel = `${i18n.t(formatLabelKey(deck.format))} · ${played.length} ${i18n.t('common.cards')}`;
  ctx.fillText(countLabel, x + colors.length * 37 + (colors.length ? 10 : 0), 156);

  const curve = buildManaCurve(played);
  const peak = Math.max(1, ...curve);
  const chart = { x, y: 184, w: 380, h: 84, bar: 34 };
  const step = chart.w / 8;
  curve.forEach((count, cmc) => {
    const bx = chart.x + cmc * step;
    const plotH = chart.h - 44;
    const bh = count ? Math.max(3, Math.round((count / peak) * plotH)) : 0;
    const base = chart.y + chart.h - 22;
    ctx.fillStyle = LINE;
    ctx.fillRect(bx, base, chart.bar, 1.5);
    ctx.fillStyle = GILT;
    if (bh) ctx.fillRect(bx, base - bh, chart.bar, bh);
    ctx.textAlign = 'center';
    ctx.fillStyle = SOFT_INK;
    ctx.font = `400 17px ${SANS}`;
    ctx.fillText(cmc === 7 ? '7+' : String(cmc), bx + chart.bar / 2, base + 19);
    if (count) {
      ctx.fillStyle = INK;
      ctx.font = `700 17px ${SANS}`;
      ctx.fillText(String(count), bx + chart.bar / 2, base - bh - 6);
    }
    ctx.textAlign = 'left';
  });

  const gap = 36;
  const colW = (W - x * 2 - gap * (COLUMNS - 1)) / COLUMNS;
  columns.forEach((rows, index) => {
    const left = x + index * (colW + gap);
    let y = HEAD_H;
    for (const row of rows) {
      y += heightOf(row);
      if (!row.count) {
        ctx.fillStyle = RUBRIC;
        ctx.font = `600 21px ${DISPLAY}`;
        ctx.fillText(row.text, left, y - 12);
        ctx.fillStyle = LINE;
        ctx.fillRect(left, y - 3, colW, 1.5);
        continue;
      }
      const cost = row.cost ?? [];
      ctx.fillStyle = GILT;
      ctx.font = `700 21px ${BOOK}`;
      ctx.fillText(String(row.count), left, y - 7);
      ctx.fillStyle = INK;
      ctx.font = `500 21px ${BOOK}`;
      ctx.fillText(shorten(ctx, row.text, colW - 34 - cost.length * 22 - 8), left + 34, y - 7);
      drawSymbols(cost, left + colW + 3, y - 24, 19);
    }
  });

  ctx.fillStyle = SOFT_INK;
  ctx.font = `400 17px ${SANS}`;
  ctx.fillText(`${i18n.t('common.generatedBy')} ${i18n.t('common.appTitle')}`, x, H - 44);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Failed to render deck image'))), 'image/png');
  });
}
