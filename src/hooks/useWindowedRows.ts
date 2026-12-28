import { RefObject, useLayoutEffect, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';

interface WindowedRowsOptions {
  /** How many items the whole list holds. */
  count: number;
  /** The scrolling ancestor, not the window. */
  scrollRef: RefObject<HTMLElement | null>;
  /** The element that holds the rows: a CSS grid may lay several items on each. */
  listRef: RefObject<HTMLElement | null>;
  /** A row's height until one is drawn. */
  estimate: number;
}

/**
 * The part of a long list near the screen, for rows that stay in normal flow: `before` and
 * `after` are the heights the caller leaves in place of the rest. The collection's list and
 * checklist drew every row, and at 5,000 printings opening one held the page for seconds.
 */
export function useWindowedRows({ count, scrollRef, listRef, estimate }: WindowedRowsOptions) {
  const [layout, setLayout] = useState({ columns: 1, top: 0, width: 0, height: estimate });

  const { columns, top, height } = layout;
  const virtualizer = useVirtualizer({
    count: Math.ceil(count / columns),
    getScrollElement: () => scrollRef.current,
    estimateSize: () => height,
    // Thin rows: enough of them that a flick of the wheel or a Tab never reaches the edge.
    overscan: 12,
    scrollMargin: top,
    // What is drawn before the scroller has been measured.
    initialRect: { width: 1280, height: 900 }
  });

  // On every render: what stands above the list (highlights, filters) changes height on its own.
  // It settles by itself, setting state only when a number moved.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const list = listRef.current;
    const scroller = scrollRef.current;
    if (!list || !scroller) return;
    const box = list.getBoundingClientRect();
    const next = { ...layout, top: Math.round(box.top - scroller.getBoundingClientRect().top + scroller.scrollTop) };
    // A new width lays the rows out again, so a drawn one says how tall the others are.
    if (layout.width !== box.width) {
      const style = getComputedStyle(list);
      next.width = box.width;
      next.columns = style.display === 'grid' ? style.gridTemplateColumns.split(' ').filter(Boolean).length || 1 : 1;
      next.height = list.querySelector('[data-index]')?.getBoundingClientRect().height ?? layout.height;
      virtualizer.measure();
    }
    if (next.top !== layout.top || next.width !== layout.width) setLayout(next);
  });

  const rows = virtualizer.getVirtualItems();
  const first = rows.at(0);
  const last = rows.at(-1);
  return {
    start: first ? first.index * columns : 0,
    end: last ? Math.min(count, (last.index + 1) * columns) : 0,
    before: first ? first.start - top : 0,
    after: last ? virtualizer.getTotalSize() - (last.end - top) : 0,
    /** For the item at `index`: the first of each row is the one measured. */
    rowProps: (index: number): { ref?: (element: Element | null) => void; 'data-index'?: number } =>
      index % columns === 0 ? { ref: virtualizer.measureElement, 'data-index': index / columns } : {}
  };
}
