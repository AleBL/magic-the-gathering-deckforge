interface BrandMarkProps {
  className?: string;
}

/**
 * The app's own mark: a card standing on an anvil, with a brass spark. It replaced the
 * Planeswalker symbol, a Wizards of the Coast trademark that PRODUCT.md keeps out of the UI.
 * Drawn in `currentColor` so it follows the ink role in both themes; only the spark is brass.
 * The same shapes, in paper and brass on graphite, are the app and PWA icons (resources/icon.svg).
 */
export function BrandMark({ className = '' }: BrandMarkProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <rect x="16" y="4" width="32" height="42" rx="5" fill="none" stroke="currentColor" strokeWidth="4" />
      <path d="M6 48H58V53H46L42 57V60H22V57L18 53H6Z" fill="currentColor" />
      <path d="M32 14L37.5 25L32 36L26.5 25Z" className="fill-accent" />
    </svg>
  );
}
