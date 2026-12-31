import { create } from 'zustand';
import { APP_VERSION } from '../constants';
import { LATEST_RELEASE_API } from '../constants/urls';

interface AppUpdateState {
  /** The published version, when it is newer than the one running. */
  newer: string | null;
  check: () => Promise<void>;
}

/** Shared so the notice at the start and the menu's download row come from one request. */
export const useAppUpdate = create<AppUpdateState>((set) => ({
  newer: null,
  check: async () => {
    // Only the packaged app is opened from a file; a browser always gets the published version.
    if (window.location.protocol !== 'file:') return;
    try {
      const response = await fetch(LATEST_RELEASE_API);
      const { tag_name: tag } = (await response.json()) as { tag_name?: string };
      const version = tag?.match(/^v(\d+(?:\.\d+)+)$/)?.[1];
      if (version && version.localeCompare(APP_VERSION, 'en', { numeric: true }) > 0) set({ newer: version });
    } catch {
      // Offline or refused by GitHub: the next start asks again.
    }
  }
}));
