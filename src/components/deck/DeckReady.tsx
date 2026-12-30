import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { DeckFormat } from '../../types/Deck';
import { DeckFormatType } from '../../types/enums';
import { formatLabelKey } from '../../utils/formatLabel';
import { Glyph } from '../icons';

const SHOWN_MS = 2600;

interface DeckReadyProps {
  /** A saved deck being read is already settled, and says nothing. */
  readonly isBuilding: boolean;
  readonly isValid: boolean;
  readonly format?: DeckFormat;
}

/** The wax seal stamped the moment a deck being built becomes legal in its format. */
export function DeckReady({ isBuilding, isValid, format = DeckFormatType.FREEFORM }: DeckReadyProps) {
  const { t } = useTranslation();
  const [wasValid, setWasValid] = useState(isValid);
  const [isShown, setIsShown] = useState(false);

  if (isValid !== wasValid) {
    setWasValid(isValid);
    setIsShown(isBuilding && isValid && format !== DeckFormatType.FREEFORM);
  }

  useEffect(() => {
    if (!isShown) return;
    const timer = setTimeout(() => setIsShown(false), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [isShown]);

  if (!isShown) return null;
  return createPortal(
    <div className="deck-ready" role="status">
      <span className="deck-ready-seal" aria-hidden="true">
        <Glyph name="grimoire" fill="currentColor" />
      </span>
      <p>
        <b>{t('deck.ready')}</b>
        <span>{t('validation.validFor', { format: t(formatLabelKey(format)) })}</span>
      </p>
    </div>,
    document.body
  );
}
