import type { IconBaseProps, IconType } from 'react-icons';
import { EMBLEMS, GLYPHS, GlyphName } from './glyphs';

/** One drawing: a shape in the text's color with its gilt part in gold, or all of one color when filled. */
export function Glyph({
  name,
  fill,
  className = '',
  ...props
}: Omit<IconBaseProps, 'name'> & { readonly name: GlyphName }) {
  const [ink, gilt]: readonly string[] = GLYPHS[name];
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
      <path d={ink} fill="currentColor" />
      {gilt ? (
        <path d={gilt} fill="currentColor" className={fill === 'currentColor' ? undefined : 'glyph-gilt'} />
      ) : null}
    </svg>
  );
}

const drawn = (name: GlyphName): IconType =>
  function DrawnIcon(props) {
    return <Glyph {...props} name={name} />;
  };

export const AlertIcon = drawn('alert');
export const ChaliceIcon = drawn('chalice');
export const ChestIcon = drawn('chest');
export const ClockIcon = drawn('clock');
export const CoinsIcon = drawn('coins');
export const CopyIcon = drawn('copy');
export const CopyPlusIcon = drawn('copyPlus');
export const CrownIcon = drawn('crown');
export const CurveIcon = drawn('curve');
export const D20Icon = drawn('d20');
export const DownloadIcon = drawn('download');
export const DropIcon = drawn('drop');
export const ErrorIcon = drawn('error');
export const ExportIcon = drawn('export');
export const EyeIcon = drawn('eye');
export const FilterIcon = drawn('filter');
export const FlaskIcon = drawn('flask');
export const FolderIcon = drawn('folder');
export const GearIcon = drawn('gear');
export const GlobeIcon = drawn('globe');
export const GridIcon = drawn('grid');
export const GrimoireIcon = drawn('grimoire');
export const HandIcon = drawn('hand');
export const HeartCrackIcon = drawn('heartCrack');
export const HeartIcon = drawn('heart');
export const HelpIcon = drawn('help');
export const ImportIcon = drawn('import');
export const InfoIcon = drawn('info');
export const KeyboardIcon = drawn('keyboard');
export const LockIcon = drawn('lock');
export const MoonIcon = drawn('moon');
export const OpenBookIcon = drawn('openBook');
export const OrbIcon = drawn('orb');
export const PaletteIcon = drawn('palette');
export const PencilIcon = drawn('pencil');
export const PileIcon = drawn('pile');
export const PlayIcon = drawn('play');
export const PortraitIcon = drawn('portrait');
export const PrinterIcon = drawn('printer');
export const QuillIcon = drawn('quill');
export const RibbonIcon = drawn('ribbon');
export const RibbonOutlineIcon = drawn('ribbonOutline');
export const SaveIcon = drawn('save');
export const ScalesIcon = drawn('scales');
export const ScrollIcon = drawn('scroll');
export const SearchIcon = drawn('search');
export const ShelfIcon = drawn('shelf');
export const ShieldAlertIcon = drawn('shieldAlert');
export const ShieldIcon = drawn('shield');
export const ShuffleIcon = drawn('shuffle');
export const SkullIcon = drawn('skull');
export const SnuffedIcon = drawn('snuffed');
export const SparkleIcon = drawn('sparkle');
export const StarIcon = drawn('star');
export const SuccessIcon = drawn('success');
export const SunIcon = drawn('sun');
export const SwordsIcon = drawn('swords');
export const TagIcon = drawn('tag');
export const TappedIcon = drawn('tapped');
export const TrashIcon = drawn('trash');
export const UntapIcon = drawn('untap');
export const UploadIcon = drawn('upload');
export const WandIcon = drawn('wand');
export const WarningIcon = drawn('warning');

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
