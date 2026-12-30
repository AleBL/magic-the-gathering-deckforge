import { Card } from '../types/Card';

export interface CardFaceImages {
  front: string;
  back: string;
}

export function faceImage(face: NonNullable<Card['card_faces']>[number]): string {
  return face.image_uris?.normal || face.image_uris?.large || face.image_uris?.png || '';
}

// Requiring an image on both faces is what excludes split, adventure and flip cards: they
// have two faces in the data but one physical image, and flipping them shows nothing.
export function getCardFaceImages(card: Card): CardFaceImages | null {
  const faces = card.card_faces;
  if (!faces || faces.length < 2) return null;

  const front = faceImage(faces[0]);
  const back = faceImage(faces[1]);
  if (!front || !back) return null;

  return { front, back };
}

export function isDoubleFaced(card: Card): boolean {
  return getCardFaceImages(card) !== null;
}

/** Split cards in other languages carry the whole card's name and type on each half. */
export function facePrintedText(
  face: NonNullable<Card['card_faces']>[number],
  faceIndex: number
): { printed_name?: string; printed_type_line?: string } {
  const half = (text?: string) => text?.split(' // ')[faceIndex] ?? text;
  return { printed_name: half(face.printed_name), printed_type_line: half(face.printed_type_line) };
}

/** What naming takes: a card, or one of its faces. */
type NamedCard = Pick<Card, 'name' | 'card_faces'> & { printed_name?: string };

// Multi-face cards usually have no top-level `printed_name`, so the localized name has to be
// rebuilt from the faces ("Expansão // Explosão") or the card shows up in English.
export function localizedCardName(card: NamedCard): string {
  if (card.printed_name) return card.printed_name;
  const faces = card.card_faces;
  if (faces && faces.length > 1) {
    const names = faces.map((face, index) => facePrintedText(face, index).printed_name || face.name);
    if (names.every(Boolean)) return names.join(' // ');
  }
  return card.name;
}

/** The English name, for a card shown in another language; null when it is the one on screen. */
export const englishCardName = (card: NamedCard): string | null =>
  localizedCardName(card) === card.name ? null : card.name;

/** Printed attributes come from the face, identity (ids, set, prices) from the physical card. */
export function cardWithFace(card: Card, faceIndex: number): Card {
  const face = card.card_faces?.[faceIndex];
  if (!face) return card;

  const printed = facePrintedText(face, faceIndex);
  return {
    ...card,
    name: face.name,
    printed_name: printed.printed_name || face.name,
    type_line: face.type_line,
    printed_type_line: printed.printed_type_line,
    oracle_text: face.oracle_text,
    printed_text: face.printed_text,
    mana_cost: face.mana_cost,
    power: face.power,
    toughness: face.toughness,
    image_uris: face.image_uris ?? card.image_uris,
    // A selected print image always shows the front of the physical card, so carrying it onto
    // the back face would show the wrong side.
    selectedPrintImageUri: faceIndex === 0 ? card.selectedPrintImageUri : undefined
  };
}

/** The colors a card has in a deck. Scryfall leaves the top level empty on a double-faced card: its front says it. */
export const cardColors = (card: Card): string[] => card.colors ?? card.card_faces?.[0]?.colors ?? [];

/** The type line of the face a card is cast as: "Creature — Dragon // Land" is a creature. */
export const frontTypeLine = (card: Card): string => (card.type_line ?? '').split('//')[0].toLowerCase();

/** The rules text of every face. */
export const oracleTextOf = (card: Card): string =>
  card.oracle_text ?? (card.card_faces ?? []).map((face) => face.oracle_text ?? '').join('\n');
