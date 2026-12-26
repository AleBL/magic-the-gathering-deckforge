import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { TypeEmblem } from '..';

describe('the drawn icons', () => {
  it('seals a card type and nothing else', () => {
    const { container, rerender } = render(<TypeEmblem type="Creature" />);
    expect(container.querySelector('[data-glyph="creature"] circle')).not.toBeNull();
    rerender(<TypeEmblem type="constructor" />);
    expect(container).toBeEmptyDOMElement();
  });
});
