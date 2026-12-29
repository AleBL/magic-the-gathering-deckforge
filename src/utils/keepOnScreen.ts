const EDGE = 8;

/** A menu hung from one side of its button can run off the other side of a narrow window: it slides back in. */
export function keepOnScreen(menu: HTMLElement) {
  menu.style.translate = '';
  const { left, right } = menu.getBoundingClientRect();
  const over = Math.max(0, right - document.documentElement.clientWidth + EDGE);
  menu.style.translate = `${Math.max(EDGE - left, -over)}px`;
}
