import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuPlus, LuX } from 'react-icons/lu';
import { Deck } from '../../types/Deck';
import { normalizeTags } from '../../utils/deckTags';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';

interface DeckTagsDialogProps {
  deck: Deck | null;
  /** Tags already used elsewhere in the library, offered with one click. */
  suggestions: string[];
  onSave: (deck: Deck, tags: string[]) => void;
  onClose: () => void;
}

/** Edits a deck's tags as chips: typed one at a time or picked from the library's own. */
function DeckTagsDialog({ deck, suggestions, onSave, onClose }: DeckTagsDialogProps) {
  const { t } = useTranslation();
  const isOpen = deck !== null;
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen);
  useEscapeKey(onClose, isOpen);
  const [current, setCurrent] = useState<string[]>([]);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    setCurrent(deck?.tags ?? []);
    setDraft('');
  }, [deck]);

  if (!deck) return null;

  const add = (text: string) => setCurrent(normalizeTags([...current, text].join(',')));
  const commit = (text: string) => {
    add(text);
    setDraft('');
  };
  const offered = suggestions.filter((tag) => !current.some((own) => own.toLowerCase() === tag.toLowerCase()));

  return (
    <div className="modal-overlay animate-fadeIn" role="presentation">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="deck-tags-title"
        className="modal-container w-full max-w-md"
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSave(deck, normalizeTags([...current, draft].join(',')));
          }}
          className="flex flex-col gap-3"
        >
          <h3 id="deck-tags-title" className="modal-title">
            {t('deckTags.title', { name: deck.name })}
          </h3>
          <label htmlFor="deck-tags-input" className="text-sm text-fg-secondary">
            {t('deckTags.add')}
          </label>
          <div className="tag-field">
            {current.map((tag) => (
              <button
                key={tag}
                type="button"
                className="tag-chip"
                aria-label={t('deckTags.remove', { tag })}
                onClick={() => setCurrent(current.filter((own) => own !== tag))}
              >
                {tag}
                <LuX aria-hidden="true" />
              </button>
            ))}
            <input
              id="deck-tags-input"
              value={draft}
              aria-describedby="deck-tags-hint"
              placeholder={current.length === 0 ? t('deckTags.placeholder') : undefined}
              onChange={(event) =>
                event.target.value.includes(',') ? commit(event.target.value) : setDraft(event.target.value)
              }
              onKeyDown={(event) => {
                if (event.key === 'Enter' && draft.trim()) {
                  event.preventDefault();
                  commit(draft);
                } else if (event.key === 'Backspace' && draft === '') setCurrent(current.slice(0, -1));
              }}
            />
          </div>
          <p id="deck-tags-hint" className="text-sm text-fg-muted">
            {t('deckTags.addHint')}
          </p>
          {offered.length > 0 ? (
            <div>
              <p className="mb-1.5 text-sm text-fg-secondary">{t('deckTags.used')}</p>
              <div className="flex flex-wrap gap-2">
                {offered.slice(0, 12).map((tag) => (
                  <button key={tag} type="button" onClick={() => add(tag)} className="tag-chip" data-offered>
                    <LuPlus aria-hidden="true" />
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <div className="mt-2 flex justify-end gap-2">
            <button type="button" className="ghost-button" onClick={onClose}>
              {t('common.cancel')}
            </button>
            <button type="submit" className="primary-button">
              {t('deckTags.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default DeckTagsDialog;
