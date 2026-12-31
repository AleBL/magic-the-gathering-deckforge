import { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Dialog, GrabHandle } from './Dialog';

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  /** id of the heading element inside `children` that titles the dialog. */
  labelledBy: string;
  /** Extra classes for the sheet panel (spacing, width overrides). */
  className?: string;
  children: ReactNode;
}

/**
 * Mobile-first modal sheet: anchors to the bottom edge below `sm` (with a
 * swipe-to-close grab handle) and becomes a centered dialog at `sm` and up.
 * Portals to <body> so ancestors with backdrop-filter (e.g. the sticky search
 * header) can't hijack its fixed positioning. Handles focus trap and Escape.
 */
export default function BottomSheet({ isOpen, onClose, labelledBy, className = '', children }: BottomSheetProps) {
  if (!isOpen) return null;

  return createPortal(
    // The panel itself never scrolls: its body does. That keeps the grab handle in place as the
    // affordance saying the sheet can be dragged shut, and `overscroll-contain` stops a scroll
    // that reaches the end from carrying on into the page behind.
    <Dialog
      onClose={onClose}
      sheet
      overlayClassName="modal-overlay modal-overlay-sheet"
      aria-labelledby={labelledBy}
      className="modal-container modal-sheet-panel sm:max-w-md flex flex-col overflow-hidden animate-fadeIn"
    >
      <GrabHandle className="-mt-6 -mx-6 mb-3 pt-2.5 pb-1" />
      <div className={`flex-1 min-h-0 overflow-y-auto overscroll-contain ${className}`}>{children}</div>
    </Dialog>,
    document.body
  );
}
