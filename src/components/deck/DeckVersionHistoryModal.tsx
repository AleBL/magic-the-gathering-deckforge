import { FormEvent, Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { LuChevronDown, LuX } from 'react-icons/lu';
import { SaveIcon, ScrollIcon, TrashIcon, UndoIcon } from '../icons';
import { Deck, DeckVersion } from '../../types/Deck';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { deleteDeckVersion, listDeckVersions, saveNamedVersion } from '../../services/deckVersionService';
import { diffDeckVersions, DeckVersionChange, DeckVersionChangeType } from '../../utils/deckVersionDiff';
import { formatMoment } from '../../utils/numberFormat';
import { formatLabelKey } from '../../utils/formatLabel';
import { DeckZone } from '../../types/enums';

interface DeckVersionHistoryModalProps {
  deck: Deck;
  onRestore: (version: DeckVersion) => void;
  onClose: () => void;
}

const CHANGE_LABEL_KEY: Record<DeckVersionChangeType, string> = {
  added: 'deck.changeAdded',
  removed: 'deck.changeRemoved',
  increased: 'deck.changeIncreased',
  decreased: 'deck.changeDecreased',
  printing: 'deck.changePrinting',
  moved: 'deck.changeMoved',
  format: 'deck.changeFormat',
  commander: 'deck.changeCommander',
  renamed: 'deck.changeRenamed'
};

const ZONE_LABEL_KEY: Record<DeckZone, string> = {
  main: 'deck.printFilters.main',
  sideboard: 'deck.printFilters.sideboard',
  maybeboard: 'deck.printFilters.maybeboard',
  tokens: 'tokens.tokensTab'
};

const CHANGE_TONE: Record<DeckVersionChangeType, string> = {
  added: 'text-success',
  removed: 'text-danger',
  increased: 'text-success',
  decreased: 'text-warning',
  printing: 'text-accent',
  moved: 'text-accent',
  format: 'text-fg-secondary',
  commander: 'text-accent',
  renamed: 'text-fg-secondary'
};

/** Human-readable right-hand detail for a change (counts, printings, names). */
function changeDetail(change: DeckVersionChange, t: TFunction): string {
  if (change.type === 'added') return `+${change.to}×`;
  if (change.type === 'removed') return `−${change.from}×`;
  if (change.type === 'increased' || change.type === 'decreased') return `${change.from}× → ${change.to}×`;
  if (change.type === 'renamed') return `${change.from} → ${change.to}`;
  if (change.type === 'printing') return `${change.from} → ${change.to}`.replace(/\|/g, ' ').toUpperCase();
  if (change.type === 'moved')
    return `${t(ZONE_LABEL_KEY[change.from as DeckZone])} → ${t(ZONE_LABEL_KEY[change.to as DeckZone])}`;
  if (change.type === 'format')
    return `${t(formatLabelKey(String(change.from)))} → ${t(formatLabelKey(String(change.to)))}`;
  return '';
}

const NAMES_SHOWN = 3;

/** How many copies came in (positive) or went out in a change; zero for the other kinds. */
const copiesMoved = (change: DeckVersionChange) => {
  if (change.type === 'added') return Number(change.to);
  if (change.type === 'removed') return -Number(change.from);
  if (change.type === 'increased' || change.type === 'decreased') return Number(change.to) - Number(change.from);
  return 0;
};

/** What a version changed, in words, before anything is opened. */
function VersionSummary({ changes }: { readonly changes: DeckVersionChange[] | null }) {
  const { t } = useTranslation();
  if (changes === null) return <span className="block text-sm text-fg-muted">{t('deck.versionFirst')}</span>;
  if (changes.length === 0) return <span className="block text-sm text-fg-muted">{t('deck.versionNoChanges')}</span>;
  const moved = changes.map((change) => ({ name: change.name, copies: copiesMoved(change) }));
  const sides = [
    { sign: '+', tone: 'text-success', list: moved.filter(({ copies }) => copies > 0) },
    { sign: '−', tone: 'text-danger', list: moved.filter(({ copies }) => copies < 0) }
  ].filter(({ list }) => list.length > 0);
  // Copies moved between zones, a new printing or name: no card came or went, so the kinds are named.
  if (sides.length === 0) {
    const kinds = [...new Set(changes.map((change) => t(CHANGE_LABEL_KEY[change.type])))];
    return <span className="block text-sm text-fg-muted">{kinds.join(', ')}</span>;
  }

  return (
    <span className="version-summary">
      {sides.map(({ sign, tone, list }) => (
        <span key={sign}>
          {list.slice(0, NAMES_SHOWN).map(({ name, copies }, index) => (
            <Fragment key={name}>
              {index > 0 ? ', ' : ''}
              <b className={tone}>
                {sign}
                {Math.abs(copies)}
              </b>{' '}
              {name}
            </Fragment>
          ))}
          {list.length > NAMES_SHOWN ? ` ${t('deck.versionSummaryMore', { count: list.length - NAMES_SHOWN })}` : ''}
        </span>
      ))}
    </span>
  );
}

/** Lists a deck's automatic snapshots with a per-snapshot change summary. */
export default function DeckVersionHistoryModal({ deck, onRestore, onClose }: DeckVersionHistoryModalProps) {
  const { t } = useTranslation();
  const dialogRef = useFocusTrap<HTMLDivElement>(true);
  useEscapeKey(onClose);

  const [versions, setVersions] = useState<DeckVersion[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);

  const refresh = useCallback(() => {
    listDeckVersions(deck.id).then(setVersions);
  }, [deck.id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Versions come newest-first, so a snapshot's "previous" is the next entry.
  const changesByVersion = useMemo(() => {
    const map = new Map<string, DeckVersionChange[] | null>();
    versions.forEach((version, index) => {
      const previous = versions[index + 1];
      map.set(version.id, previous ? diffDeckVersions(previous, version) : null);
    });
    return map;
  }, [versions]);

  const [label, setLabel] = useState('');
  const [isUnchanged, setIsUnchanged] = useState(false);
  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    const isSaved = await saveNamedVersion(deck, label.trim());
    setIsUnchanged(!isSaved);
    if (isSaved) setLabel('');
    refresh();
  };

  const handleDelete = async (id: string) => {
    await deleteDeckVersion(id);
    refresh();
  };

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
        aria-labelledby="deck-history-title"
        className="modal-container sm:max-w-2xl w-full max-h-[85vh] overflow-y-auto animate-fadeIn"
      >
        <div className="flex items-center justify-between mb-1">
          <h3 id="deck-history-title" className="modal-title">
            <ScrollIcon aria-hidden="true" />
            {t('deck.versionHistory')}
          </h3>
          <button type="button" onClick={onClose} className="modal-close-btn" aria-label={t('common.close')}>
            <LuX />
          </button>
        </div>
        <form className="version-form" onSubmit={handleSave}>
          <label htmlFor="version-label">{t('deck.versionLabel')}</label>
          <div className="version-form-row">
            <input
              id="version-label"
              value={label}
              maxLength={60}
              onChange={(event) => {
                setLabel(event.target.value);
                setIsUnchanged(false);
              }}
              placeholder={t('deck.versionLabelExample')}
            />
            <button type="submit" className="primary-button shrink-0">
              <SaveIcon aria-hidden="true" />
              {t('deck.saveVersion')}
            </button>
          </div>
          <p role="status">{t(isUnchanged ? 'deck.versionUnchanged' : 'deck.versionNamedHint')}</p>
        </form>

        {versions.length === 0 ? (
          <p className="text-sm text-fg-muted text-center py-6">{t('deck.noVersions')}</p>
        ) : (
          <ul className="space-y-2">
            {versions.map((version) => {
              const changes = changesByVersion.get(version.id) ?? null;
              const isOpen = expanded === version.id;

              return (
                <li key={version.id} className="rounded-lg bg-surface-1 border border-line">
                  <div className="flex items-center justify-between gap-2 p-2.5 max-sm:flex-wrap">
                    <div className="min-w-0 max-sm:w-full">
                      <span className="block text-base font-semibold text-fg truncate">
                        {version.label ?? formatMoment(version.createdAt)}
                      </span>
                      <span className="block text-sm text-fg-muted">
                        {version.label ? `${formatMoment(version.createdAt)} · ` : ''}
                        {t('deck.versionCards', { n: version.cards.length })}
                      </span>
                      <VersionSummary changes={changes} />
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : version.id)}
                        aria-expanded={isOpen}
                        className="min-h-11 sm:min-h-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-fg-secondary hover:bg-surface-2 text-xs font-semibold transition cursor-pointer"
                      >
                        {t('deck.versionChanges')}
                        <LuChevronDown className={`text-xs transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRestore(version)}
                        className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-accent-soft hover:bg-accent-soft text-accent text-xs font-semibold transition cursor-pointer"
                      >
                        <UndoIcon className="text-xs" />
                        {t('deck.restoreVersion')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(version.id)}
                        aria-label={t('deck.deleteVersion')}
                        className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 flex items-center justify-center p-2 rounded-lg text-fg-muted hover:text-danger hover:bg-danger-soft transition cursor-pointer"
                      >
                        <TrashIcon className="text-xs" />
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="border-t border-line p-2.5">
                      {changes === null ? (
                        <p className="text-xs text-fg-muted">{t('deck.versionFirst')}</p>
                      ) : changes.length === 0 ? (
                        <p className="text-xs text-fg-muted">{t('deck.versionNoChanges')}</p>
                      ) : (
                        <ul className="space-y-1 max-h-56 overflow-y-auto pr-1">
                          {changes.map((change, index) => (
                            <li
                              key={`${change.type}-${change.name}-${index}`}
                              className="flex items-center justify-between gap-2 text-xs"
                            >
                              <span className="truncate">
                                <span className={`font-semibold ${CHANGE_TONE[change.type]}`}>
                                  {t(CHANGE_LABEL_KEY[change.type])}
                                </span>
                                <span className="text-fg-secondary">: {change.name}</span>
                              </span>
                              <span className="tabular-nums text-fg-muted shrink-0">{changeDetail(change, t)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
