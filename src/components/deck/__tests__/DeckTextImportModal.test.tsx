import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import i18n from '../../../plugins/i18n';
import DeckTextImportModal from '../DeckTextImportModal';
import { useDeckStore } from '../../../store/useDeckStore';
import { DeckFormatType } from '../../../types/enums';

const dispatchPendingAction = vi.hoisted(() => vi.fn());
vi.mock('../../../hooks/usePendingAction', () => ({ dispatchPendingAction }));

const open = (onImport = vi.fn(), onClose = vi.fn()) => {
  render(<DeckTextImportModal isOpen onClose={onClose} onImport={onImport} isImporting={false} errorMsg={null} />);
  return { onImport, onClose };
};

describe('DeckTextImportModal', () => {
  beforeEach(async () => {
    dispatchPendingAction.mockReset();
    await i18n.changeLanguage('en');
  });

  it('counts what it read and only then lets the list in', () => {
    const { onImport } = open();
    const submit = screen.getByRole('button', { name: 'Import' });
    expect(submit).toBeDisabled();

    const list = '4 Lightning Bolt\n20 Mountain';
    fireEvent.change(screen.getByRole('textbox'), { target: { value: list } });
    expect(document.getElementById('deck-text-import-count')).toHaveTextContent('24 cards · 2 lines read');

    fireEvent.click(submit);
    expect(onImport).toHaveBeenCalledWith(list);
  });

  it('offers a sample while the field is empty', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Use a sample' }));
    expect(screen.getByRole('button', { name: 'Import' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Use a sample' })).not.toBeInTheDocument();
  });

  it('hands over to the file picker', () => {
    const { onClose } = open();
    fireEvent.click(screen.getByRole('button', { name: 'Open file' }));
    expect(onClose).toHaveBeenCalled();
    expect(dispatchPendingAction).toHaveBeenCalledWith('import-deck-file');
  });

  it('shows where each line will go and the format the deck will have', () => {
    open();
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: "Commander\n1 Atraxa, Praetors' Voice (2XM) 190\n\nDeck\n10 Forest\n\nSideboard\n2 Duress" }
    });
    const [tally, ...zones] = screen.getAllByRole('list');
    expect(
      within(tally)
        .getAllByRole('listitem')
        .map((item) => item.textContent)
    ).toEqual(['1 Commander', '10 Main deck', '2 Sideboard', 'Format: Commander']);
    expect(zones.map((zone) => zone.textContent)).toEqual(["1Atraxa, Praetors' Voice2XM", '10Forest', '2Duress']);
  });

  it('keeps the format already chosen for the deck', () => {
    const { editingDeck, setEditingDeck } = useDeckStore.getState();
    act(() => setEditingDeck({ ...editingDeck, deckFormat: DeckFormatType.PAUPER }));
    open();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Commander\n1 Atraxa' } });
    expect(screen.getByText('Pauper')).toBeInTheDocument();
    act(() => setEditingDeck(editingDeck));
  });
});
