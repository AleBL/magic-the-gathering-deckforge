/** Lower case and without accents, to compare what was typed with a name: "arvore" finds "Árvore". */
export const plainText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
