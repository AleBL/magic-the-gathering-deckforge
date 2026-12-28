import { useTranslation } from 'react-i18next';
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
      options={[
        { value: 'list', label: t('common.listView') },
        { value: 'stack', label: t('strategy.stackView') },
        { value: 'grid', label: t('common.gridView') }
      ]}
      className="max-xl:hidden!"
      optionClassName="min-h-8 px-3"
    />
  );
}
