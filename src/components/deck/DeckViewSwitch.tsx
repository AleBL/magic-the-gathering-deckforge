import { useTranslation } from 'react-i18next';
import { GridIcon, ListIcon, PileIcon } from '../icons';
import { ViewMode } from '../../hooks/useDeckPreviewState';
import { SegmentedControl } from '../ui/SegmentedControl';

interface DeckViewSwitchProps {
  readonly viewMode: ViewMode;
  readonly setViewMode: (mode: ViewMode) => void;
  /** Only a saved deck shows it, from xl where its header holds it; elsewhere More › View does. */
  readonly isShown: boolean;
}

/**
 * The open deck's three views in its header, in reach: they used to live only in More › View,
 * so most readers never met the piles, where the cards' art leads.
 */
export function DeckViewSwitch({ viewMode, setViewMode, isShown }: DeckViewSwitchProps) {
  const { t } = useTranslation();
  if (!isShown) return null;
  return (
    <SegmentedControl
      ariaLabel={t('common.viewMode')}
      value={viewMode}
      onChange={setViewMode}
      options={(
        [
          ['list', ListIcon, t('common.listView')],
          ['stack', PileIcon, t('strategy.stackView')],
          ['grid', GridIcon, t('common.gridView')]
        ] as const
      ).map(([value, Icon, name]) => ({
        value,
        ariaLabel: name,
        title: name,
        label: (
          <>
            <Icon aria-hidden="true" className="text-gilt" /> <span>{name}</span>
          </>
        )
      }))}
      className="max-xl:hidden!"
      optionClassName="min-h-8 gap-1.5 px-3"
    />
  );
}
