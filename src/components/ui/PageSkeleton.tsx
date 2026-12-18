import { useTranslation } from 'react-i18next';

/**
 * A page still loading, drawn as the page it will be: a title and a few ruled lines on the
 * parchment, faded in only after a moment so a quick load shows nothing at all. It replaced a
 * centred "Loading......" (the translation already ends in an ellipsis) on a blank page.
 */
export function PageSkeleton({
  lines = 4,
  withTitle = true
}: {
  readonly lines?: number;
  readonly withTitle?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="page-skeleton" role="status" aria-label={t('common.loading')}>
      {withTitle ? <span className="page-skeleton-title" /> : null}
      {Array.from({ length: lines }, (_, index) => (
        <span key={index} className="page-skeleton-line" style={{ width: `${88 - ((index * 17) % 40)}%` }} />
      ))}
    </div>
  );
}
