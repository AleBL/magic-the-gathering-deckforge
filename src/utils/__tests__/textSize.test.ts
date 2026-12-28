import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_KEYS } from '../../constants/storage';
import { applyTextSize, readTextSize } from '../textSize';

describe('text size', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the choice and puts it on the page', () => {
    applyTextSize('lg');
    expect(document.documentElement.dataset.text).toBe('lg');
    expect(readTextSize()).toBe('lg');
  });

  it('reads anything it does not know as the normal size', () => {
    expect(readTextSize()).toBe('md');
    localStorage.setItem(STORAGE_KEYS.textSize, 'huge');
    expect(readTextSize()).toBe('md');
  });
});
