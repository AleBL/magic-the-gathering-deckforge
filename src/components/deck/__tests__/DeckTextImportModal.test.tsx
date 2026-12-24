import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import i18n from '../../../plugins/i18n';
import DeckTextImportModal from '../DeckTextImportModal';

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
});
