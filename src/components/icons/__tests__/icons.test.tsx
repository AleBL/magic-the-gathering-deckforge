import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Glyph, TypeEmblem } from '..';

describe('the drawn icons', () => {
  it('sets the gilt part in gold, and all of it in one color when filled', () => {
    const { container, rerender } = render(<Glyph name="crown" />);
    expect(container.querySelectorAll('.glyph-gilt')).toHaveLength(1);
    rerender(<Glyph name="crown" fill="currentColor" />);
    expect(container.querySelectorAll('path')).toHaveLength(2);
    expect(container.querySelectorAll('.glyph-gilt')).toHaveLength(0);
  });

  it('seals a card type and nothing else', () => {
    const { container, rerender } = render(<TypeEmblem type="Creature" />);
    expect(container.querySelector('[data-glyph="creature"] circle')).not.toBeNull();
    rerender(<TypeEmblem type="constructor" />);
    expect(container).toBeEmptyDOMElement();
  });
});
