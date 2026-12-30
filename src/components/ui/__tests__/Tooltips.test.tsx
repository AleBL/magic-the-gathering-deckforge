import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Tooltips } from '../Tooltips';

const hover = (target: Element) => fireEvent.pointerOver(target, { pointerType: 'mouse' });

describe('Tooltips', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const renderButton = (title: string) => {
    render(
      <>
        <button type="button" title={title} aria-label="Draw">
          D
        </button>
        <p>elsewhere</p>
        <Tooltips />
      </>
    );
    return screen.getByRole('button');
  };

  it('draws the name after a rest, with its key apart, and gives the title back', () => {
    const button = renderButton('Draw a card (D)');
    hover(button);
    expect(document.querySelector('.tip')).toBeNull();
    // The browser's own box must not come up beside it.
    expect(button.title).toBe('');

    act(() => vi.advanceTimersByTime(400));
    expect(document.querySelector('.tip')?.textContent).toBe('Draw a cardD');
    expect(document.querySelector('.tip kbd')?.textContent).toBe('D');

    hover(screen.getByText('elsewhere'));
    expect(document.querySelector('.tip')).toBeNull();
    expect(button.title).toBe('Draw a card (D)');
  });

  it('keeps the name of a control that has no other while its title is away', () => {
    render(
      <>
        <button type="button" title="Undo (Ctrl+Z)" />
        <p>elsewhere</p>
        <Tooltips />
      </>
    );
    const button = screen.getByRole('button', { name: 'Undo (Ctrl+Z)' });
    hover(button);
    expect(button.title).toBe('');
    expect(screen.getByRole('button', { name: 'Undo (Ctrl+Z)' })).toBe(button);
    hover(screen.getByText('elsewhere'));
    expect(button.hasAttribute('aria-label')).toBe(false);
  });

  it('leaves a labelled field its label and reads the title as its description', () => {
    render(
      <>
        <label>
          Set and number
          <input title="mh3 123, one per line" />
        </label>
        <Tooltips />
      </>
    );
    const field = screen.getByRole('textbox', { name: 'Set and number' });
    hover(field);
    expect(screen.getByRole('textbox', { name: 'Set and number' })).toBe(field);
    expect(field.getAttribute('aria-description')).toBe('mh3 123, one per line');
  });

  it('keeps words in brackets as words', () => {
    hover(renderButton('Modern (60 cards)'));
    act(() => vi.advanceTimersByTime(400));
    expect(document.querySelector('.tip')?.textContent).toBe('Modern (60 cards)');
    expect(document.querySelector('.tip kbd')).toBeNull();
  });
});
