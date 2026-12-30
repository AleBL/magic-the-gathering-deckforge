import type { DragEvent } from 'react';
import { PlaytestDragData, PlaytestDragZone } from '../../types/Playtest';
import { usePlaytestContext } from './PlaytestContext';

const readDrag = (event: DragEvent): PlaytestDragData | null => {
  try {
    return JSON.parse(event.dataTransfer.getData('text/plain')) as PlaytestDragData;
  } catch {
    return null; // Something from outside the table.
  }
};

export const writeDrag = (event: DragEvent, data: PlaytestDragData) =>
  event.dataTransfer.setData('text/plain', JSON.stringify(data));

/** For a card that is dragged: it dims in its place meanwhile. */
export const dragSource = (data: PlaytestDragData) => ({
  onDragStart: (event: DragEvent<HTMLElement>) => {
    writeDrag(event, data);
    event.dataTransfer.effectAllowed = 'move';
    event.currentTarget.style.opacity = '0.4';
  },
  onDragEnd: (event: DragEvent<HTMLElement>) => {
    event.currentTarget.style.opacity = '1';
  }
});

/** Makes an element a place to drop a card of the table on. `isOver` while one is held above it. */
export function usePlaytestDrop(zone: PlaytestDragZone, onDrop: (dragged: PlaytestDragData) => void) {
  const { dragOverZone, setDragOverZone } = usePlaytestContext();

  return {
    isOver: dragOverZone === zone,
    dropProps: {
      onDragOver: (event: DragEvent) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        if (dragOverZone !== zone) setDragOverZone(zone);
      },
      onDragLeave: () => setDragOverZone(null),
      onDrop: (event: DragEvent) => {
        event.preventDefault();
        setDragOverZone(null);
        const dragged = readDrag(event);
        if (dragged) onDrop(dragged);
      }
    }
  };
}
