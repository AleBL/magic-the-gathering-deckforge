import { getSymbolUrl } from '../../utils/symbolHelper';

/** A deck's colors as mana symbols, read aloud as one picture. */
export function ColorPips({ colors }: { readonly colors: string[] }) {
  if (colors.length === 0) return null;
  return (
    <span role="img" className="color-pips" aria-label={colors.join('')}>
      {colors.map((color) => (
        <img key={color} src={getSymbolUrl(`{${color}}`)} alt="" />
      ))}
    </span>
  );
}
