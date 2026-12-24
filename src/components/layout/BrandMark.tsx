interface BrandMarkProps {
  className?: string;
}

/**
 * The app's own mark: an open grimoire with a gilt ribbon marking its page, the book the whole
 * interface is laid out as. It replaced a card on an anvil, and before that the Planeswalker
 * symbol, a Wizards of the Coast trademark that PRODUCT.md keeps out of the UI. Drawn in
 * `currentColor` so it takes the parchment of the desk it sits on; only the ribbon has its own
 * colour. The same shapes are the app and PWA icons (resources/icon.svg).
 */
export function BrandMark({ className = '' }: BrandMarkProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <path
        d="M30.5 14.5C24.5 10.5 15.5 9.5 6.5 11.5V50.5C15.5 48.5 24.5 49.5 30.5 53.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M33.5 14.5C39.5 10.5 48.5 9.5 57.5 11.5V50.5C48.5 48.5 39.5 49.5 33.5 53.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M41 11H47V61L44 57.5L41 61Z" className="fill-chrome-accent" />
    </svg>
  );
}
