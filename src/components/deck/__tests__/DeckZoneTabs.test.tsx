import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DeckZoneTabs from '../DeckZoneTabs';
import { DeckZone } from '../../../types/enums';

const renderTabs = (activeZone: DeckZone = 'main', onZoneChange = vi.fn()) =>
  render(
    <DeckZoneTabs
      mainCount={60}
      sideCount={15}
      maybeCount={0}
      tokensCount={2}
      activeZone={activeZone}
      onZoneChange={onZoneChange}
      idPrefix="t"
      panelId="t-panel"
    />
  );

describe('DeckZoneTabs', () => {
  it('exposes the zones as tabs with the active one selected', () => {
    renderTabs('sideboard');

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(4);
    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('15');
    // Only the selected tab is in the Tab order.
    expect(tabs.filter((tab) => tab.tabIndex === 0)).toHaveLength(1);
    tabs.forEach((tab) => expect(tab).toHaveAttribute('aria-controls', 't-panel'));
  });

  it('moves between zones with the arrow keys, wrapping at the ends', async () => {
    const user = userEvent.setup();
    const onZoneChange = vi.fn();
    renderTabs('main', onZoneChange);

    screen.getByRole('tab', { selected: true }).focus();
    await user.keyboard('{ArrowRight}');
    expect(onZoneChange).toHaveBeenLastCalledWith('sideboard');

    screen.getAllByRole('tab')[0].focus();
    await user.keyboard('{ArrowLeft}');
    expect(onZoneChange).toHaveBeenLastCalledWith('tokens');

    await user.keyboard('{Home}');
    expect(onZoneChange).toHaveBeenLastCalledWith('main');
  });
});
