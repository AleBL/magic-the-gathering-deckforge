import { describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { LifeFigure } from '../LifeFigure';

describe('LifeFigure', () => {
  // A run of changes reads as one sum beside the total, so a table sees what just happened.
  it('sums a run of changes and drops the sum once the run is over', () => {
    vi.useFakeTimers();
    try {
      const { rerender, container } = render(<LifeFigure life={20} />);
      expect(container.querySelector('.life-delta')).toBeNull();

      rerender(<LifeFigure life={19} />);
      rerender(<LifeFigure life={17} />);
      expect(container.querySelector('.life-delta')).toHaveTextContent('−3');

      act(() => {
        vi.advanceTimersByTime(1600);
      });
      expect(container.querySelector('.life-delta')).toBeNull();

      // The next run starts from where the last one ended.
      rerender(<LifeFigure life={19} />);
      expect(container.querySelector('.life-delta')).toHaveTextContent('+2');
    } finally {
      vi.useRealTimers();
    }
  });

  it('turns crimson at five or less', () => {
    const { rerender } = render(<LifeFigure life={6} />);
    expect(screen.getByText('6').closest('[aria-live]')).toHaveClass('text-gilt');
    rerender(<LifeFigure life={5} />);
    expect(screen.getByText('5').closest('[aria-live]')).toHaveClass('text-danger');
  });
});
