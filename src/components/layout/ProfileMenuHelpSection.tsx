import { useTranslation } from 'react-i18next';
import { APP_SHORTCUTS } from '../../constants/appShortcuts';

export function ProfileMenuHelpSection() {
  const { t } = useTranslation();

  return (
    <div className="p-4 space-y-2.5">
      {APP_SHORTCUTS.map(({ keys, labelKey }) => (
        <div key={labelKey} className="flex items-center justify-between gap-2">
          <span className="text-xs text-fg-secondary flex-1">{t(labelKey)}</span>
          <div className="flex items-center gap-1 shrink-0">
            {keys.map((key) => (
              <kbd
                key={key}
                className="px-1.5 py-0.5 text-xs font-mono font-semibold rounded border border-line-strong bg-surface-2 text-fg-secondary shadow-sm"
              >
                {key}
              </kbd>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
