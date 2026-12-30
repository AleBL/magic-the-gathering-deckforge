import React, { Fragment, useState, useMemo, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { APP_EVENTS, emitAppEvent } from '../../constants/appEvents';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { LuPlus } from 'react-icons/lu';
import {
  CopyPlusIcon,
  FlaskIcon,
  GlobeIcon,
  GrimoireIcon,
  KeyboardIcon,
  MoonIcon,
  PencilIcon,
  SaveIcon,
  ScalesIcon,
  ScrollIcon,
  SearchIcon,
  ShelfIcon,
  SunIcon,
  SwordsIcon
} from '../icons';
import { dispatchPendingAction } from '../../hooks/usePendingAction';
import { coverStyle, deckCloth, resolveDeckCoverArt } from '../../utils/deckCover';
import { plainText } from '../../utils/plainText';
import { db } from '../../db/database';
import { useDeckStore } from '../../store/useDeckStore';
import { SUPPORTED_LANGUAGES } from '../../constants';
import { AppTab } from '../../types';
import { useMountTransition } from '../../hooks/useMountTransition';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';

interface Command {
  id: string;
  /** The heading it is listed under. */
  group: string;
  /** A quiet fact at the end of the row. */
  note?: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  keywords: string;
  run: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  setActiveTab: (tab: AppTab) => void;
  isDarkMode: boolean;
  setIsDarkMode: React.Dispatch<React.SetStateAction<boolean>>;
  onShowShortcuts: () => void;
}

const LANGUAGE_LABELS: Record<string, string> = { en: 'English', pt: 'Português', es: 'Español' };

/** Fuzzy-ish command launcher opened with Ctrl/Cmd+K. */
export default function CommandPalette({
  isOpen,
  onClose,
  setActiveTab,
  isDarkMode,
  setIsDarkMode,
  onShowShortcuts
}: CommandPaletteProps) {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const setPendingOpenDeckId = useDeckStore((state) => state.setPendingOpenDeckId);
  const setPendingSearchQuery = useDeckStore((state) => state.setPendingSearchQuery);
  // Names only, read while the palette is open: decks are found by name, never by their cards.
  const deckNames = useLiveQuery(
    async () =>
      isOpen
        ? (await db.decks.toArray()).map((deck) => ({
            id: deck.id,
            name: deck.name,
            createdAt: deck.createdAt,
            count: deck.cards.length,
            cover: (
              <span className="palette-cover" data-cloth={deckCloth(deck.cards)}>
                {resolveDeckCoverArt(deck) ? (
                  <img src={resolveDeckCoverArt(deck)} alt="" style={coverStyle(deck)} />
                ) : null}
              </span>
            )
          }))
        : [],
    [isOpen]
  );
  const openDeck = useDeckStore((state) => state.selectedDeckSummary);

  const run = (action: () => void) => {
    action();
    onClose();
  };

  const commands = useMemo<Command[]>(() => {
    const base: Command[] = [
      {
        id: 'search',
        group: t('commandPalette.groupGo'),
        label: t('commandPalette.goToSearch'),
        icon: <SearchIcon />,
        keywords: 'search buscar cards cartas find',
        run: () => {
          setActiveTab('search');
          dispatchPendingAction('focus-search');
        }
      },
      {
        id: 'decks',
        group: t('commandPalette.groupGo'),
        label: t('commandPalette.goToDecks'),
        icon: <GrimoireIcon />,
        keywords: 'deck decks mazo manager',
        run: () => setActiveTab('deck')
      },
      {
        id: 'collection',
        group: t('commandPalette.groupGo'),
        label: t('commandPalette.goToCollection'),
        icon: <ShelfIcon />,
        keywords: 'collection coleccion coleção owned wishlist have',
        run: () => setActiveTab('collection')
      },
      {
        id: 'save',
        group: t('commandPalette.groupMake'),
        label: t('commandPalette.saveDeck'),
        hint: 'Ctrl+S',
        icon: <SaveIcon />,
        keywords: 'save salvar guardar deck version versão versión history',
        run: () => {
          setActiveTab('deck');
          dispatchPendingAction('save-deck');
        }
      },
      {
        id: 'new-deck',
        group: t('commandPalette.groupMake'),
        label: t('deck.newDeck'),
        icon: <LuPlus />,
        keywords: 'new novo nuevo deck mazo create criar crear',
        run: () => {
          setActiveTab('deck');
          dispatchPendingAction('new-deck');
        }
      },
      {
        id: 'playtest',
        group: t('commandPalette.groupMake'),
        label: t('commandPalette.playtest'),
        icon: <FlaskIcon />,
        keywords: 'playtest simular test jugar jogar',
        run: () => {
          setActiveTab('deck');
          dispatchPendingAction('playtest-deck');
        }
      },
      {
        id: 'theme',
        group: t('commandPalette.groupSettings'),
        label: isDarkMode ? t('commandPalette.lightMode') : t('commandPalette.darkMode'),
        icon: isDarkMode ? <SunIcon /> : <MoonIcon />,
        keywords: 'theme tema dark light claro escuro modo',
        run: () => setIsDarkMode((prev) => !prev)
      },
      {
        id: 'life-counter',
        group: t('commandPalette.groupGo'),
        label: t('lifeCounter.title'),
        icon: <SwordsIcon />,
        keywords: 'life counter vida contador table mesa poison veneno commander',
        run: () => emitAppEvent(APP_EVENTS.openLifeCounter)
      },
      {
        id: 'shortcuts',
        group: t('commandPalette.groupSettings'),
        label: t('commandPalette.shortcuts'),
        hint: '?',
        icon: <KeyboardIcon />,
        keywords: 'shortcuts atalhos atajos keyboard teclado help',
        run: onShowShortcuts
      }
    ];

    // An action, not a state: "Idioma: English" read as the language in use. The one in use is
    // left out.
    const languageCommands: Command[] = SUPPORTED_LANGUAGES.filter((lng) => !i18n.language?.startsWith(lng)).map(
      (lng) => ({
        id: `lang-${lng}`,
        group: t('commandPalette.groupSettings'),
        label: t('commandPalette.switchLanguage', { language: LANGUAGE_LABELS[lng] ?? lng }),
        icon: <GlobeIcon />,
        keywords: `language idioma ${lng} ${LANGUAGE_LABELS[lng] ?? ''}`,
        run: () => i18n.changeLanguage(lng)
      })
    );

    // In the order of their headings: go, do, settings.
    const order = [t('commandPalette.groupGo'), t('commandPalette.groupMake'), t('commandPalette.groupSettings')];
    return [...base, ...languageCommands].sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
  }, [t, i18n, isDarkMode, setActiveTab, setIsDarkMode, onShowShortcuts]);

  const deckCommands = useMemo<Command[]>(() => {
    // The open deck's own actions, first: they are what Ctrl+K is opened for while it is on screen.
    return openDeck
      ? (
          [
            ['edit-selected-deck', t('commandPalette.editDeck', { name: openDeck.name }), <PencilIcon key="i" />],
            ['duplicate-selected-deck', t('deck.duplicateDeck'), <CopyPlusIcon key="i" />],
            ['compare-selected-deck', t('deckCompare.compareWith'), <ScalesIcon key="i" />],
            ['open-history', t('deck.versionHistory'), <ScrollIcon key="i" />]
          ] as const
        ).map(([action, label, icon]) => ({
          id: `deck-action-${action}`,
          group: t('commandPalette.groupOpenDeck'),
          label,
          icon,
          keywords: `${openDeck.name} ${action.replace(/-/g, ' ')}`,
          run: () => {
            setActiveTab('deck');
            dispatchPendingAction(action);
          }
        }))
      : [];
  }, [openDeck, setActiveTab, t]);

  // With nothing typed, the latest decks lead: reopening one is the commonest reason to come here.
  const recentDecks = useMemo<Command[]>(
    () =>
      [...(deckNames ?? [])]
        .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
        .filter((deck) => deck.id !== openDeck?.id)
        .slice(0, 3)
        .map((deck) => ({
          id: `recent-${deck.id}`,
          group: t('commandPalette.groupRecent'),
          label: deck.name,
          icon: deck.cover,
          note: t('commandPalette.deckMeta', { count: deck.count }),
          keywords: deck.name,
          run: () => {
            setActiveTab('deck');
            setPendingOpenDeckId(deck.id);
          }
        })),
    [deckNames, openDeck, setActiveTab, setPendingOpenDeckId, t]
  );

  // Beyond its commands the palette finds a saved deck by name and hands anything typed to card
  // search, so it is one place to go for all three instead of only for commands.
  const filtered = useMemo(() => {
    const raw = query.trim();
    const q = plainText(raw);
    if (!q) return [...deckCommands, ...recentDecks, ...commands];
    const matchingCommands = [...deckCommands, ...commands].filter((c) =>
      plainText(`${c.label} ${c.keywords}`).includes(q)
    );
    const matchingDecks: Command[] = (deckNames ?? [])
      .filter((deck) => plainText(deck.name).includes(q))
      .slice(0, 6)
      .map((deck) => ({
        id: `deck-${deck.id}`,
        group: t('commandPalette.groupDecks'),
        label: deck.name,
        icon: deck.cover,
        note: t('commandPalette.deckMeta', { count: deck.count }),
        keywords: deck.name,
        run: () => {
          setActiveTab('deck');
          setPendingOpenDeckId(deck.id);
        }
      }));
    const searchCards: Command = {
      id: 'search-cards-for',
      group: t('commandPalette.groupSearch'),
      label: t('commandPalette.searchCardsFor', { query: raw }),
      icon: <SearchIcon />,
      keywords: raw,
      run: () => {
        setActiveTab('search');
        setPendingSearchQuery(raw);
      }
    };
    return [...matchingCommands, ...matchingDecks, searchCards];
  }, [
    commands,
    deckCommands,
    recentDecks,
    deckNames,
    query,
    setActiveTab,
    setPendingOpenDeckId,
    setPendingSearchQuery,
    t
  ]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const { shouldRender, isClosing } = useMountTransition(isOpen);
  const dialogRef = useFocusTrap<HTMLDivElement>(shouldRender);
  useEscapeKey(onClose, shouldRender);

  if (!shouldRender) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const command = filtered[selectedIndex];
      if (command) run(command.run);
    }
  };

  return createPortal(
    // Backdrop click is a mouse-only convenience; Escape provides the keyboard-equivalent action.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
    <div
      className={`fixed inset-0 z-[var(--z-toast)] flex items-start justify-center pt-[15vh] px-4 bg-gray-950/60 ${isClosing ? 'motion-overlay-closing' : 'animate-fadeIn'}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Arrow-key navigation over the command list within this already keyboard-accessible dialog. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('commandPalette.title')}
        className={`w-full max-w-lg bg-surface-1 border border-gilt-line rounded-2xl shadow-2xl overflow-hidden ${isClosing ? 'motion-dialog-closing' : 'animate-dropdownEnter'}`}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-line">
          <SearchIcon className="text-fg-muted shrink-0 text-sm" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('commandPalette.placeholder')}
            className="flex-1 bg-transparent text-sm text-fg placeholder:text-fg-muted focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent/50"
          />
          <kbd className="text-xs font-mono font-semibold text-fg-muted bg-surface-2 border border-line rounded px-1.5 py-0.5">
            ESC
          </kbd>
        </div>

        <div className="max-h-[50vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="text-sm text-fg-muted text-center py-8">{t('commandPalette.noResults')}</p>
          ) : (
            filtered.map((command, index) => (
              <Fragment key={command.id}>
                {command.group !== filtered[index - 1]?.group ? <p className="palette-group">{command.group}</p> : null}
                <button
                  type="button"
                  onMouseEnter={() => setSelectedIndex(index)}
                  onClick={() => run(command.run)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                    // The keyboard's cursor: a slip of parchment raised on a gilt thread.
                    index === selectedIndex ? 'palette-cursor text-fg' : 'text-fg-secondary hover:bg-surface-2 '
                  }`}
                >
                  <span className="text-sm shrink-0 opacity-80">{command.icon}</span>
                  <span className="flex-1 text-sm font-medium">{command.label}</span>
                  {command.note ? <span className="text-sm text-fg-muted">{command.note}</span> : null}
                  {command.hint && (
                    <kbd className="text-xs font-mono font-semibold text-fg-muted bg-surface-2 border border-line rounded px-1.5 py-0.5">
                      {command.hint}
                    </kbd>
                  )}
                </button>
              </Fragment>
            ))
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
