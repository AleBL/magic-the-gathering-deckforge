import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_KEYS } from '../../constants/storage';
import { applyTextSize, readTextSize, TEXT_SIZES } from '../textSize';

describe('text size', () => {
  beforeEach(() => localStorage.clear());

  it.each(TEXT_SIZES)('keeps the choice of %s and puts it on the page', (size) => {
    applyTextSize(size);
    expect(document.documentElement.dataset.text).toBe(size);
    expect(readTextSize()).toBe(size);
  });

  it('reads anything it does not know as the normal size', () => {
    expect(readTextSize()).toBe('md');
    localStorage.setItem(STORAGE_KEYS.textSize, 'huge');
    expect(readTextSize()).toBe('md');
  });
});
