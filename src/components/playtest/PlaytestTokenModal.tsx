import { localizedCardName } from '../../utils/cardFaces';
import { ReactNode, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuPlus, LuX } from 'react-icons/lu';
import { PaletteIcon, SearchIcon, WaitingIcon } from '../icons';
import { getCardImageUrl } from '../../utils/deckGrouping';
import { Card } from '../../types/Card';
import { RelatedToken } from '../../hooks/useCardRelatedTokens';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { buildPresetTokenCard } from '../../hooks/tokens/presetTokenCard';
import { useTokenPresets } from '../../hooks/tokens/useTokenPresets';
import { useTokenSearch } from '../../hooks/tokens/useTokenSearch';

interface PlaytestTokenModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectToken: (tokenCard: Card) => void;
  deckRelatedTokens?: RelatedToken[];
}

function TokenSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h4 className="rule-heading mb-3 font-display">{title}</h4>
      <div className="token-tiles">{children}</div>
    </section>
  );
}

/** One token as one button: a press puts it on the table. */
function TokenTile({ token, note, onSelect }: { token: Card; note?: string; onSelect: (token: Card) => void }) {
  const imageUrl = getCardImageUrl(token);
  const [isMissing, setIsMissing] = useState(false);
  const name = localizedCardName(token);
  return (
    <button type="button" className="token-tile" onClick={() => onSelect(token)}>
      {imageUrl && !isMissing ? (
        <img src={imageUrl} alt="" loading="lazy" onError={() => setIsMissing(true)} />
      ) : (
        <span className="token-tile-blank">
          <PaletteIcon aria-hidden="true" />
        </span>
      )}
      <span className="token-tile-name">{name}</span>
      {note ? <span className="token-tile-note">{note}</span> : null}
    </button>
  );
}

/** Tokens the deck does not make by itself: the common ones, and any other by name. */
function CommonTokens({ onSelectToken }: { onSelectToken: (token: Card) => void }) {
  const { t } = useTranslation();
  const presets = useTokenPresets();
  const search = useTokenSearch(([added]) => onSelectToken(added.tokenCard));

  return (
    <>
      <form onSubmit={search.handleSearchTokens} className="flex gap-2">
        <input
          type="search"
          value={search.searchTerm}
          onChange={(event) => search.setSearchTerm(event.target.value)}
          placeholder={t('tokens.searchTokenPlaceholder')}
          aria-label={t('tokens.searchTokensTitle')}
          className="h-11 min-w-0 flex-1 rounded-lg border border-line-strong bg-surface-0 px-3 text-base text-fg"
        />
        <button type="submit" className="secondary-button" disabled={search.isSearching || !search.searchTerm.trim()}>
          {search.isSearching ? <WaitingIcon aria-hidden="true" /> : <SearchIcon aria-hidden="true" />}
          {t('search.searchButton')}
        </button>
      </form>
      {search.searchError ? (
        <p className="text-sm text-danger" role="alert">
          {search.searchError}
        </p>
      ) : null}
      {search.searchResults.length > 0 ? (
        <TokenSection title={t('tokens.searchResults')}>
          {search.searchResults.map((token) => (
            <TokenTile key={token.id} token={token} onSelect={(chosen) => void search.handleConfirmAddToken(chosen)} />
          ))}
        </TokenSection>
      ) : (
        <TokenSection title={t('tokens.quickPresets')}>
          {presets.map((preset) => (
            <TokenTile
              key={preset.id}
              token={buildPresetTokenCard(preset, t(`tokens.${preset.localeKey}`))}
              onSelect={onSelectToken}
            />
          ))}
        </TokenSection>
      )}
    </>
  );
}

export function PlaytestTokenModal({
  isOpen,
  onClose,
  onSelectToken,
  deckRelatedTokens = []
}: PlaytestTokenModalProps) {
  const { t } = useTranslation();
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen);
  useEscapeKey(onClose, isOpen);

  const uniqueDeckTokens = useMemo(() => {
    const seen = new Set<string>();
    const result: RelatedToken[] = [];
    for (const token of deckRelatedTokens) {
      const powerVal = token.tokenCard.power || '';
      const toughnessVal = token.tokenCard.toughness || '';
      const colorVal = (token.tokenCard.colors || []).join(',');
      const oracleVal = token.tokenCard.oracle_text || '';
      const typeVal = token.tokenCard.type_line || '';
      const key = `${token.tokenCard.name}|${powerVal}|${toughnessVal}|${colorVal}|${oracleVal}|${typeVal}`;
      if (!seen.has(key)) {
        seen.add(key);
        result.push(token);
      }
    }
    return result;
  }, [deckRelatedTokens]);

  if (!isOpen) return null;

  return (
    // Backdrop click is a mouse-only convenience; Escape and the close button provide the keyboard-equivalent action.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="playtest-token-modal-title"
        className="modal-content"
      >
        {/* Header */}
        <div className="modal-header">
          <h3 id="playtest-token-modal-title" className="modal-title">
            <LuPlus aria-hidden="true" />
            {t('tokens.tokenPool')}
          </h3>
          <button onClick={onClose} className="modal-close-btn" aria-label={t('common.close')}>
            <LuX />
          </button>
        </div>

        {/* Body */}
        <div className="modal-body">
          {uniqueDeckTokens.length > 0 ? (
            <TokenSection title={t('tokens.deckRelatedTokens')}>
              {uniqueDeckTokens.map(({ tokenCard, generatorCardName }) => (
                <TokenTile
                  key={tokenCard.id}
                  token={tokenCard}
                  note={`${t('common.generatedBy')}: ${generatorCardName}`}
                  onSelect={onSelectToken}
                />
              ))}
            </TokenSection>
          ) : null}
          <CommonTokens onSelectToken={onSelectToken} />
        </div>
      </div>
    </div>
  );
}
