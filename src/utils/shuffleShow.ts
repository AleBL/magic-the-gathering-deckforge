import cardBack from '../assets/card-back.svg';

const CARDS = 16;

interface Table {
  /** The card's width and height in the show, in px. */
  w: number;
  h: number;
  /** The deck as it lies on its pile: where every card starts and ends. */
  home: string;
}
const place = (x: number, y: number, turn = 0, scale = 1) =>
  `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${scale})`;

/** Two halves let their cards fall one over the other, then the deck is squared. */
const SHOW_MS = 1700;
const cascade = (i: number, { w, h, home }: Table): Keyframe[] => {
  const side = i % 2 ? 1 : -1;
  const half = place(side * w * 0.78, -Math.floor(i / 2) * 1.5, side * 8);
  const leaves = 0.24 + i * 0.026;
  return [
    { offset: 0, transform: home },
    { offset: 0.17, transform: half },
    { offset: leaves, transform: half },
    { offset: leaves + 0.07, transform: place(side * w * 0.34, -h * 0.34 - i, side * -14) },
    { offset: leaves + 0.13, transform: place(0, -i * 1.5) },
    { offset: 0.79, transform: place(0, -i * 1.5) },
    { offset: 0.83, transform: place(0, 5 - i * 1.2, 0, 1.03) },
    { offset: 0.87, transform: place(0, -i * 1.2) },
    { offset: 1, transform: home }
  ];
};

/**
 * Shuffles in the middle of the table, large enough to be read as a shuffle: the deck leaves its
 * pile, is shuffled and goes back. It takes no press, and a second shuffle starts it over.
 */
export function shuffleShow(pile: HTMLElement) {
  const table = pile.closest<HTMLElement>('.modal-overlay');
  if (!table) return;
  table.querySelector('.shuffle-show')?.remove();
  const from = pile.getBoundingClientRect();
  const field = document.querySelector('.battlefield')?.getBoundingClientRect();
  const w = Math.min(132, window.innerWidth * 0.23, field ? field.height * 0.62 : 132);
  const h = w * 1.4;
  const x = field ? field.left + field.width / 2 : window.innerWidth / 2;
  const y = field ? field.top + field.height * 0.52 : window.innerHeight * 0.4;
  const home = place(
    from.left + from.width / 2 - x,
    from.top + from.height / 2 - y,
    0,
    Math.min(from.width / w, from.height / h)
  );
  const show = document.createElement('div');
  show.className = 'shuffle-show';
  show.setAttribute('aria-hidden', 'true');
  show.style.cssText = `left:${x}px;top:${y}px`;
  const cards = Array.from({ length: CARDS }, () => {
    const card = new Image();
    card.src = cardBack;
    card.alt = '';
    card.style.cssText = `width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px`;
    show.append(card);
    return card;
  });
  table.append(show);
  pile.dataset.away = '';
  const moves = cards.map((card, i) =>
    card.animate(cascade(i, { w, h, home }), { duration: SHOW_MS, easing: 'linear', fill: 'both' })
  );
  void Promise.allSettled(moves.map((move) => move.finished)).then(() => {
    show.remove();
    if (!table.querySelector('.shuffle-show')) delete pile.dataset.away;
  });
}
