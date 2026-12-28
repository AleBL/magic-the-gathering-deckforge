import { afterEach, describe, expect, it } from 'vitest';
import { applyDeskColor, readDeskColor } from '../deskColor';

afterEach(() => localStorage.clear());

describe('desk color', () => {
  it('starts green, and falls back to it for a color it does not know', () => {
    expect(readDeskColor()).toBe('green');
    localStorage.setItem('deckforge_desk_color', 'pink');
    expect(readDeskColor()).toBe('green');
  });

  it('dresses the page and remembers the choice', () => {
    applyDeskColor('wine');
    expect(document.documentElement.dataset.desk).toBe('wine');
    expect(readDeskColor()).toBe('wine');
  });
});
