import { ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuArrowDown, LuArrowLeft, LuArrowRight, LuArrowUp } from 'react-icons/lu';
import { PlaytestCard, ScrySurveilType } from '../../types/Playtest';
import { getCardImageUrl } from '../../utils/cardImage';
import { playtestCardName } from '../../utils/playtestBoard';
import { CloseButton, Dialog } from '../ui/Dialog';

interface ScrySurveilModalProps {
  type: ScrySurveilType;
  amount: number;
  initialCards: PlaytestCard[];
  onComplete: (topCards: PlaytestCard[], otherCards: PlaytestCard[]) => void;
  onClose: () => void;
}

interface CardPileProps {
  title: string;
  cards: PlaytestCard[];
  onReorder: (cards: PlaytestCard[]) => void;
  /** The button that sends a card to the other pile, on the side of the card that pile is on. */
  sendLabel: ReactNode;
  sendSide: 'above' | 'below';
  onSend: (card: PlaytestCard) => void;
}

/** One of the two piles the cards looked at are sorted into, in order from its top. */
function CardPile({ title, cards, onReorder, sendLabel, sendSide, onSend }: CardPileProps) {
  const { t } = useTranslation();

  const swapWithNext = (index: number) => {
    const next = [...cards];
    [next[index], next[index + 1]] = [next[index + 1], next[index]];
    onReorder(next);
  };

  return (
    <div className="border-t border-gilt-line pt-4">
      <h3 className="mb-3 font-display text-lg text-accent">
        {title}{' '}
        <span className="text-sm font-sans font-normal tracking-normal text-fg-muted">({t('playtest.leftIsTop')})</span>
      </h3>
      <div className="flex flex-wrap gap-4 min-h-[13rem] items-center">
        {cards.length === 0 && <p className="text-fg-muted w-full text-center">{t('playtest.noCards')}</p>}
        {cards.map((card, index) => {
          const name = playtestCardName(card);
          const send = (
            <button type="button" onClick={() => onSend(card)} className="secondary-button w-full px-2 text-sm">
              {sendLabel}
            </button>
          );
          const steps = (
            <div className="flex gap-1 w-full justify-center">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => swapWithNext(index - 1)}
                aria-label={t('playtest.moveEarlier', { name })}
                className="scry-step"
              >
                <LuArrowLeft aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={index === cards.length - 1}
                onClick={() => swapWithNext(index)}
                aria-label={t('playtest.moveLater', { name })}
                className="scry-step"
              >
                <LuArrowRight aria-hidden="true" />
              </button>
            </div>
          );
          return (
            <div key={card.playtestId} className="flex flex-col items-center gap-2 w-40">
              {sendSide === 'above' ? send : steps}
              <img src={getCardImageUrl(card.card)} alt={name} className="w-full rounded-[4.75%/3.4%] shadow-md" />
              {sendSide === 'above' ? steps : send}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ScrySurveilModal({ type, amount, initialCards, onComplete, onClose }: ScrySurveilModalProps) {
  const { t } = useTranslation();
  const [topCards, setTopCards] = useState(initialCards);
  const [otherCards, setOtherCards] = useState<PlaytestCard[]>([]);

  const topName = t('playtest.topOfLibrary');
  const otherName = type === 'scry' ? t('playtest.bottomOfLibrary') : t('playtest.graveyard');

  return (
    <Dialog
      onClose={onClose}
      overlayStyle={{ zIndex: 3000 }}
      closeOnBackdrop={false}
      aria-labelledby="scry-surveil-title"
      className="w-full max-w-5xl mx-4 bg-surface-1 rounded-2xl p-6 shadow-2xl border border-line flex flex-col max-h-[90vh] animate-fadeIn"
    >
      <div className="flex justify-between items-center mb-6">
        <h2 id="scry-surveil-title" className="modal-title">
          {t(type === 'scry' ? 'playtest.scryAmount' : 'playtest.surveilAmount', { amount })}
        </h2>
        <CloseButton onClick={onClose} />
      </div>

      <div className="flex-1 overflow-y-auto space-y-8 custom-scrollbar pr-2 pb-4">
        <CardPile
          title={topName}
          cards={topCards}
          onReorder={setTopCards}
          sendSide="below"
          sendLabel={
            <>
              <LuArrowDown aria-hidden="true" /> {otherName}
            </>
          }
          onSend={(card) => {
            setTopCards(topCards.filter((entry) => entry !== card));
            setOtherCards([...otherCards, card]);
          }}
        />
        <CardPile
          title={otherName}
          cards={otherCards}
          onReorder={setOtherCards}
          sendSide="above"
          sendLabel={
            <>
              <LuArrowUp aria-hidden="true" /> {topName}
            </>
          }
          onSend={(card) => {
            setOtherCards(otherCards.filter((entry) => entry !== card));
            setTopCards([...topCards, card]);
          }}
        />
      </div>

      <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-line">
        <button type="button" onClick={onClose} className="secondary-button">
          {t('common.cancel')}
        </button>
        <button type="button" onClick={() => onComplete(topCards, otherCards)} className="primary-button">
          {t('common.confirm')}
        </button>
      </div>
    </Dialog>
  );
}
