export type AnalysisChapter = 'doctor' | 'hand' | 'curve' | 'mana' | 'games' | 'cost';

/** Each chapter's name, in reading order. */
export const ANALYSIS_CHAPTER_LABEL: Record<AnalysisChapter, string> = {
  doctor: 'stats.chapterDoctor',
  hand: 'stats.chapterHand',
  curve: 'stats.chapterCurve',
  mana: 'stats.chapterMana',
  games: 'stats.chapterGames',
  cost: 'stats.chapterCost'
};
