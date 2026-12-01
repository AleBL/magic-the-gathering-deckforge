import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import useToast from '../useToast';
import { TOAST_DURATION_MS } from '../../constants';

const messages = (toasts: { message: string }[]) => toasts.map((toast) => toast.message);

describe('useToast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // A single slot used to drop an Undo the moment any other message arrived.
  it('stacks toasts instead of replacing the one on screen', () => {
    const { result } = renderHook(() => useToast());

    act(() => result.current.showToast('Deck deleted', 'info', { label: 'Undo', onClick: vi.fn() }));
    act(() => result.current.showToast('Back online'));

    expect(messages(result.current.toasts)).toEqual(['Deck deleted', 'Back online']);
  });

  it('keeps no more than three, dropping the oldest', () => {
    const { result } = renderHook(() => useToast());

    for (const text of ['one', 'two', 'three', 'four']) act(() => result.current.showToast(text));

    expect(messages(result.current.toasts)).toEqual(['two', 'three', 'four']);
  });

  it('lets a keyed toast replace the visible one with the same key', () => {
    const { result } = renderHook(() => useToast());

    act(() => result.current.showToast('Bolt added (1)', 'success', undefined, { key: 'deck-add' }));
    act(() => result.current.showToast('Saved'));
    act(() => result.current.showToast('Bolt added (2)', 'success', undefined, { key: 'deck-add' }));

    expect(messages(result.current.toasts)).toEqual(['Saved', 'Bolt added (2)']);
  });

  it('dismisses on request and on its own, keeping an Undo up twice as long', () => {
    const { result } = renderHook(() => useToast());

    act(() => result.current.showToast('Plain'));
    act(() => result.current.showToast('With undo', 'info', { label: 'Undo', onClick: vi.fn() }));
    act(() => result.current.showToast('Dismissed'));
    act(() => result.current.dismissToast(result.current.toasts[2].id));
    expect(messages(result.current.toasts)).toEqual(['Plain', 'With undo']);

    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS));
    expect(messages(result.current.toasts)).toEqual(['With undo']);

    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS));
    expect(result.current.toasts).toEqual([]);
  });
});
