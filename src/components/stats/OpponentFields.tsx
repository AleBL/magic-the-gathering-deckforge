import { KeyboardEvent, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuPlus, LuX } from 'react-icons/lu';
import { SegmentedControl } from '../ui/SegmentedControl';

const MAX_OPPONENTS = 5;
const KNOWN_OFFERED = 5;

interface OpponentFieldsProps {
  readonly opponents: string[];
  /** Decks faced before, offered with one press. */
  readonly known: string[];
  readonly isOnPlay: boolean;
  readonly onChange: (opponents: string[]) => void;
  readonly onPlayChange: (isOnPlay: boolean) => void;
}

/** Who sat at the table, one or several, and who went first. */
export function OpponentFields({ opponents, known, isOnPlay, onChange, onPlayChange }: OpponentFieldsProps) {
  const { t } = useTranslation();
  const inputId = useId();
  const [draft, setDraft] = useState('');
  const isFull = opponents.length >= MAX_OPPONENTS;
  const offered = known.filter((name) => !opponents.includes(name)).slice(0, KNOWN_OFFERED);

  const add = (name: string) => {
    if (!name.trim() || isFull) return;
    onChange([...opponents, name.trim()]);
    setDraft('');
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      add(draft);
    }
    if (event.key === 'Backspace' && !draft) onChange(opponents.slice(0, -1));
  };

  return (
    <>
      <div className="match-field match-opponents">
        <label htmlFor={inputId}>
          {t('matchLog.against')}{' '}
          {opponents.length > 1 ? <em>{t('matchLog.tableOf', { seats: opponents.length + 1 })}</em> : null}
        </label>
        <div className="opponent-chips">
          {opponents.map((name, index) => (
            <span key={`${name}-${index}`} className="opponent-chip">
              {name}
              <button
                type="button"
                aria-label={t('matchLog.removeOpponent', { name })}
                onClick={() => onChange(opponents.filter((_, other) => other !== index))}
              >
                <LuX aria-hidden="true" />
              </button>
            </span>
          ))}
          {isFull ? null : (
            <input
              id={inputId}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onKeyDown}
              onBlur={() => add(draft)}
              placeholder={t(opponents.length ? 'matchLog.oneMoreOpponent' : 'matchLog.opponentPlaceholder')}
            />
          )}
        </div>
        {offered.length > 0 && !isFull ? (
          <div className="opponent-known">
            <span>{t('matchLog.alreadyFaced')}</span>
            {offered.map((name) => (
              <button key={name} type="button" onClick={() => add(name)}>
                <LuPlus aria-hidden="true" />
                {name}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div className="match-field">
        <span>{t('matchLog.whoStarted')}</span>
        <SegmentedControl
          ariaLabel={t('matchLog.whoStarted')}
          value={isOnPlay ? 'me' : 'them'}
          onChange={(value) => onPlayChange(value === 'me')}
          options={[
            { value: 'me', label: t('matchLog.iStarted') },
            { value: 'them', label: t(opponents.length > 1 ? 'matchLog.anotherPlayer' : 'matchLog.opponent') }
          ]}
        />
      </div>
    </>
  );
}
