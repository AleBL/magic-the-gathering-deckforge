import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { SAMPLE_DECK_TEXT } from '../../constants/sampleDeck';
import { useDeckFileImport } from '../../hooks/useDeckFileImport';
import { useDeckTextImport } from '../../hooks/useDeckTextImport';
import { usePendingAction } from '../../hooks/usePendingAction';
import { useDeckStore, useOpenDeck } from '../../store/useDeckStore';
import { ShowToastFn } from '../../types/Toast';
import DeckImportProgressModal from './DeckImportProgressModal';
import DeckTextImportModal from './DeckTextImportModal';

/** Every way a deck comes in: a pasted list into the open deck, a file or a share link as a saved one. */
export function DeckImports({ showToast }: { readonly showToast: ShowToastFn }) {
  const openDeck = useOpenDeck();
  const loadDeckToEdit = useDeckStore((state) => state.loadDeckToEdit);
  const pendingSharedDeck = useDeckStore((state) => state.pendingSharedDeck);
  const setPendingSharedDeck = useDeckStore((state) => state.setPendingSharedDeck);

  const [isTextOpen, setIsTextOpen] = useState(false);
  const [initialText, setInitialText] = useState('');
  const text = useDeckTextImport(openDeck, loadDeckToEdit, showToast, setIsTextOpen);
  const file = useDeckFileImport();
  const { importSharedDeckString } = file;
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Import a deck handed over from a `?deck=` share link (see App). Consume the
  // payload exactly once so re-renders don't re-trigger the network import.
  useEffect(() => {
    if (!pendingSharedDeck) return;
    setPendingSharedDeck(null);
    importSharedDeckString(pendingSharedDeck);
  }, [pendingSharedDeck, setPendingSharedDeck, importSharedDeckString]);

  const openTextImport = (list: string) => {
    text.setErrorMsg(null);
    setInitialText(list);
    setIsTextOpen(true);
  };

  usePendingAction({
    'import-deck-text': () => openTextImport(''),
    // First run: the same import, already filled with a small real list to explore the app with.
    'import-sample-deck': () => openTextImport(SAMPLE_DECK_TEXT),
    'import-deck-file': () => fileInputRef.current?.click()
  });

  const handleFile = async ({ target }: ChangeEvent<HTMLInputElement>) => {
    const chosen = target.files?.[0];
    if (!chosen) return;
    await file.importDeckFile(chosen);
    target.value = '';
  };

  return (
    <>
      {/* Always mounted: the "import deck" actions click it programmatically. */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.dec,.txt,.deck"
        onChange={handleFile}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
      />
      <DeckTextImportModal
        isOpen={isTextOpen}
        initialText={initialText}
        onClose={() => setIsTextOpen(false)}
        onImport={text.importTextDeck}
        isImporting={text.isImporting}
        errorMsg={text.errorMsg}
      />
      <DeckImportProgressModal
        isOpen={text.isProgressModalOpen}
        progress={text.importProgress}
        missingCards={text.missingCards}
        errorMsg={text.errorMsg}
        onClose={() => text.setIsProgressModalOpen(false)}
        onFinish={text.finishImport}
      />
      <DeckImportProgressModal
        isOpen={file.isFileImportModalOpen}
        progress={file.importProgress}
        missingCards={file.fileMissingCards}
        errorMsg={file.fileImportError}
        onClose={file.closeFileImportModal}
      />
    </>
  );
}
