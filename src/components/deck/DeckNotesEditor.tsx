import { useCallback, useEffect, useRef, useState, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuBold, LuHeading, LuItalic, LuList } from 'react-icons/lu';
import { SegmentedControl } from '../ui/SegmentedControl';

/** What each button writes: marks round the words chosen, or a sign at the start of their lines. */
const MARKS = [
  { id: 'bold', icon: LuBold, around: '**' },
  { id: 'italic', icon: LuItalic, around: '*' },
  { id: 'title', icon: LuHeading, before: '# ' },
  { id: 'list', icon: LuList, before: '- ' }
] as const;
type Mark = (typeof MARKS)[number];

interface DeckNotesEditorProps {
  initialNotes: string;
  onSave: (notes: string) => void;
  /** How long the typing rests before it is saved; 0 where whoever receives it already waits. */
  saveDelay?: number;
}

// Markdown -> ReactNode Renderer (NO dangerouslySetInnerHTML - zero XSS risk)

/** Renders a line of text supporting **bold** and *italic*. */
function renderInline(text: string): ReactNode[] {
  const result: ReactNode[] = [];
  // Split preserving delimiters to reprocess
  const boldParts = text.split(/(\*\*[^*]+\*\*)/g);

  boldParts.forEach((part, bi) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      const inner = part.slice(2, -2);
      result.push(<strong key={`b${bi}`}>{inner}</strong>);
    } else {
      // Inside non-bold parts, process simple italics
      const italicParts = part.split(/(\*[^*]+\*)/g);
      italicParts.forEach((ip, ii) => {
        if (ip.startsWith('*') && ip.endsWith('*')) {
          result.push(<em key={`i${bi}-${ii}`}>{ip.slice(1, -1)}</em>);
        } else {
          result.push(ip);
        }
      });
    }
  });

  return result;
}

/** Converts markdown string to ReactNode[] without injecting raw HTML. */
function parseMarkdownToJSX(md: string): ReactNode[] {
  if (!md.trim()) return [];

  const lines = md.split('\n');
  const nodes: ReactNode[] = [];
  let key = 0;

  lines.forEach((line) => {
    const k = key++;

    if (line.startsWith('### ')) {
      nodes.push(
        <h4 key={k} className="text-xs font-semibold text-accent mt-4 mb-2 select-none">
          {line.slice(4)}
        </h4>
      );
    } else if (line.startsWith('## ')) {
      nodes.push(
        <h3 key={k} className="text-sm font-semibold text-accent mt-5 mb-2 border-b border-line/80 pb-1 select-none">
          {line.slice(3)}
        </h3>
      );
    } else if (line.startsWith('# ')) {
      nodes.push(
        <h2 key={k} className="text-base font-semibold text-fg mt-6 mb-3 border-b border-line-strong pb-2 select-none">
          {line.slice(2)}
        </h2>
      );
    } else if (/^\s*-\s/.test(line)) {
      nodes.push(
        <li key={k} className="ml-4 list-disc text-fg-secondary my-1 font-medium">
          {renderInline(line.replace(/^\s*-\s/, ''))}
        </li>
      );
    } else if (line.trim() === '') {
      nodes.push(<br key={k} />);
    } else {
      nodes.push(
        <p key={k} className="text-fg leading-relaxed my-0.5">
          {renderInline(line)}
        </p>
      );
    }
  });

  return nodes;
}

/**
 * A deck's notes: a text field that saves by itself, as the cards do, and a reading view for the
 * markdown. Give it the deck's id as `key`, so another deck starts from its own text.
 */
function DeckNotesEditor({ initialNotes, onSave, saveDelay = 0 }: DeckNotesEditorProps) {
  const { t } = useTranslation();
  const [notes, setNotes] = useState(initialNotes);
  const [isReading, setIsReading] = useState(false);
  const unsaved = useRef<string | null>(null);
  const latestSave = useRef(onSave);
  latestSave.current = onSave;

  const flush = useCallback(() => {
    if (unsaved.current === null) return;
    latestSave.current(unsaved.current);
    unsaved.current = null;
  }, []);

  useEffect(() => {
    if (unsaved.current === null) return undefined;
    const timer = setTimeout(flush, saveDelay);
    return () => clearTimeout(timer);
  }, [notes, flush, saveDelay]);

  // Leaving the page or the deck does not wait for the delay: the last words would be lost.
  useEffect(() => flush, [flush]);

  const change = (value: string) => {
    setNotes(value);
    unsaved.current = value;
    if (saveDelay === 0) flush();
  };

  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const applyMark = (mark: Mark) => {
    const field = fieldRef.current;
    if (!field) return;
    let start = field.selectionStart;
    const end = field.selectionEnd;
    let marked: string;
    if ('before' in mark) {
      start = field.value.lastIndexOf('\n', start - 1) + 1;
      const lines = field.value.slice(start, end).split('\n');
      const isMarked = lines.every((line) => line.startsWith(mark.before));
      marked = lines.map((line) => (isMarked ? line.slice(mark.before.length) : mark.before + line)).join('\n');
    } else {
      marked = mark.around + field.value.slice(start, end) + mark.around;
    }
    field.focus();
    field.setSelectionRange(start, end);
    // Deprecated with no replacement: the only way to write in a field and keep its own undo.
    document.execCommand('insertText', false, marked);
    if ('around' in mark && start === end)
      field.setSelectionRange(start + mark.around.length, start + mark.around.length);
  };

  const showsText = isReading && notes.trim() !== '';
  return (
    <section className="deck-notes" aria-label={t('strategy.strategyGuide')}>
      <div className="deck-notes-bar">
        {showsText ? (
          <p>{t('strategy.notesSaved')}</p>
        ) : (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <div role="toolbar" aria-label={t('strategy.notesFormat')} className="notes-toolbar">
              {MARKS.map((mark) => (
                <button
                  key={mark.id}
                  type="button"
                  title={t(`strategy.notesMark.${mark.id}`)}
                  aria-label={t(`strategy.notesMark.${mark.id}`)}
                  // The press would take the focus from the field, and the words chosen with it.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyMark(mark)}
                >
                  <mark.icon aria-hidden="true" />
                </button>
              ))}
            </div>
            <p>{t('strategy.notesSaved')}</p>
          </div>
        )}
        {notes.trim() ? (
          <SegmentedControl
            ariaLabel={t('common.viewMode')}
            value={showsText ? 'read' : 'write'}
            onChange={(next) => setIsReading(next === 'read')}
            options={[
              { value: 'write', label: t('strategy.notesWrite') },
              { value: 'read', label: t('strategy.notesRead') }
            ]}
          />
        ) : null}
      </div>
      {showsText ? (
        <div className="deck-notes-page">{parseMarkdownToJSX(notes)}</div>
      ) : (
        <textarea
          ref={fieldRef}
          value={notes}
          onChange={(event) => change(event.target.value)}
          // Before the click that moved the focus acts: Edit copies the notes into the editor.
          onBlur={flush}
          aria-label={t('strategy.strategyGuide')}
          placeholder={t('strategy.notesPlaceholder')}
          className="deck-notes-page"
        />
      )}
    </section>
  );
}

export default DeckNotesEditor;
