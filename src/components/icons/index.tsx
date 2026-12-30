import type { IconBaseProps, IconType } from 'react-icons';
import { ENGRAVINGS } from './engravings';
import { EMBLEMS, GLYPHS, GlyphName } from './glyphs';

type DrawingProps = Omit<IconBaseProps, 'name'>;

/** One drawing: a shape in the text's color with its gilt part in gold, or all of one color when filled. */
function Drawing({
  shape: [ink, gilt],
  fill,
  className = '',
  ...props
}: DrawingProps & { readonly shape: readonly string[] }) {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" focusable="false" {...props} className={`glyph ${className}`}>
      <path d={ink} fill="currentColor" />
      {gilt ? (
        <path d={gilt} fill="currentColor" className={fill === 'currentColor' ? undefined : 'glyph-gilt'} />
      ) : null}
    </svg>
  );
}

export function Glyph({ name, ...props }: DrawingProps & { readonly name: GlyphName }) {
  return <Drawing {...props} shape={GLYPHS[name]} data-glyph={name} />;
}

export function Engraving({ name }: { readonly name: keyof typeof ENGRAVINGS }) {
  return <Drawing shape={ENGRAVINGS[name]} data-engraving={name} />;
}

const drawn = (name: GlyphName): IconType =>
  function DrawnIcon(props) {
    return <Glyph {...props} name={name} />;
  };

export const AlertIcon = drawn('alert');
export const BanIcon = drawn('ban');
export const ChaliceIcon = drawn('chalice');
export const ChecklistIcon = drawn('checklist');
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
export const ExternalIcon = drawn('external');
export const EyeIcon = drawn('eye');
export const FileCodeIcon = drawn('fileCode');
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
export const ListIcon = drawn('list');
export const ListPlusIcon = drawn('listPlus');
export const LockIcon = drawn('lock');
export const MoonIcon = drawn('moon');
export const OpenBookIcon = drawn('openBook');
export const OrbIcon = drawn('orb');
export const PaletteIcon = drawn('palette');
export const PanelCloseIcon = drawn('panelClose');
export const PanelIcon = drawn('panel');
export const PencilIcon = drawn('pencil');
export const PileIcon = drawn('pile');
export const PlayIcon = drawn('play');
export const PortraitIcon = drawn('portrait');
export const PrinterIcon = drawn('printer');
export const QuillIcon = drawn('quill');
export const RedoIcon = drawn('redo');
export const RefreshIcon = drawn('refresh');
export const RestartIcon = drawn('restart');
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
export const SlidersIcon = drawn('sliders');
export const SnuffedIcon = drawn('snuffed');
export const SparkleIcon = drawn('sparkle');
export const StarIcon = drawn('star');
export const SuccessIcon = drawn('success');
export const SunIcon = drawn('sun');
export const SwordsIcon = drawn('swords');
export const TagIcon = drawn('tag');
export const TappedIcon = drawn('tapped');
export const ToBottomIcon = drawn('toBottom');
export const TrashIcon = drawn('trash');
export const UndoIcon = drawn('undo');
export const UntapIcon = drawn('untap');
export const UploadIcon = drawn('upload');
export const WandIcon = drawn('wand');
export const WarningIcon = drawn('warning');

/** The wait, in place of a spinner: a D20 thrown again and again. */
export { RollingDie as WaitingIcon } from './RollingDie';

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
