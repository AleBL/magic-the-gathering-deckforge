import { localizedCardName } from '../../utils/cardFaces';
import { getCardImageUrl } from '../../utils/cardImage';
import { plainText } from '../../utils/plainText';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PlaytestCard } from '../../types/Playtest';
import { SearchIcon } from '../icons';

import { PlaytestZone, LibraryPlacement } from '../../types/enums';
import { useDismissTransition } from '../../hooks/useDismissTransition';
import { clampMenuYToViewport } from '../../utils/contextMenuPosition';
import { CloseButton, Dialog, GrabHandle } from '../ui/Dialog';
import { PlaytestContextMenu, PlaytestMenuItem } from './PlaytestContextMenu';

const MENU_HEIGHT = 256;

export interface PileExplorerModalProps {
  title: string;
  cards: PlaytestCard[];
  onClose: () => void;
  onMoveCard: (playtestId: string, destination: PlaytestZone, placement?: LibraryPlacement) => void;
}

export default function PileExplorerModal({ title, cards, onClose, onMoveCard }: PileExplorerModalProps) {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const [contextMenu, setContextMenu] = useState<{ item: PlaytestCard; x: number; y: number } | null>(null);

  const term = plainText(searchTerm);
  const filteredCards = cards.filter((c) => plainText(localizedCardName(c.card)).includes(term));

  const menuItems = ({ playtestId, card }: PlaytestCard): PlaytestMenuItem[] => {
    const move = (label: string, destination: PlaytestZone, placement?: LibraryPlacement) => ({
      label,
      run: () => onMoveCard(playtestId, destination, placement)
    });
    return [
      move(t('playtest.moveToHand'), PlaytestZone.HAND),
      move(t('playtest.moveToBattlefield'), PlaytestZone.BATTLEFIELD),
      move(t('playtest.moveToLibraryTop'), PlaytestZone.LIBRARY, 'top'),
      move(t('playtest.moveToLibraryBottom'), PlaytestZone.LIBRARY, 'bottom'),
      move(t('playtest.moveToGraveyard'), PlaytestZone.GRAVEYARD),
      move(t('playtest.moveToExile'), PlaytestZone.EXILE),
      ...(card.isCommander ? [move(t('playtest.toCommandZone'), PlaytestZone.COMMAND)] : [])
    ];
  };

  const { isClosing, requestClose } = useDismissTransition(onClose);

  return (
    <Dialog
      onClose={requestClose}
      overlayClassName={`modal-overlay modal-overlay-sheet ${isClosing ? 'motion-overlay-closing' : ''}`}
      overlayStyle={{ zIndex: 'var(--z-playtest-dialog)' }}
      closeOnBackdrop={false}
      sheet
      aria-label={title}
      className={`modal-sheet-panel sm:max-w-6xl bg-surface-1 rounded-t-2xl sm:rounded-2xl p-4 sm:p-6 shadow-2xl border border-line flex flex-col h-[92dvh] sm:h-[80vh] relative ${isClosing ? 'motion-dialog-closing' : 'animate-dialogEnter'}`}
    >
      <GrabHandle className="-mt-4 -mx-4 mb-2 pt-2.5 pb-1" />
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4 sm:mb-6">
        <h2 className="modal-title">
          {title} <span className="text-fg-secondary text-base sm:text-lg font-normal">({cards.length})</span>
        </h2>
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="relative flex-1 sm:flex-none">
            <SearchIcon className="w-4 h-4 text-fg-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={t('common.searchCards')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-surface-2 border border-line-strong rounded-lg text-fg placeholder:text-fg-muted focus:outline-none focus:ring-2 focus:ring-focus w-full sm:w-64"
            />
          </div>
          <CloseButton onClick={requestClose} className="shrink-0" />
        </div>
      </div>

      {/* Focusable, so the keyboard can scroll the pile. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar" role="region" aria-label={title} tabIndex={0}>
        {filteredCards.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {filteredCards.map((item) => (
              <div
                key={item.playtestId}
                className="relative group cursor-context-menu"
                onContextMenu={(e) => {
                  e.preventDefault();
                  setContextMenu({ item, x: e.clientX, y: clampMenuYToViewport(e.clientY, MENU_HEIGHT) });
                }}
              >
                <img
                  src={getCardImageUrl(item.card)}
                  alt={localizedCardName(item.card)}
                  loading="lazy"
                  decoding="async"
                  className="w-full rounded-xl shadow-md transition-transform"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-fg-muted">
            <p className="text-lg">{t('common.noCardsFound')}</p>
          </div>
        )}
      </div>

      {contextMenu && (
        <PlaytestContextMenu
          raised
          at={contextMenu}
          items={menuItems(contextMenu.item)}
          onClose={() => setContextMenu(null)}
        />
      )}
    </Dialog>
  );
}
