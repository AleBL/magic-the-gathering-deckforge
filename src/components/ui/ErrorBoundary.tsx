import { logger } from '../../utils/logger';
import { Component, ErrorInfo, Fragment, ReactNode } from 'react';
import i18n from '../../plugins/i18n';
import ErrorState from '../ui/ErrorState';
import { createProfileBackup, serializeProfileBackup } from '../../services/profileBackup';
import { downloadAsText } from '../../services/fileDownload';

interface ErrorBoundaryProps {
  children: ReactNode;
  /**
   * `section` keeps a failure inside one panel and offers a retry that remounts it;
   * `page` (default) is the root fallback, where a reload is the only honest offer.
   *
   * Scoping matters because Dexie's `useLiveQuery` throws during render, so one failed
   * IndexedDB read would otherwise blank the whole app from the root boundary.
   */
  variant?: 'page' | 'section';
}

interface ErrorBoundaryState {
  hasError: boolean;
  /** Kept for "Copy details": what a bug report needs. */
  error?: Error;
  /** Bumped on retry so the children remount instead of re-rendering in a failed state. */
  resetKey: number;
}

/** How each browser words a page's own code that did not arrive: the network dropped, or an update replaced it. */
const CODE_NOT_LOADED =
  /dynamically imported module|importing a module script|unable to preload css|valid javascript mime type/i;

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, resetKey: 0 };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    logger.error('Unhandled React error:', error, info.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleRetry = () => {
    this.setState((previous) => ({ hasError: false, error: undefined, resetKey: previous.resetKey + 1 }));
  };

  // The error says nothing about the data, and that is the first worry: decks and the collection
  // live in this browser's storage, untouched by a render error. A backup is one click away.
  handleExportBackup = async () => {
    try {
      const backup = await createProfileBackup();
      const stamp = new Date().toISOString().slice(0, 10);
      downloadAsText(serializeProfileBackup(backup), `deckforge-backup-${stamp}.json`, 'application/json');
    } catch (error) {
      logger.error('Failed to create a backup from the error screen:', error);
    }
  };

  handleCopyDetails = () => {
    const { error } = this.state;
    const details = [error?.message ?? 'Unknown error', error?.stack ?? '', navigator.userAgent].join('\n\n');
    void navigator.clipboard?.writeText(details).catch(() => undefined);
  };

  render() {
    const isSection = this.props.variant === 'section';

    if (this.state.hasError) {
      // `React.lazy` keeps a failed load for good, so remounting would only fail again.
      const canRemount = isSection && !CODE_NOT_LOADED.test(this.state.error?.message ?? '');
      return (
        <div
          className={
            isSection ? 'flex items-center justify-center p-8' : 'page-container flex items-center justify-center'
          }
        >
          <ErrorState
            title={i18n.t('common.somethingWentWrong') as string}
            message={i18n.t(canRemount ? 'common.sectionErrorMessage' : 'common.errorBoundaryMessage') as string}
            onRetry={canRemount ? this.handleRetry : this.handleReload}
            retryLabel={i18n.t(canRemount ? 'common.tryAgain' : 'common.reload') as string}
            note={i18n.t('common.dataSafeNote') as string}
            actions={[
              { label: i18n.t('backup.export') as string, onClick: () => void this.handleExportBackup() },
              { label: i18n.t('common.copyErrorDetails') as string, onClick: this.handleCopyDetails }
            ]}
          />
        </div>
      );
    }

    // Keyed so `handleRetry` genuinely remounts the subtree: without this the children
    // would re-render with whatever state caused the throw and fail again immediately.
    return <Fragment key={this.state.resetKey}>{this.props.children}</Fragment>;
  }
}

export default ErrorBoundary;
