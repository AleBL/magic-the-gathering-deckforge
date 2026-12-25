interface BrandMarkProps {
  className?: string;
}

/**
 * The app's own mark: the forge's flame rising from an open grimoire, the two words of its name.
 * It replaced the open grimoire with a ribbon, and before that the Planeswalker symbol, a Wizards
 * of the Coast trademark that PRODUCT.md keeps out of the UI. The book is drawn in `currentColor`
 * so it takes the parchment of the desk it sits on; only the flame has its own colour. The same
 * shapes are the app and PWA icons (resources/icon.svg).
 */
export function BrandMark({ className = '' }: BrandMarkProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <path
        d="M32 2.5C34.4 11 43.5 15.5 43.5 25.5A11.5 11.5 0 0 1 20.5 25.5C20.5 20 23.4 16.6 25.6 14.4C26.2 17.6 27.6 19 29.6 19.4C29 13 29.4 7.4 32 2.5Z"
        className="fill-chrome-accent"
      />
      <path
        d="M31 43C25 38 15 36.4 4.5 38.4V57.5C15 55.5 25 57 31 61.2ZM33 43C39 38 49 36.4 59.5 38.4V57.5C49 55.5 39 57 33 61.2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
      />
    </svg>
  );
}
