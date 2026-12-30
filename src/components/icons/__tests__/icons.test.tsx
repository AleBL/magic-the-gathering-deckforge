import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { Engraving, Glyph, TypeEmblem, WaitingIcon } from '..';
import { GLYPHS } from '../glyphs';
import { RollingDie } from '../RollingDie';

const facesOf = (container: HTMLElement) =>
  [...container.querySelectorAll('polygon')].map((face) => face.getAttribute('points'));

describe('the drawn icons', () => {
  afterEach(() => {
    delete document.documentElement.dataset.visualEffects;
    vi.useRealTimers();
  });

  it('sets the gilt part in gold, and all of it in one color when filled', () => {
    const { container, rerender } = render(<Glyph name="crown" />);
    expect(container.querySelectorAll('.glyph-gilt')).toHaveLength(1);
    rerender(<Glyph name="crown" fill="currentColor" />);
    expect(container.querySelectorAll('path')).toHaveLength(2);
    expect(container.querySelectorAll('.glyph-gilt')).toHaveLength(0);
  });

  it('never gives two icons the same drawing', () => {
    const drawings = Object.values(GLYPHS).map((shape) => shape.join('|'));
    expect(new Set(drawings).size).toBe(drawings.length);
  });

  it('engraves an empty page with a drawing of its own', () => {
    const { container } = render(<Engraving name="shelf" />);
    const engraved = container.querySelector('[data-engraving="shelf"] path')?.getAttribute('d');
    expect(engraved).toBeTruthy();
    expect(engraved).not.toBe(GLYPHS.shelf[0]);
  });

  it('seals a card type and nothing else', () => {
    const { container, rerender } = render(<TypeEmblem type="Creature" />);
    expect(container.querySelector('[data-glyph="creature"] circle')).not.toBeNull();
    rerender(<TypeEmblem type="constructor" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('throws a die once when it has a value and again and again while waiting', () => {
    vi.useFakeTimers();
    const once = render(<RollingDie value={17} />).container;
    const again = render(<WaitingIcon />).container;
    act(() => void vi.advanceTimersByTime(300));
    expect(once.querySelector('text')).toHaveAttribute('opacity', '0');

    act(() => void vi.advanceTimersByTime(1100));
    expect(once.querySelector('text')).toHaveAttribute('opacity', '1');
    const [landed, waiting] = [facesOf(once), facesOf(again)];
    expect(waiting).toEqual(landed);

    act(() => void vi.advanceTimersByTime(1000));
    expect(facesOf(once)).toEqual(landed);
    expect(facesOf(again)).not.toEqual(waiting);
  });

  it('lies still, with its value, when the effects are off', () => {
    document.documentElement.dataset.visualEffects = 'off';
    vi.useFakeTimers();
    const { container } = render(<RollingDie value={4} />);
    const landed = facesOf(container);
    expect(container.querySelector('text')).toHaveAttribute('opacity', '1');
    act(() => void vi.advanceTimersByTime(500));
    expect(facesOf(container)).toEqual(landed);
  });
});
