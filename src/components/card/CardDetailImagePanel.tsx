import { MouseEvent, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RedoIcon, RefreshIcon } from '../icons';
import { Card, CardFace } from '../../types/Card';
import { useVisualEffects } from '../../hooks/useVisualEffects';
import { CardFaceImages } from '../../utils/cardFaces';
import FlipCard from './FlipCard';
import { CardDetailPrintsSidebar } from './CardDetailPrintsSidebar';
import { CardCollectionControls } from './CardCollectionControls';

interface CardDetailImagePanelProps {
  readonly card: Card;
  /** The chosen printing's image. */
  readonly imageUrl: string;
  /** The editions beside the art; null while that list is closed. */
  readonly prints: Card[] | null;
  readonly isPrintsLoading: boolean;
  readonly onSelectPrint: (printCard: Card) => void;
  /** Both sides of a card that flips. */
  readonly faceImages: CardFaceImages | null;
  readonly currentFace: CardFace | null | undefined;
  readonly showBackFace: boolean;
  readonly onToggleBackFace: () => void;
  readonly canRotate: boolean;
  readonly isRotated: boolean;
  readonly onToggleRotated: () => void;
  readonly showCollectionControls: boolean;
}

/** The image last loaded: the art on screen stays, dimmed, until the next one is ready. */
function useLoadedImage(url: string) {
  const [loadedUrl, setLoadedUrl] = useState(url);

  useEffect(() => {
    if (loadedUrl === url) return undefined;
    let isMounted = true;
    const show = () => {
      if (isMounted) setLoadedUrl(url);
    };
    // Handlers before `src`: a cached image can finish loading during the assignment, and a
    // handler attached afterwards never runs, leaving the previous art on screen.
    const img = new Image();
    img.onload = show;
    img.onerror = show;
    img.src = url;
    if (img.complete) show();

    return () => {
      isMounted = false;
    };
  }, [url, loadedUrl]);

  return { loadedUrl, isLoading: loadedUrl !== url };
}

/** Edition sidebar + card art + flip/rotate/ownership controls, the modal's left column. */
export function CardDetailImagePanel({
  card,
  imageUrl,
  prints,
  isPrintsLoading,
  onSelectPrint,
  faceImages,
  currentFace,
  showBackFace,
  onToggleBackFace,
  canRotate,
  isRotated,
  onToggleRotated,
  showCollectionControls
}: CardDetailImagePanelProps) {
  const { t } = useTranslation();
  const { motionEnabled } = useVisualEffects();
  const [hoveredImageUrl, setHoveredImageUrl] = useState<string | null>(null);

  const face = card.card_faces && card.card_faces.length > 1 ? card.card_faces[showBackFace ? 1 : 0] : null;
  const ownImageUrl =
    canRotate && isRotated ? card.image_uris?.large : face?.image_uris?.normal || face?.image_uris?.large;
  const { loadedUrl, isLoading } = useLoadedImage(hoveredImageUrl || ownImageUrl || imageUrl);

  // A parchment-white sheen, no colour, that tracks the cursor on rare & mythic cards.
  // CSS custom props are written straight to the DOM node so the pointer move
  // never triggers a React re-render of the modal.
  const foilRef = useRef<HTMLDivElement>(null);
  const foilEnabled = motionEnabled && ['rare', 'mythic'].includes((card.rarity || '').toLowerCase());

  const handleFoilMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = foilRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--holo-x', `${((e.clientX - rect.left) / rect.width) * 100}%`);
    el.style.setProperty('--holo-y', `${((e.clientY - rect.top) / rect.height) * 100}%`);
    el.style.setProperty('--holo-opacity', '0.5');
  };

  const handleFoilLeave = () => {
    foilRef.current?.style.setProperty('--holo-opacity', '0');
  };

  return (
    // Phones: `contents`, so the art, the card's text and the editions order themselves in the
    // sheet's one scroller (the editions last; first, they pushed the name below the fold). From
    // md the art lane is a column with the editions under the art, its own scroller beside the
    // text; three columns (editions, art, text) only from xl, where the text keeps a readable
    // width. At 820 the third column left the rules about 120px, one word per line.
    <div
      className={`max-md:contents flex flex-col xl:flex-row gap-4 items-center xl:items-start shrink-0 animate-fadeIn md:min-h-0 md:overflow-y-auto md:overscroll-contain custom-scrollbar md:pr-1 ${
        isRotated ? 'card-detail-turned' : ''
      }`}
    >
      {prints && (
        <CardDetailPrintsSidebar
          isLoading={isPrintsLoading}
          prints={prints}
          currentCard={card}
          onHoverImageUrl={setHoveredImageUrl}
          onSelectPrint={onSelectPrint}
        />
      )}

      <div className="card-detail-image-wrapper flex flex-col items-center gap-3 shrink-0 relative group/image">
        <div
          ref={foilRef}
          className="card-detail-art relative rounded-[4.5%]"
          onMouseMove={foilEnabled ? handleFoilMove : undefined}
          onMouseLeave={foilEnabled ? handleFoilLeave : undefined}
        >
          {faceImages && !hoveredImageUrl ? (
            <FlipCard
              frontSrc={faceImages.front}
              backSrc={faceImages.back}
              isFlipped={showBackFace}
              alt={currentFace ? currentFace.name : card.name}
              animated={motionEnabled}
              imgClassName="card-detail-image"
              loading="eager"
            />
          ) : (
            <img
              src={loadedUrl}
              alt={currentFace ? currentFace.name : card.name}
              className={`card-detail-image transition duration-300 ${
                isLoading ? 'opacity-70 scale-[0.98] brightness-90' : 'opacity-100 scale-100'
              }`}
            />
          )}
          {foilEnabled && <div className="holo-foil" aria-hidden="true" />}
        </div>
        {faceImages && (
          <button
            type="button"
            onClick={onToggleBackFace}
            className="absolute top-4 left-4 z-20 p-3 rounded-full
              bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/20
              text-white shadow-xl
              transition duration-300 transform active:scale-95
              flex items-center justify-center opacity-80 hover:opacity-100"
            title={t('cardDetails.flipAction')}
          >
            <RefreshIcon
              className={`text-xl transition-transform duration-500 ${showBackFace ? '-rotate-180' : 'rotate-0'}`}
            />
          </button>
        )}
        {canRotate && (
          // Under the card: over it, the button hid the first half's name.
          <button type="button" onClick={onToggleRotated} className="secondary-button" aria-pressed={isRotated}>
            <RedoIcon aria-hidden="true" />
            {t('cardDetails.rotateAction')}
          </button>
        )}

        {showCollectionControls ? (
          <div className="w-full max-w-[300px]">
            <CardCollectionControls card={card} variant="panel" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
