import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Card } from '../../types/Card';
import { useCardPrints } from '../../hooks/useCardPrints';
import { useCardRelatedTokensForCard } from '../../hooks/useCardRelatedTokens';
import { getCardImageUrl } from '../../utils/cardImage';
import { DeckRelatedToken } from '../../types/Deck';
import { useDismissTransition } from '../../hooks/useDismissTransition';
import { getCardFaceImages } from '../../utils/cardFaces';
import { CardDetailImagePanel } from './CardDetailImagePanel';

interface CardDetailModalProps {
  card: Card;
  imageUrl: string;
  onAddToDeck?: (card: Card) => void;
  onAddTokenToDeck?: (token: Card) => void;
  onClose: () => void;
  onSelectPrint?: (updatedCard: Card) => void;
  isToken?: boolean;
  isDeckCard?: boolean;
  deckCards?: Card[];
  onRemoveFromDeck?: (card: Card) => void;
  isEditMode?: boolean;
  hidePrintsSidebar?: boolean;
  hidePriceAndLegality?: boolean;
  deckRelatedTokens?: DeckRelatedToken[];
  defaultShowPrints?: boolean;
  zIndex?: number;
  /** The cards beside this one where it was opened, in order; with `onStep`, the sheet walks them. */
  siblings?: Card[];
  onStep?: (card: Card) => void;
  /** Shows the own/wishlist collection panel (search results & collection view). */
  showCollectionControls?: boolean;
}

import { CardDetailActions, CardExternalLinks } from './CardDetailActions';
import { CardDetailData } from './CardDetailData';
import { CardDetailEditControls } from './CardDetailEditControls';
import { CardDetailRelatedTokens } from './CardDetailRelatedTokens';
import { CardDetailRulings } from './CardDetailRulings';
import { CardDetailSteps } from './CardDetailSteps';
import { CloseButton, Dialog, GrabHandle } from '../ui/Dialog';

/** Scryfall layouts whose faces are printed on one physical side (never flip). */
const SAME_SIDE_LAYOUTS = new Set(['split', 'aftermath', 'flip', 'adventure']);

function CardDetailModal({
  card: initialCard,
  imageUrl,
  onAddToDeck,
  onAddTokenToDeck,
  onClose,
  onSelectPrint,
  isToken = false,
  isDeckCard = false,
  deckCards = [],
  onRemoveFromDeck,
  isEditMode = false,
  hidePrintsSidebar = false,
  hidePriceAndLegality = false,
  deckRelatedTokens = [],
  defaultShowPrints,
  zIndex = 250,
  siblings,
  onStep,
  showCollectionControls = false
}: CardDetailModalProps) {
  const [card, setCard] = useState<Card>(initialCard);
  const [currentImageUrl, setCurrentImageUrl] = useState<string>(imageUrl);
  // A split card is printed lying down: its sheet opens on it that way.
  const [isRotated, setIsRotated] = useState(initialCard.layout === 'split');
  const { prints, isLoading: isPrintsLoading, error: printsError } = useCardPrints(card, undefined, isToken);
  const [showPrintsSidebar, setShowPrintsSidebar] = useState(
    defaultShowPrints !== undefined ? defaultShowPrints : !isDeckCard && !hidePrintsSidebar
  );

  // Sync card state when the parent hands us a *different* card. Keyed on the id and
  // not on `initialCard` itself on purpose: parents rebuild that object on every
  // render, and depending on it would discard the locally selected printing
  // (`card`) mid-interaction.
  useEffect(() => {
    setCard(initialCard);
    setCurrentImageUrl(imageUrl);
    setIsRotated(initialCard.layout === 'split');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCard.id, imageUrl]);

  const copiesCount = useMemo(() => {
    if (!isDeckCard) return 0;
    return deckCards.filter((c) => c.name === initialCard.name).length;
  }, [deckCards, initialCard.name, isDeckCard]);

  const hasArtChanged = useMemo(() => {
    // Compare the *selected* printing on both sides. Using card.id alone left the
    // button visible after applying (the committed card keeps the original id but
    // carries the new print in selectedPrintId), so it looked like a second click
    // was needed.
    const currentPrintId = card.selectedPrintId || card.id;
    const appliedPrintId = initialCard.selectedPrintId || initialCard.id;
    return currentPrintId !== appliedPrintId;
  }, [card.selectedPrintId, card.id, initialCard.id, initialCard.selectedPrintId]);

  // Token lightbox
  const [selectedToken, setSelectedToken] = useState<Card | null>(null);

  const { tokens: relatedTokens } = useCardRelatedTokensForCard(isToken ? null : card);

  const hasMultipleFaces = !!card.card_faces && card.card_faces.length > 1;
  // Layouts whose faces share a single physical image — they must never flip,
  // regardless of whether a given printing happens to ship per-face images.
  // Driven by `layout` (not image presence) so switching art can't misclassify
  // a split card as double-faced.
  const isSameSideLayout = !!card.layout && SAME_SIDE_LAYOUTS.has(card.layout);
  const faceImages = useMemo(() => (isSameSideLayout ? null : getCardFaceImages(card)), [card, isSameSideLayout]);
  const [showBackFace, setShowBackFace] = useState(false);
  // Split / aftermath / flip cards have several faces but a single physical
  // image — they must not flip, and their text lives only in the faces.
  const isSameSideMultiFace = hasMultipleFaces && (isSameSideLayout || !faceImages);
  const canRotate = isSameSideMultiFace && (card.layout === 'split' || card.layout === 'aftermath');

  // Only genuine double-faced cards adopt a single face; split cards show all.
  const currentFace = faceImages && hasMultipleFaces ? card.card_faces?.[showBackFace ? 1 : 0] : null;

  // A related token the deck already holds opens as the deck's own copy of it.
  const deckToken = selectedToken && deckRelatedTokens.find((t) => t.tokenCard.name === selectedToken.name)?.tokenCard;
  const addToDeck = (isToken && onAddTokenToDeck) || onAddToDeck;

  const handleSelectPrint = (printCard: Card) => {
    const imgUrl = getCardImageUrl(printCard);
    const updatedCard: Card = {
      ...printCard,
      // `layout` is intrinsic to the card, not the printing — keep the current
      // one if a print omits it, so split cards stay split after an art swap.
      layout: printCard.layout ?? card.layout,
      selectedPrintId: printCard.id,
      selectedPrintImageUri: imgUrl
    };
    setCard(updatedCard);
    setCurrentImageUrl(imgUrl);
  };

  const handleConfirmArtChange = () => {
    // The entry becomes the printing that was chosen: `id` is the new print, while
    // `instanceId` (carried over from initialCard) keeps this one copy addressable. Holding
    // the old id here is what used to make every copy change art together.
    const confirmedCard: Card = {
      ...initialCard,
      id: card.id,
      image_uris: card.image_uris, // new print art
      card_faces: card.card_faces, // new print faces if any
      set: card.set,
      set_name: card.set_name,
      collector_number: card.collector_number,
      // Carry the printing's language so the deck shows the chosen localized
      // name/type/text (not just the new art).
      printed_name: card.printed_name,
      printed_type_line: card.printed_type_line,
      printed_text: card.printed_text,
      lang: card.lang,
      selectedPrintId: card.id, // the new print id
      selectedPrintImageUri: currentImageUrl // the resolved image URL
    };
    onSelectPrint?.(confirmedCard);
  };

  const handleIncrementCopies = () => {
    onAddToDeck?.(initialCard);
  };

  const handleDecrementCopies = () => {
    onRemoveFromDeck?.(initialCard);
  };

  const { isClosing, requestClose } = useDismissTransition(onClose);
  const steps = { cardId: initialCard.id, siblings, onStep };

  return createPortal(
    <>
      {/* Main modal */}
      <Dialog
        onClose={requestClose}
        overlayClassName={`modal-overlay modal-overlay-sheet ${isClosing ? 'motion-overlay-closing' : ''}`}
        overlayStyle={{ zIndex }}
        sheet
        className={`modal-container modal-container-large modal-sheet-panel relative flex flex-col overflow-hidden ${showPrintsSidebar && !hidePrintsSidebar ? 'card-detail-wide' : ''} ${canRotate && isRotated ? 'card-detail-lying' : ''} ${isClosing ? 'motion-dialog-closing' : 'animate-dialogEnter'}`}

        aria-labelledby="modal-card-title"
      >
        <GrabHandle className="-mt-6 -mx-6 pt-2.5 pb-1" />
        {/* Desktop only: the phone sheet has a drag handle and closes on a tap outside. */}
        <CloseButton onClick={requestClose} className="absolute top-3 right-3 z-10 max-sm:hidden" />
        {/* One scroller on phones, two lanes from md up: reading a long rules text used to
              scroll the card art and the edition list along with it. Each side gets its own
              scroller so the image stays put while the text moves. */}
        <div className="card-detail-body flex flex-col md:flex-row gap-6 relative flex-1 min-h-0 overflow-y-auto md:overflow-hidden custom-scrollbar pr-2 pb-2">
          <CardDetailSteps {...steps} className="card-steps-sides" />
          <CardDetailImagePanel
            card={card}
            imageUrl={currentImageUrl}
            prints={showPrintsSidebar && !hidePrintsSidebar ? prints : null}
            isPrintsLoading={isPrintsLoading}
            onSelectPrint={handleSelectPrint}
            faceImages={faceImages}
            currentFace={currentFace}
            showBackFace={showBackFace}
            onToggleBackFace={() => setShowBackFace((prev) => !prev)}
            canRotate={canRotate}
            isRotated={isRotated}
            onToggleRotated={() => setIsRotated((prev) => !prev)}
            showCollectionControls={showCollectionControls && !isToken}
          />

          {/* ── Right: card info ── */}
          <div className="card-detail-info md:min-h-0 md:overflow-y-auto md:overscroll-contain custom-scrollbar md:pr-1">
            <CardDetailData
              card={card}
              currentFace={currentFace}
              hidePriceAndLegality={hidePriceAndLegality}
              isToken={isToken}
              allFaces={isSameSideMultiFace ? card.card_faces : null}
            />

            {/* Related tokens section */}
            <CardDetailRelatedTokens relatedTokens={relatedTokens} onCardClick={setSelectedToken} />

            {!isToken ? <CardDetailRulings cardId={card.id} oracleId={card.oracle_id} /> : null}

            {/* Phones: the card's pages close its text; the footer keeps only "Add to deck". */}
            <CardExternalLinks card={card} className="sm:hidden pt-2" />

            {/* Edit and Copy controls for Deck Cards */}
            <div className="w-full mt-auto">
              <CardDetailEditControls
                isDeckCard={isDeckCard}
                isEditMode={isEditMode}
                isToken={isToken}
                hidePrintsSidebar={hidePrintsSidebar}
                copiesCount={copiesCount}
                hasArtChanged={hasArtChanged}
                prints={prints}
                printsError={printsError}
                showPrintsSidebar={showPrintsSidebar}
                setShowPrintsSidebar={setShowPrintsSidebar}
                handleDecrementCopies={handleDecrementCopies}
                handleIncrementCopies={handleIncrementCopies}
                handleConfirmArtChange={handleConfirmArtChange}
              />
            </div>
          </div>
        </div>

        {/* Outside the scroller, so "Add to deck" stays on screen however long the card's text
              is. As a sticky footer inside it, it only held within its own short wrapper and
              ended up below the fold on a phone. */}
        <CardDetailActions
          card={card}
          isDeckCard={isDeckCard}
          isToken={isToken}
          steps={<CardDetailSteps {...steps} hasKeys className="card-steps-footer" />}
          onAddCardToDeck={
            addToDeck
              ? () => {
                  addToDeck(card);
                  requestClose();
                }
              : undefined
          }
        />
      </Dialog>

      {/* Token details modal */}
      {selectedToken && (
        <CardDetailModal
          card={deckToken ? { ...selectedToken, id: deckToken.id } : selectedToken}
          imageUrl={getCardImageUrl(selectedToken)}
          onAddToDeck={addToDeck}
          onAddTokenToDeck={onAddTokenToDeck}
          onClose={() => setSelectedToken(null)}
          isToken={true}
          isDeckCard={Boolean(deckToken)}
          hidePrintsSidebar={true}
          hidePriceAndLegality={hidePriceAndLegality}
          deckRelatedTokens={deckRelatedTokens}
          onRemoveFromDeck={onRemoveFromDeck}
          isEditMode={isEditMode}
          deckCards={isToken ? deckRelatedTokens.map((t) => t.tokenCard) : deckCards}
          zIndex={zIndex + 10}
        />
      )}
    </>,
    document.body
  );
}

export default CardDetailModal;
