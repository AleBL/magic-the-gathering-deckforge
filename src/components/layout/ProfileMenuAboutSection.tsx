import { useTranslation } from 'react-i18next';
import { LuGithub } from 'react-icons/lu';
import { APP_VERSION, AUTHOR_NAME, GITHUB_REPO_URL, APP_NAME } from '../../constants';
import { BrandMark } from './BrandMark';

export function ProfileMenuAboutSection() {
  const { t } = useTranslation();

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center gap-3">
        <div className="profile-menu-brand" aria-hidden="true">
          <BrandMark className="w-7 h-7" />
        </div>
        <div>
          <p className="font-semibold text-fg text-sm">{APP_NAME}</p>
          <p className="text-xs text-fg-muted">
            {t('strategy.version')} {APP_VERSION} · MIT
          </p>
        </div>
      </div>
      <p className="text-xs text-fg-secondary leading-relaxed">{t('strategy.appDescription')}</p>
      <p className="text-xs text-fg-muted">{AUTHOR_NAME}</p>
      <a
        href={GITHUB_REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 text-xs font-semibold text-accent hover:underline"
      >
        <LuGithub />
        {t('strategy.gitHub')}
      </a>
    </div>
  );
}
