import { useTranslation } from 'react-i18next';
import { BanIcon, SkullIcon } from '../icons';
import { PlaytestZone } from '../../types/enums';
import { usePlaytestContext } from './PlaytestContext';
import { PlaytestContextMenu, PlaytestMenuItem } from './PlaytestContextMenu';

/** The right-click menu of a card in the hand or on the battlefield. */
export function PlaytestCardMenu() {
  const { t } = useTranslation();
  const table = usePlaytestContext();
  const { contextMenu, setContextMenu, library } = table;
  if (!contextMenu) return null;

  const { playtestId, zone } = contextMenu;
  const entry = table[zone].find((item) => item.playtestId === playtestId);

  const handItems: PlaytestMenuItem[] = [
    { label: t('playtest.toLibraryTop'), run: () => table.handleSendToLibraryPosition(playtestId, 0) },
    { label: t('playtest.toLibraryBottom'), run: () => table.handleSendToLibraryPosition(playtestId, library.length) },
    { label: t('playtest.toLibraryPosition'), run: () => table.setPositionPrompt(playtestId) },
    'divider',
    {
      label: t('playtest.discardCard'),
      icon: SkullIcon,
      danger: true,
      run: () => table.handleDiscardFromHand(playtestId)
    },
    { label: t('playtest.moveToExile'), icon: BanIcon, run: () => table.handleSendToExile(playtestId, zone) }
  ];
  const battlefieldItems: PlaytestMenuItem[] = [
    { label: t('playtest.addCounter'), run: () => table.handleAddCounter(playtestId) },
    { label: t('playtest.removeCounter'), run: () => table.handleRemoveCounter(playtestId) },
    'divider',
    {
      label: entry?.isFaceDown ? t('playtest.toggleFaceUp') : t('playtest.toggleFaceDown'),
      run: () => table.handleToggleFaceDown(playtestId)
    },
    'divider',
    { label: t('playtest.returnToHand'), run: () => table.handleReturnToHand(playtestId, PlaytestZone.BATTLEFIELD) },
    ...((entry?.baseCard ?? entry?.card)?.isCommander
      ? [{ label: t('playtest.toCommandZone'), run: () => table.handleReturnToCommand(playtestId) }]
      : []),
    { label: t('playtest.moveToGraveyard'), run: () => table.handleSendToGraveyard(playtestId) },
    { label: t('playtest.moveToExile'), run: () => table.handleSendToExile(playtestId, zone) }
  ];

  return (
    <PlaytestContextMenu
      at={contextMenu}
      onClose={() => setContextMenu(null)}
      items={[
        // First, as on a touch screen this menu is the card's one control (its details button is
        // mouse-only there: two per card crowded a closed fan).
        { label: t('cardDetails.viewCardDetails'), run: () => table.setSelectedDetailCard(entry?.card ?? null) },
        'divider',
        ...(zone === PlaytestZone.HAND ? handItems : battlefieldItems)
      ]}
    />
  );
}
