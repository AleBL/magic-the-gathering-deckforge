import { localizedCardName } from '../../utils/cardFaces';
import { useMemo, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuX } from 'react-icons/lu';
import { PortraitIcon } from '../icons';
import { Card } from '../../types/Card';
import { Deck } from '../../types/Deck';
import { cardArtCrop, coverCrop, deckCloth, DEFAULT_COVER_FOCUS, resolveDeckCoverCard } from '../../utils/deckCover';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';

interface DeckCoverModalProps {
  deck: Deck;
  onSelect: (cardId: string, focus: number) => void;
  onClose: () => void;
}

/** Picks which card's art is a deck's cover and how it is cropped, shown in the places it appears. */
export default function DeckCoverModal({ deck, onSelect, onClose }: DeckCoverModalProps) {
  const { t } = useTranslation();
  const dialogRef = useFocusTrap<HTMLDivElement>(true);
  useEscapeKey(onClose);

  const current = resolveDeckCoverCard(deck);
  // One art option per distinct card name that actually carries artwork, the cover's own first.
  const options = useMemo(() => {
    const seen = new Set<string>();
    const list: Card[] = [];
    for (const card of current ? [current, ...deck.cards] : deck.cards) {
      if (seen.has(card.name) || !cardArtCrop(card)) continue;
      seen.add(card.name);
      list.push(card);
    }
    return list;
  }, [current, deck.cards]);

  const [tryingId, setTryingId] = useState(current?.id);
  const [focus, setFocus] = useState(deck.coverFocus ?? DEFAULT_COVER_FOCUS);
  const trying = options.find((card) => card.id === tryingId) ?? options[0];
  const art = trying && (
    <img src={cardArtCrop(trying)} alt="" className="deck-box-art-image" style={coverCrop(focus)} />
  );

  return (
    // Backdrop click is a mouse-only convenience; Escape and the close button cover keyboard users.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
    <div
      className="modal-overlay z-[var(--z-overlay)]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="deck-cover-title"
        className="modal-container cover-chooser w-full animate-fadeIn"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 id="deck-cover-title" className="modal-title">
            <PortraitIcon aria-hidden="true" />
            {t('deck.setCover')}
          </h3>
          <button type="button" onClick={onClose} className="close-button" aria-label={t('common.close')}>
            <LuX />
          </button>
        </div>

        {trying ? (
          <div className="cover-chooser-body">
            <div className="cover-chooser-options">
              {options.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  aria-pressed={card.id === trying.id}
                  className="cover-chooser-option"
                  onClick={() => setTryingId(card.id)}
                >
                  <img src={cardArtCrop(card)} alt="" loading="lazy" />
                  <span>{localizedCardName(card)}</span>
                </button>
              ))}
            </div>

            <div className="cover-chooser-side">
              {/* The places the cover appears, drawn by their own classes. */}
              <div className="cover-chooser-preview" data-cloth={deckCloth(deck.cards)} aria-hidden="true">
                <p className="section-label">{t('deck.coverPreview')}</p>
                <div className="cover-chooser-header">
                  <div className="deck-header-art">{art}</div>
                  <span className="deck-title">{deck.name}</span>
                </div>
                <div className="cover-chooser-pair">
                  <div className="deck-box deck-box-cover">
                    <div className="deck-box-art">{art}</div>
                    <div className="deck-box-body">
                      <span className="deck-box-title-compact">{deck.name}</span>
                    </div>
                  </div>
                  <div className="deck-box deck-box-entry">
                    <div className="deck-box-art">{art}</div>
                    <div className="deck-box-body">
                      <span className="deck-box-title-compact">{deck.name}</span>
                    </div>
                  </div>
                </div>
              </div>
              <label className="cover-chooser-framing">
                {t('deck.coverFraming')}
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={focus}
                  style={{ '--at': `${focus}%` } as CSSProperties}
                  onChange={(e) => setFocus(Number(e.target.value))}
                />
              </label>
              <button
                type="button"
                className="primary-button w-full justify-center"
                onClick={() => onSelect(trying.id, focus)}
              >
                <LuCheck aria-hidden="true" />
                {t('deck.useCover')}
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-fg-muted text-center py-6">{t('deck.addCardsMessage')}</p>
        )}
      </div>
    </div>
  );
}
