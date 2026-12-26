import type { IconBaseProps, IconType } from 'react-icons';
import { EMBLEMS, GLYPHS, GlyphName } from './glyphs';

/** One drawing: its lines take the text's color, its gilt part the gold. A filled one is a solid shape. */
export function Glyph({
  name,
  fill,
  className = '',
  ...props
}: Omit<IconBaseProps, 'name'> & { readonly name: GlyphName }) {
  const { ink, gilt }: { ink: string; gilt?: string } = GLYPHS[name];
  const line = { fill: 'none', stroke: 'currentColor', strokeMiterlimit: 6 };
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      focusable="false"
      {...props}
      data-glyph={name}
      className={`glyph ${className}`}
    >
      {fill === 'currentColor' ? (
        <path d={ink + (gilt ?? '')} fill="currentColor" fillRule="evenodd" />
      ) : (
        <>
          <path d={ink} {...line} strokeWidth="1.6" />
          {gilt ? <path d={gilt} {...line} strokeWidth="1.25" className="glyph-gilt" /> : null}
        </>
      )}
    </svg>
  );
}

const drawn = (name: GlyphName): IconType =>
  function DrawnIcon(props) {
    return <Glyph {...props} name={name} />;
  };

export const ChaliceIcon = drawn('chalice');
export const ChestIcon = drawn('chest');
export const CoinsIcon = drawn('coins');
export const CrownIcon = drawn('crown');
export const CurveIcon = drawn('curve');
export const D20Icon = drawn('d20');
export const DownloadIcon = drawn('download');
export const ExportIcon = drawn('export');
export const EyeIcon = drawn('eye');
export const FlaskIcon = drawn('flask');
export const GrimoireIcon = drawn('grimoire');
export const HandIcon = drawn('hand');
export const ImportIcon = drawn('import');
export const MoonIcon = drawn('moon');
export const OpenBookIcon = drawn('openBook');
export const PaletteIcon = drawn('palette');
export const PileIcon = drawn('pile');
export const PortraitIcon = drawn('portrait');
export const QuillIcon = drawn('quill');
export const RibbonIcon = drawn('ribbon');
export const ScalesIcon = drawn('scales');
export const ScrollIcon = drawn('scroll');
export const SearchIcon = drawn('search');
export const ShelfIcon = drawn('shelf');
export const ShieldIcon = drawn('shield');
export const ShieldAlertIcon = drawn('shieldAlert');
export const ShuffleIcon = drawn('shuffle');
export const SkullIcon = drawn('skull');
export const SnuffedIcon = drawn('snuffed');
export const SparkleIcon = drawn('sparkle');
export const SunIcon = drawn('sun');
export const SwordsIcon = drawn('swords');
export const TagIcon = drawn('tag');
export const UploadIcon = drawn('upload');
export const WandIcon = drawn('wand');

/** The wait, in place of a spinner: a die that keeps rolling. */
export function WaitingIcon({ className = '', ...props }: Omit<IconBaseProps, 'name'>) {
  return <Glyph {...props} name="d20" className={`waiting ${className}`} />;
}

const isCardType = (name: string): name is keyof typeof EMBLEMS => Object.hasOwn(EMBLEMS, name);

/** The seal of a card type, by the type's name; nothing for a group that is not a type. */
export function TypeEmblem({
  type,
  className = 'type-emblem'
}: {
  readonly type: string;
  readonly className?: string;
}) {
  const name = type.toLowerCase();
  if (!isCardType(name)) return null;
  return (
    <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true" data-glyph={name} className={`glyph ${className}`}>
      <circle cx="12" cy="12" r="11.6" />
      <path d={EMBLEMS[name]} />
    </svg>
  );
}
