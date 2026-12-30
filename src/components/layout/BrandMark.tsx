interface BrandMarkProps {
  className?: string;
}

/**
 * The app's own mark: the forge's flame rising from an open grimoire, the two words of its name.
 * PRODUCT.md keeps Wizards of the Coast's marks out of the UI. The book is drawn in `currentColor`
 * so it takes the parchment of the desk it sits on; only the flame has its own colour. The same
 * shapes are the app and PWA icons (resources/icon.svg) and the playtest's card back
 * (src/assets/card-back.svg): change the three together.
 */
export function BrandMark({ className = '' }: BrandMarkProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d="M12.92 15.72q1.74-1.19 4.08-1.6 2.26-.38 5.15-.05.25.03.25.28v6.73q0 .28-.28.28h-.03q-2.9-.33-5.09.02-2.15.33-3.77 1.34-.12.07-.22.05-.09-.03-.17-.14-.04-.07-.04-.15v-6.53q0-.15.12-.23m-1.72.23v6.53q0 .28-.28.28-.08 0-.15-.04Q9.15 21.71 7 21.38q-2.19-.35-5.09-.02-.14.02-.21-.04-.08-.06-.1-.2v-6.77q0-.25.25-.28 2.89-.33 5.15.05 2.34.41 4.08 1.6.12.08.12.23"
        fill="currentColor"
      />
      <path
        d="M12.53.73q.23.69.69 1.39.25.39.62.85l.69.83q.62.73.91 1.11.48.63.79 1.19.79 1.4.79 2.91 0 .97-.4 1.85-.38.86-1.07 1.51-.7.66-1.6 1.02-.93.38-1.95.38t-1.95-.38q-.9-.36-1.6-1.02-.69-.65-1.07-1.51-.4-.88-.4-1.85 0-1.19.51-2.34.2-.46.52-.99.19-.32.6-.94l.04-.06q.15-.23.38-.08.08.05.11.14.2.51.48.88.39.52.99.82-.24-1.78.23-3.4.38-1.34 1.2-2.39.18-.22.4-.05.06.05.09.13"
        className="fill-chrome-accent"
      />
    </svg>
  );
}
