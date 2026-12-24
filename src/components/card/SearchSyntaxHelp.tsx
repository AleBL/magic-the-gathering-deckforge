import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCircleHelp } from 'react-icons/lu';
import { useEscapeKey } from '../../hooks/useEscapeKey';

/** The Scryfall terms people use most, each with what it finds; a click puts it in the box. */
const EXAMPLES = [
  { query: 't:dragon', key: 'syntaxType' },
  { query: 'c:rw', key: 'syntaxColor' },
  { query: 'cmc<=3', key: 'syntaxManaValue' },
  { query: 'o:"draw a card"', key: 'syntaxText' },
  { query: 'e:mh3', key: 'syntaxSet' },
  { query: 'r:mythic', key: 'syntaxRarity' },
  { query: 'f:commander', key: 'syntaxFormat' },
  { query: 'usd<=1', key: 'syntaxPrice' }
] as const;

interface SearchSyntaxHelpProps {
  onPick: (query: string) => void;
}

/**
 * How to search: the box understands Scryfall's syntax, and nothing in the app said so. A help
 * mark beside the field opens the common terms; picking one fills the field.
 */
export function SearchSyntaxHelp({ onPick }: SearchSyntaxHelpProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  useEscapeKey(() => setIsOpen(false), isOpen);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [isOpen]);

  return (
    <div ref={rootRef} className="search-syntax">
      <button
        type="button"
        className="search-syntax-button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-label={t('search.syntaxTitle')}
        title={t('search.syntaxTitle')}
        onClick={() => setIsOpen((open) => !open)}
      >
        <LuCircleHelp aria-hidden="true" />
      </button>
      {isOpen ? (
        <div id={panelId} className="search-syntax-panel" role="region" aria-label={t('search.syntaxTitle')}>
          <p className="search-syntax-title">{t('search.syntaxTitle')}</p>
          <dl>
            {EXAMPLES.map(({ query, key }) => (
              <div key={query} className="search-syntax-row">
                <dt>
                  <button
                    type="button"
                    onClick={() => {
                      onPick(query);
                      setIsOpen(false);
                    }}
                  >
                    {query}
                  </button>
                </dt>
                <dd>{t(`search.${key}`)}</dd>
              </div>
            ))}
          </dl>
          <p className="search-syntax-note">{t('search.syntaxNote')}</p>
        </div>
      ) : null}
    </div>
  );
}
