import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { applyDeskColor, DESK_COLORS, readDeskColor } from '../../utils/deskColor';

/** The cloth the book lies on: the header, the bottom bar and the table around the page. */
export function DeskColorChoice() {
  const { t } = useTranslation();
  const [desk, setDesk] = useState(readDeskColor);

  return (
    <div className="profile-menu-row profile-menu-row-stacked">
      <span className="text-sm font-medium text-fg-secondary">{t('common.deskColor')}</span>
      <div role="radiogroup" aria-label={t('common.deskColor')} className="desk-swatches">
        {DESK_COLORS.map((color) => (
          <label key={color} className="desk-swatch">
            <input
              type="radio"
              name="desk-color"
              className="sr-only"
              checked={desk === color}
              onChange={() => {
                applyDeskColor(color);
                setDesk(color);
              }}
            />
            <span data-desk={color} aria-hidden="true" />
            {t(`common.desk.${color}`)}
          </label>
        ))}
      </div>
    </div>
  );
}
