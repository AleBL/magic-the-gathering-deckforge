import { localizedCardName } from '../../utils/cardFaces';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PlaytestCard } from '../../types/Playtest';
import { LuArrowDown, LuArrowLeft, LuArrowRight, LuArrowUp, LuX } from 'react-icons/lu';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';

export interface ScrySurveilModalProps {
  type: 'scry' | 'surveil';
  amount: number;
  initialCards: PlaytestCard[];
  onComplete: (topCards: PlaytestCard[], bottomOrGraveyardCards: PlaytestCard[]) => void;
  onClose: () => void;
}

export default function ScrySurveilModal({ type, amount, initialCards, onComplete, onClose }: ScrySurveilModalProps) {
  const { t } = useTranslation();
  const [topCards, setTopCards] = useState<PlaytestCard[]>(initialCards);
  const [otherCards, setOtherCards] = useState<PlaytestCard[]>([]);
  const dialogRef = useFocusTrap<HTMLDivElement>(true);
  useEscapeKey(onClose);

  const title = type === 'scry' ? t('playtest.scryAmount', { amount }) : t('playtest.surveilAmount', { amount });
  const otherZoneName = type === 'scry' ? t('playtest.bottomOfLibrary') : t('playtest.graveyard');

  const moveToOther = (cardId: string) => {
    const card = topCards.find((card) => card.playtestId === cardId);
    if (card) {
      setTopCards((prev) => prev.filter((card) => card.playtestId !== cardId));
      setOtherCards((prev) => [...prev, card]);
    }
  };

  const moveToTop = (cardId: string) => {
    const card = otherCards.find((card) => card.playtestId === cardId);
    if (card) {
      setOtherCards((prev) => prev.filter((card) => card.playtestId !== cardId));
      setTopCards((prev) => [...prev, card]);
    }
  };

  const moveLeft = (
    cardId: string,
    list: PlaytestCard[],
    setList: React.Dispatch<React.SetStateAction<PlaytestCard[]>>
  ) => {
    const idx = list.findIndex((card) => card.playtestId === cardId);
    if (idx > 0) {
      const newList = [...list];
      [newList[idx - 1], newList[idx]] = [newList[idx], newList[idx - 1]];
      setList(newList);
    }
  };

  const moveRight = (
    cardId: string,
    list: PlaytestCard[],
    setList: React.Dispatch<React.SetStateAction<PlaytestCard[]>>
  ) => {
    const idx = list.findIndex((card) => card.playtestId === cardId);
    if (idx < list.length - 1) {
      const newList = [...list];
      [newList[idx], newList[idx + 1]] = [newList[idx + 1], newList[idx]];
      setList(newList);
    }
  };

  return (
    <div className="modal-overlay" style={{ zIndex: 3000 }}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="scry-surveil-title"
        className="w-full max-w-5xl mx-4 bg-surface-1 rounded-2xl p-6 shadow-2xl border border-line flex flex-col max-h-[90vh] animate-fadeIn"
      >
        <div className="flex justify-between items-center mb-6">
          <h2 id="scry-surveil-title" className="modal-title">
            {title}
          </h2>
          <button onClick={onClose} aria-label={t('common.close')} className="modal-close-btn">
            <LuX className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-8 custom-scrollbar pr-2 pb-4">
          <div className="border-t border-gilt-line pt-4">
            <h3 className="mb-3 font-display text-lg text-accent">
              {t('playtest.topOfLibrary')}{' '}
              <span className="text-sm font-sans font-normal tracking-normal text-fg-muted">
                ({t('playtest.leftIsTop')})
              </span>
            </h3>
            <div className="flex flex-wrap gap-4 min-h-[13rem] items-center">
              {topCards.length === 0 && <p className="text-fg-muted w-full text-center">{t('playtest.noCards')}</p>}
              {topCards.map((card, i) => (
                <div key={card.playtestId} className="flex flex-col items-center gap-2 w-40">
                  <div className="flex gap-1 w-full justify-center">
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() => moveLeft(card.playtestId, topCards, setTopCards)}
                      aria-label={t('playtest.moveEarlier', { name: localizedCardName(card.card) })}
                      className="scry-step"
                    >
                      <LuArrowLeft aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={i === topCards.length - 1}
                      onClick={() => moveRight(card.playtestId, topCards, setTopCards)}
                      aria-label={t('playtest.moveLater', { name: localizedCardName(card.card) })}
                      className="scry-step"
                    >
                      <LuArrowRight aria-hidden="true" />
                    </button>
                  </div>
                  <img
                    src={card.card.image_uris?.normal || card.card.card_faces?.[0]?.image_uris?.normal || ''}
                    alt={localizedCardName(card.card)}
                    className="w-full rounded-[4.75%/3.4%] shadow-md"
                  />
                  <button
                    type="button"
                    onClick={() => moveToOther(card.playtestId)}
                    className="secondary-button w-full px-2 text-sm"
                  >
                    <LuArrowDown aria-hidden="true" /> {otherZoneName}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-gilt-line pt-4">
            <h3 className="mb-3 font-display text-lg text-accent">
              {otherZoneName}{' '}
              <span className="text-sm font-sans font-normal tracking-normal text-fg-muted">
                ({t('playtest.leftIsTop')})
              </span>
            </h3>
            <div className="flex flex-wrap gap-4 min-h-[13rem] items-center">
              {otherCards.length === 0 && <p className="text-fg-muted w-full text-center">{t('playtest.noCards')}</p>}
              {otherCards.map((card, i) => (
                <div key={card.playtestId} className="flex flex-col items-center gap-2 w-40">
                  <button
                    type="button"
                    onClick={() => moveToTop(card.playtestId)}
                    className="secondary-button w-full px-2 text-sm"
                  >
                    <LuArrowUp aria-hidden="true" /> {t('playtest.topOfLibrary')}
                  </button>
                  <img
                    src={card.card.image_uris?.normal || card.card.card_faces?.[0]?.image_uris?.normal || ''}
                    alt={localizedCardName(card.card)}
                    className="w-full rounded-[4.75%/3.4%] shadow-md"
                  />
                  <div className="flex gap-1 w-full justify-center">
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() => moveLeft(card.playtestId, otherCards, setOtherCards)}
                      aria-label={t('playtest.moveEarlier', { name: localizedCardName(card.card) })}
                      className="scry-step"
                    >
                      <LuArrowLeft aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={i === otherCards.length - 1}
                      onClick={() => moveRight(card.playtestId, otherCards, setOtherCards)}
                      aria-label={t('playtest.moveLater', { name: localizedCardName(card.card) })}
                      className="scry-step"
                    >
                      <LuArrowRight aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-line">
          <button type="button" onClick={onClose} className="secondary-button">
            {t('common.cancel')}
          </button>
          <button type="button" onClick={() => onComplete(topCards, otherCards)} className="primary-button">
            {t('common.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
