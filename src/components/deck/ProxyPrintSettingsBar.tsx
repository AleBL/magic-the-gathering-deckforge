import { Dispatch, SetStateAction } from 'react';
import { useTranslation } from 'react-i18next';
import { SegmentedControl, SegmentedOption } from '../ui/SegmentedControl';
import { PrintZoneFilter } from '../../types/enums';
import {
  SpacingOption,
  CuttingGuide,
  PageSizeOption,
  OrientationOption,
  CARDS_PER_ROW_OPTIONS
} from '../../hooks/useProxyPrint';

interface ProxyPrintSettingsBarProps {
  useRealSize: boolean;
  setUseRealSize: Dispatch<SetStateAction<boolean>>;
  zoneFilter: PrintZoneFilter;
  setZoneFilter: Dispatch<SetStateAction<PrintZoneFilter>>;
  pageSize: PageSizeOption;
  setPageSize: Dispatch<SetStateAction<PageSizeOption>>;
  orientation: OrientationOption;
  setOrientation: Dispatch<SetStateAction<OrientationOption>>;
  cardsPerRow: number;
  setCardsPerRow: Dispatch<SetStateAction<number>>;
  spacing: SpacingOption;
  setSpacing: Dispatch<SetStateAction<SpacingOption>>;
  cuttingGuide: CuttingGuide;
  setCuttingGuide: Dispatch<SetStateAction<CuttingGuide>>;
  mainCount: number;
  sideboardCount: number;
  maybeboardCount: number;
  tokenCount: number;
}

interface ChoiceProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly SegmentedOption<T>[];
}

function Choice<T extends string>({ label, ...control }: ChoiceProps<T>) {
  return (
    <div className="proxy-setting-group">
      <span className="proxy-setting-label">{label}</span>
      <SegmentedControl ariaLabel={label} {...control} />
    </div>
  );
}

/** The settings toolbar for the proxy-print modal (zone, paper, orientation, layout, guides). */
export function ProxyPrintSettingsBar({
  useRealSize,
  setUseRealSize,
  zoneFilter,
  setZoneFilter,
  pageSize,
  setPageSize,
  orientation,
  setOrientation,
  cardsPerRow,
  setCardsPerRow,
  spacing,
  setSpacing,
  cuttingGuide,
  setCuttingGuide,
  mainCount,
  sideboardCount,
  maybeboardCount,
  tokenCount
}: ProxyPrintSettingsBarProps) {
  const { t } = useTranslation();

  return (
    <div className="proxy-settings-bar">
      <div className="proxy-setting-group">
        <label htmlFor="proxy-zone" className="proxy-setting-label">
          {t('print.cards')}
        </label>
        <select
          id="proxy-zone"
          value={zoneFilter}
          onChange={(e) => setZoneFilter(e.target.value as PrintZoneFilter)}
          className="proxy-select"
        >
          <optgroup label={t('print.printGroupSingle')}>
            <option value={PrintZoneFilter.ALL}>{t('print.printZoneAll')}</option>
            <option
              value={PrintZoneFilter.MAIN}
              label={
                mainCount > 0 ? t('deck.printFilters.mainCount', { count: mainCount }) : t('deck.printFilters.main')
              }
            />
            <option
              value={PrintZoneFilter.SIDEBOARD}
              label={
                sideboardCount > 0
                  ? t('deck.printFilters.sideboardCount', { count: sideboardCount })
                  : t('deck.printFilters.sideboard')
              }
            />
            <option
              value={PrintZoneFilter.MAYBEBOARD}
              label={
                maybeboardCount > 0
                  ? t('deck.printFilters.maybeboardCount', { count: maybeboardCount })
                  : t('deck.printFilters.maybeboard')
              }
            />
            {tokenCount > 0 && <option value={PrintZoneFilter.TOKENS}>{t('print.printZoneTokens')}</option>}
          </optgroup>
          <optgroup label={t('print.printGroupCombined')}>
            {mainCount > 0 && sideboardCount > 0 && (
              <option
                value={PrintZoneFilter.MAIN_SIDEBOARD}
                label={t('deck.printFilters.mainAndSideCount', { count: mainCount + sideboardCount })}
              />
            )}
            {mainCount > 0 && tokenCount > 0 && (
              <option value={PrintZoneFilter.MAIN_TOKENS}>{t('print.printZoneMainTokens')}</option>
            )}
            {mainCount > 0 && maybeboardCount > 0 && (
              <option
                value={PrintZoneFilter.MAIN_MAYBEBOARD}
                label={t('deck.printFilters.mainAndMaybeCount', { count: mainCount + maybeboardCount })}
              />
            )}
            {sideboardCount > 0 && maybeboardCount > 0 && (
              <option
                value={PrintZoneFilter.SIDEBOARD_MAYBEBOARD}
                label={t('deck.printFilters.sideAndMaybeCount', { count: sideboardCount + maybeboardCount })}
              />
            )}
            {sideboardCount > 0 && maybeboardCount > 0 && mainCount > 0 && (
              <option
                value={PrintZoneFilter.MAIN_SIDEBOARD_MAYBEBOARD}
                label={t('deck.printFilters.mainSideMaybeCount', {
                  count: mainCount + sideboardCount + maybeboardCount
                })}
              />
            )}
          </optgroup>
        </select>
      </div>
      <div className="proxy-setting-group">
        <label htmlFor="proxy-paper" className="proxy-setting-label">
          {t('print.paperSize')}
        </label>
        <select
          id="proxy-paper"
          value={pageSize}
          onChange={(e) => setPageSize(e.target.value as PageSizeOption)}
          className="proxy-select"
        >
          <option value="a4">{t('print.paperSizeA4')}</option>
          <option value="a5">{t('print.paperSizeA5')}</option>
          <option value="letter">{t('print.paperSizeLetter')}</option>
          <option value="legal">{t('print.paperSizeLegal')}</option>
        </select>
      </div>
      <Choice
        label={t('print.orientation')}
        value={orientation}
        onChange={setOrientation}
        options={[
          { value: 'portrait', label: t('print.portrait') },
          { value: 'landscape', label: t('print.landscape') }
        ]}
      />
      <Choice
        label={t('print.size')}
        value={useRealSize ? 'real' : 'fit'}
        onChange={(size) => setUseRealSize(size === 'real')}
        options={[
          { value: 'real', label: t('print.sizeReal') },
          { value: 'fit', label: t('print.sizeFit') }
        ]}
      />
      {useRealSize ? null : (
        <Choice
          label={t('print.cardsPerRow')}
          value={String(cardsPerRow)}
          onChange={(count) => setCardsPerRow(Number(count))}
          options={CARDS_PER_ROW_OPTIONS.map((count) => ({ value: String(count), label: String(count) }))}
        />
      )}
      <Choice
        label={t('print.printSpacing')}
        value={spacing}
        onChange={setSpacing}
        options={[
          { value: 'none', label: t('print.spacingNone') },
          { value: 'small', label: t('print.spacingSmall') },
          { value: 'large', label: t('print.spacingLarge') }
        ]}
      />
      <Choice
        label={t('print.cuttingGuide')}
        value={cuttingGuide}
        onChange={setCuttingGuide}
        options={[
          { value: 'none', label: t('print.cuttingGuideNone') },
          { value: 'solid', label: t('print.cuttingGuideLine') },
          { value: 'dotted', label: t('print.cuttingGuideDotted') }
        ]}
      />
    </div>
  );
}
