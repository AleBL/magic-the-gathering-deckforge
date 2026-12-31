import { useTranslation } from 'react-i18next';
import type { AppShortcut } from '../../constants/appShortcuts';

/** Shortcuts as rows of what each does and its keys. */
export function ShortcutRows({ shortcuts, className }: { shortcuts: readonly AppShortcut[]; className?: string }) {
  const { t } = useTranslation();
  return (
    <dl className={className}>
      {shortcuts.map(({ keys, labelKey }) => (
        <div key={labelKey} className="shortcut-row">
          <dt>{t(labelKey)}</dt>
          <dd>
            {keys.map((key) => (
              <kbd key={key} className="shortcut-key">
                {key.includes('.') ? t(key) : key}
              </kbd>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
