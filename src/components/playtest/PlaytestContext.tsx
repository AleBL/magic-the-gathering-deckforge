import { createContext, useCallback, useContext, useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import { usePlaytestSimulator } from '../../hooks/usePlaytestSimulator';
import { Card } from '../../types/Card';
import { PlaytestDragZone, PlaytestMenuZone, PlaytestPileZone, ScrySurveilType } from '../../types/Playtest';
import { clampMenuYToViewport } from '../../utils/contextMenuPosition';
import { gatherHand, travel, travelAway, travelDraw, untapWave } from '../../utils/travel';

/** About how tall each card menu is, to open it inside the window. */
const CARD_MENU_HEIGHT: Record<PlaytestMenuZone, number> = { battlefield: 250, hand: 220 };

interface PlaytestTableOptions {
  deckCards: Card[];
  deckFormat?: string;
  /** The deck's cover art, for the playmat. */
  matArt?: string;
  isOpen: boolean;
}

/** The game, plus what is open over its table. */
function usePlaytestTable({ deckCards, deckFormat, matArt, isOpen }: PlaytestTableOptions) {
  const game = usePlaytestSimulator(deckCards, deckFormat, isOpen);

  // Start open on desktop, collapsed on small screens where it would overlay the board.
  // Docked open from xl only: at 1024 its column left the battlefield about 90px tall and the
  // bottom bar in three rows. Below xl it is a drawer over the board, opened from the top bar.
  const [isLogOpen, setIsLogOpen] = useState(() => window.innerWidth >= 1280);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [dragOverZone, setDragOverZone] = useState<PlaytestDragZone | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    playtestId: string;
    x: number;
    y: number;
    zone: PlaytestMenuZone;
  } | null>(null);
  const [libraryContextMenu, setLibraryContextMenu] = useState<{ x: number; y: number } | null>(null);
  /** The card whose place in the library is being asked for. */
  const [positionPrompt, setPositionPrompt] = useState<string | null>(null);
  const [openPile, setOpenPile] = useState<PlaytestPileZone | null>(null);
  const [scrySurveilPrompt, setScrySurveilPrompt] = useState<ScrySurveilType | null>(null);
  const [scrySurveilConfig, setScrySurveilConfig] = useState<{ type: ScrySurveilType; amount: number } | null>(null);
  const [isTokenModalOpen, setIsTokenModalOpen] = useState(false);
  const [selectedDetailCard, setSelectedDetailCard] = useState<Card | null>(null);

  const openCardMenu = useCallback((event: MouseEvent, playtestId: string, zone: PlaytestMenuZone) => {
    event.preventDefault();
    event.stopPropagation();
    const y = clampMenuYToViewport(event.clientY, CARD_MENU_HEIGHT[zone]);
    setContextMenu({ playtestId, x: event.clientX, y, zone });
  }, []);

  const { handlePlayCard, handleDrawCard, handleReturnToHand, handleSendToGraveyard, handleSendToExile } = game;
  const { handleMulligan, handleUntapAll, handleReturnToCommand } = game;
  // Kept between renders: the cards on the table are memoized on these.
  const travellingMoves = useMemo(
    () => ({
      handlePlayCard: travel(handlePlayCard),
      handleDrawCard: travelDraw(handleDrawCard),
      handleReturnToHand: travel(handleReturnToHand),
      handleReturnToCommand: travel(handleReturnToCommand),
      handleSendToGraveyard: travelAway('graveyard', handleSendToGraveyard),
      handleSendToExile: travelAway('exile', handleSendToExile)
    }),
    [
      handlePlayCard,
      handleDrawCard,
      handleReturnToHand,
      handleReturnToCommand,
      handleSendToGraveyard,
      handleSendToExile
    ]
  );

  return {
    ...game,
    ...travellingMoves,
    handleMulligan: gatherHand(handleMulligan),
    handleUntapAll: untapWave(handleUntapAll),
    /** Something would be lost by wiping the table. */
    hasProgress: game.turn > 1 || [game.battlefield, game.graveyard, game.exile].some((zone) => zone.length > 0),
    matArt,
    isLogOpen,
    setIsLogOpen,
    isShortcutsOpen,
    setIsShortcutsOpen,
    dragOverZone,
    setDragOverZone,
    contextMenu,
    setContextMenu,
    openCardMenu,
    libraryContextMenu,
    setLibraryContextMenu,
    positionPrompt,
    setPositionPrompt,
    openPile,
    setOpenPile,
    scrySurveilPrompt,
    setScrySurveilPrompt,
    scrySurveilConfig,
    setScrySurveilConfig,
    isTokenModalOpen,
    setIsTokenModalOpen,
    selectedDetailCard,
    setSelectedDetailCard
  };
}

const PlaytestContext = createContext<ReturnType<typeof usePlaytestTable> | null>(null);

export function PlaytestProvider({ children, ...options }: PlaytestTableOptions & { children: ReactNode }) {
  return <PlaytestContext.Provider value={usePlaytestTable(options)}>{children}</PlaytestContext.Provider>;
}

export const usePlaytestContext = () => {
  const context = useContext(PlaytestContext);
  if (!context) throw new Error('usePlaytestContext must be used within PlaytestProvider');
  return context;
};
