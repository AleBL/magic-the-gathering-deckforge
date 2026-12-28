import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import i18n from '../../../plugins/i18n';
import DeckNotesEditor from '../DeckNotesEditor';

const write = (text: string) => fireEvent.change(screen.getByRole('textbox'), { target: { value: text } });

describe('DeckNotesEditor', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('saves by itself once the typing rests, and only once', () => {
    const onSave = vi.fn();
    render(<DeckNotesEditor initialNotes="" onSave={onSave} saveDelay={500} />);

    write('Keep');
    write('Keep one-drops');
    expect(onSave).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(onSave.mock.calls).toEqual([['Keep one-drops']]);
  });

  // The deck is closed, or another opens, inside the half second: the words go to their own deck.
  it('saves what is waiting to its own deck when another deck takes its place', () => {
    const saveBurn = vi.fn();
    const saveElves = vi.fn();
    const { rerender } = render(<DeckNotesEditor key="burn" initialNotes="" onSave={saveBurn} saveDelay={500} />);
    write('Burn plan');
    rerender(<DeckNotesEditor key="elves" initialNotes="Elves plan" onSave={saveElves} saveDelay={500} />);

    expect(saveBurn.mock.calls).toEqual([['Burn plan']]);
    expect(screen.getByRole('textbox')).toHaveValue('Elves plan');
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(saveElves).not.toHaveBeenCalled();
  });

  it('saves before a click elsewhere acts', () => {
    const onSave = vi.fn();
    render(<DeckNotesEditor initialNotes="" onSave={onSave} saveDelay={500} />);
    write('Keep');
    fireEvent.blur(screen.getByRole('textbox'));
    expect(onSave).toHaveBeenCalledWith('Keep');
  });

  it('shows the written markdown on Read', () => {
    render(<DeckNotesEditor initialNotes="# Plan" onSave={vi.fn()} />);
    fireEvent.click(screen.getByText(i18n.t('strategy.notesRead')));
    expect(screen.getByRole('heading', { name: 'Plan' })).toBeInTheDocument();
  });
});
