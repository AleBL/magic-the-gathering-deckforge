import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import '../../../plugins/i18n';
import { DeckAddedPill } from '../DeckAddedPill';
import { APP_EVENTS, emitAppEvent } from '../../../constants/appEvents';

const rect = (top: number, bottom: number) =>
  ({ top, bottom, left: 0, right: 100, width: 100, height: bottom - top, x: 0, y: top }) as DOMRect;

/** A deck page 0–500px tall with one row, placed where the test says. */
function Harness({ rowTop }: { rowTop: number }) {
  const paneRef = useRef<HTMLElement>(null);
  return (
    <section
      ref={(node) => {
        paneRef.current = node;
        if (!node) return;
        // jsdom lays nothing out: the page is on screen and 500px tall, the row where asked.
        Object.defineProperty(node, 'offsetParent', { configurable: true, get: () => document.body });
        node.getBoundingClientRect = () => rect(0, 500);
        const row = node.querySelector<HTMLElement>('[data-deck-card-id]');
        if (row) {
          row.getBoundingClientRect = () => rect(rowTop, rowTop + 44);
          row.scrollIntoView = vi.fn();
        }
      }}
    >
      <div data-deck-card-id="bolt">Contramágica</div>
      <DeckAddedPill paneRef={paneRef} />
    </section>
  );
}

const flushFrames = async () => {
  await act(async () => {
    vi.advanceTimersByTime(50);
  });
};

describe('DeckAddedPill', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame'] });
  });
  afterEach(() => vi.useRealTimers());

  // A card added below what the page shows is pointed to, and the pointer takes you there.
  it('points to a card added below the view and brings its row into view', async () => {
    render(<Harness rowTop={900} />);

    act(() => emitAppEvent(APP_EVENTS.cardAdded, { id: 'bolt', name: 'Contramágica' }));
    await flushFrames();

    const pill = screen.getByRole('button', { name: /Contramágica/ });
    const row = document.querySelector<HTMLElement>('[data-deck-card-id]')!;
    fireEvent.click(pill);

    expect(row.scrollIntoView).toHaveBeenCalled();
    expect(row).toHaveClass('deck-row-found');
    expect(screen.queryByRole('button', { name: /Contramágica/ })).toBeNull();
  });

  it('says nothing for a card added in view', async () => {
    render(<Harness rowTop={200} />);

    act(() => emitAppEvent(APP_EVENTS.cardAdded, { id: 'bolt', name: 'Contramágica' }));
    await flushFrames();

    expect(screen.queryByRole('button', { name: /Contramágica/ })).toBeNull();
  });
});
