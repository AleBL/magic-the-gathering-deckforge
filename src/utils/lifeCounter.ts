/** A table game tracked by the life counter: players, life totals and the other counters. */
export interface TablePlayer {
  id: number;
  name: string;
  life: number;
  poison: number;
  energy: number;
  /** Commander damage taken, keyed by the id of the player whose commander dealt it. */
  commanderDamage: Record<number, number>;
  /** The saved deck the player brought: its cover dresses the panel. */
  deckId?: string;
}

/** One run of a player's life changes: from where it began to where it ended. */
export interface LifeLogEntry {
  playerId: number;
  from: number;
  to: number;
}

export interface TableGame {
  startingLife: number;
  players: TablePlayer[];
  /** The latest life changes, oldest first; consecutive ones of a player are one run. */
  history?: LifeLogEntry[];
}

/** How many runs of life changes the table keeps. */
export const HISTORY_LENGTH = 8;

export const STARTING_LIFE_OPTIONS = [20, 25, 30, 40] as const;
export const PLAYER_COUNT_OPTIONS = [2, 3, 4] as const;

/** The rules' loss thresholds, used to mark a player as out without removing them. */
export const POISON_LIMIT = 10;
export const COMMANDER_DAMAGE_LIMIT = 21;

export function newGame(playerCount: number, startingLife: number, names: (index: number) => string): TableGame {
  return {
    startingLife,
    history: [],
    players: Array.from({ length: playerCount }, (_, index) => ({
      id: index,
      name: names(index),
      life: startingLife,
      poison: 0,
      energy: 0,
      commanderDamage: {}
    }))
  };
}

/** True once any counter has moved from where a new game starts it. */
export function isGameInProgress(game: TableGame): boolean {
  return game.players.some(
    (player) =>
      player.life !== game.startingLife ||
      player.poison !== 0 ||
      player.energy !== 0 ||
      Object.values(player.commanderDamage).some((damage) => damage !== 0)
  );
}

type Counter = 'life' | 'poison' | 'energy';

export function adjust(game: TableGame, playerId: number, counter: Counter, delta: number): TableGame {
  return {
    ...game,
    players: game.players.map((player) => {
      if (player.id !== playerId) return player;
      const next = player[counter] + delta;
      // Life can go below zero (it matters for some effects); the other counters cannot.
      return { ...player, [counter]: counter === 'life' ? next : Math.max(0, next) };
    })
  };
}

/** Commander damage also costs the same amount of life, as the rule says. */
export function adjustCommanderDamage(game: TableGame, playerId: number, sourceId: number, delta: number): TableGame {
  return {
    ...game,
    players: game.players.map((player) => {
      if (player.id !== playerId) return player;
      const current = player.commanderDamage[sourceId] ?? 0;
      const next = Math.max(0, current + delta);
      const applied = next - current;
      return {
        ...player,
        life: player.life - applied,
        commanderDamage: { ...player.commanderDamage, [sourceId]: next }
      };
    })
  };
}

export function isOut(player: TablePlayer): boolean {
  return (
    player.life <= 0 ||
    player.poison >= POISON_LIMIT ||
    Object.values(player.commanderDamage).some((damage) => damage >= COMMANDER_DAMAGE_LIMIT)
  );
}

export function isTableGame(value: unknown): value is TableGame {
  if (!value || typeof value !== 'object') return false;
  const game = value as Partial<TableGame>;
  return (
    typeof game.startingLife === 'number' &&
    Array.isArray(game.players) &&
    game.players.every((player) => typeof player?.life === 'number' && typeof player?.name === 'string')
  );
}

/** A player's name, changed in place; an empty one keeps the old name. */
export function renamePlayer(game: TableGame, playerId: number, name: string): TableGame {
  const trimmed = name.trim();
  if (!trimmed) return game;
  return {
    ...game,
    players: game.players.map((player) => (player.id === playerId ? { ...player, name: trimmed } : player))
  };
}

/**
 * The game after a change, with its life changes written into the history. A change right after
 * another of the same player extends that run ("20 → 15"); a run that comes back to where it
 * began is dropped.
 */
export function withLifeHistory(previous: TableGame, next: TableGame): TableGame {
  let history = [...(previous.history ?? [])];
  for (const player of next.players) {
    const before = previous.players.find((candidate) => candidate.id === player.id);
    if (!before || before.life === player.life) continue;
    const last = history[history.length - 1];
    if (last && last.playerId === player.id) {
      history = history.slice(0, -1);
      if (last.from !== player.life) history.push({ ...last, to: player.life });
    } else {
      history.push({ playerId: player.id, from: before.life, to: player.life });
    }
  }
  return { ...next, history: history.slice(-HISTORY_LENGTH) };
}
