import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuHeart, LuHeartCrack } from 'react-icons/lu';
import { ChaliceIcon } from '../icons';
import { COMMANDER_DAMAGE_LIMIT, POISON_LIMIT, TablePlayer } from '../../utils/lifeCounter';

const RUN_MS = 1800;

/** What the run of changes under way adds up to: presses close together are one "Lost 3". */
function useLifeRun(life: number) {
  const [run, setRun] = useState({ life, base: life });
  if (run.life !== life) setRun({ life, base: run.base });
  useEffect(() => {
    const timer = window.setTimeout(() => setRun({ life, base: life }), RUN_MS);
    return () => window.clearTimeout(timer);
  }, [life]);
  return life - run.base;
}

function useOutReason(player: TablePlayer): string {
  const { t } = useTranslation();
  if (player.life <= 0) return t('lifeCounter.outOfLife');
  if (player.poison >= POISON_LIMIT) return t('lifeCounter.outByPoison', { amount: player.poison });
  const amount = Math.max(...Object.values(player.commanderDamage));
  return t('lifeCounter.outByCommander', { amount, limit: COMMANDER_DAMAGE_LIMIT });
}

/** What just happened to a player, said over the plaque; the presses under it still work. */
export function LifeDrama({
  player,
  isPlayerOut,
  isWinner
}: {
  readonly player: TablePlayer;
  readonly isPlayerOut: boolean;
  readonly isWinner: boolean;
}) {
  const { t } = useTranslation();
  const delta = useLifeRun(player.life);
  const outReason = useOutReason(player);
  const isLoss = delta < 0;

  return (
    <div className="life-drama">
      {delta !== 0 && !isPlayerOut ? (
        <div key={String(isLoss)} className="drama-change" data-way={isLoss ? 'hit' : 'heal'} aria-hidden="true">
          <strong className="drama-words">
            {isLoss ? <LuHeartCrack /> : <LuHeart />}
            {t(isLoss ? 'lifeCounter.lost' : 'lifeCounter.gained', { amount: Math.abs(delta) })}
          </strong>
        </div>
      ) : null}
      {isPlayerOut ? (
        <div className="drama-out">
          <p className="drama-verdict">
            <strong>{t('lifeCounter.out')}</strong>
            <span>{outReason}</span>
          </p>
        </div>
      ) : null}
      {isWinner ? (
        <div className="drama-win">
          <p className="drama-verdict">
            <ChaliceIcon aria-hidden="true" />
            <strong>{t('lifeCounter.won')}</strong>
            <span>{t('lifeCounter.lastStanding')}</span>
          </p>
        </div>
      ) : null}
    </div>
  );
}
