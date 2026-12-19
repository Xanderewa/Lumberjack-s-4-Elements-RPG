import React, { useState } from 'react';
import {
  ElementType,
  PlayerStats,
  QuestDefinition,
  QuestReward,
  QuestsState,
} from '../game/types';
import {
  CHALLENGE_QUESTS,
  DAILY_QUESTS,
  ELEMENT_META,
  MONTHLY_QUESTS,
  WEEKLY_QUESTS,
  getElementSummary,
  getPlayerRankInfo,
  getTotalElementalCompleted,
} from '../game/quests';

type QuestTab = 'daily' | 'weekly' | 'challenge' | 'monthly' | ElementType;

interface QuestsModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: PlayerStats;
  quests: QuestsState;
  onClaimQuest: (questId: string) => void;
  onClaimMilestone: (element: ElementType, milestone: 5 | 10 | 15 | 20) => void;
  onFocusElement: (element: ElementType) => void;
}

function formatRewardBadges(reward: QuestReward): string[] {
  const out: string[] = [];
  if (reward.gold) out.push(`+${reward.gold}🪙`);
  if (reward.xp) out.push(`+${reward.xp} XP`);
  if (reward.wood) out.push(`+${reward.wood}🪵`);
  if (reward.stone) out.push(`+${reward.stone}🪨`);
  if (reward.iron) out.push(`+${reward.iron}🔩`);
  if (reward.gems) out.push(`+${reward.gems}💎`);
  if (reward.essence) out.push(`+${reward.essence}✨`);
  if (reward.dreamEssence) out.push(`+${reward.dreamEssence}🌸`);
  if (reward.statPoints) out.push(`+${reward.statPoints} Pts`);
  if (reward.swordId) out.push('⚔️ Arma Legendaria');
  if (reward.artifactId) out.push('🧿 Artefacto');
  return out;
}

export const QuestsModal: React.FC<QuestsModalProps> = ({
  isOpen,
  onClose,
  stats,
  quests,
  onClaimQuest,
  onClaimMilestone,
  onFocusElement,
}) => {
  const [tab, setTab] = useState<QuestTab>(stats.activeElementFocus || 'lava');

  if (!isOpen) return null;

  const rank = getPlayerRankInfo(stats.level, quests);
  const totalElem = getTotalElementalCompleted(quests);
  const isElementTab = tab === 'lava' || tab === 'fire' || tab === 'ice' || tab === 'infernal';

  const getTabList = (): QuestDefinition[] => {
    if (tab === 'daily') return DAILY_QUESTS;
    if (tab === 'weekly') return WEEKLY_QUESTS;
    if (tab === 'challenge') return CHALLENGE_QUESTS;
    if (tab === 'monthly') return MONTHLY_QUESTS;
    return getElementSummary(quests, tab).quests;
  };

  const countUnclaimed = (list: QuestDefinition[]) =>
    list.filter((q) => {
      const p = quests.progressMap[q.id];
      return p?.completed && !p.claimed;
    }).length;

  const list = getTabList();
  const elementSummary = isElementTab ? getElementSummary(quests, tab) : null;

  const tabs: Array<{ id: QuestTab; label: string; icon: string; badge: number }> = [
    { id: 'daily', label: 'Diarias', icon: '☀️', badge: countUnclaimed(DAILY_QUESTS) },
    { id: 'weekly', label: 'Semanales', icon: '📅', badge: countUnclaimed(WEEKLY_QUESTS) },
    { id: 'challenge', label: 'Desafíos', icon: '🏆', badge: countUnclaimed(CHALLENGE_QUESTS) },
    { id: 'monthly', label: 'Mensuales', icon: '🌙', badge: countUnclaimed(MONTHLY_QUESTS) },
    ...(['lava', 'fire', 'ice', 'infernal'] as ElementType[]).map((el) => {
      const sum = getElementSummary(quests, el);
      return {
        id: el,
        label: `${ELEMENT_META[el].name} (${sum.completedCount}/20)`,
        icon: ELEMENT_META[el].icon,
        badge: countUnclaimed(sum.quests) + sum.availableMilestones.length,
      };
    }),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/85 select-none">
      <div className="relative w-full max-w-4xl bg-neutral-950 border-2 border-indigo-500/80 rounded-3xl p-4 sm:p-6 shadow-2xl flex flex-col gap-3 text-neutral-100 max-h-[92vh] overflow-hidden">
        {/* Header + Rank Progress */}
        <div className="flex justify-between items-start gap-3 border-b border-neutral-800 pb-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl sm:text-3xl">{rank.badge}</span>
            <div>
              <h2 className="text-lg sm:text-xl font-black uppercase text-amber-300 tracking-wide">
                Tablero de Misiones y Progresión
              </h2>
              <p className="text-[11px] text-neutral-300">
                Rango <strong style={{ color: rank.color }}>{rank.title}</strong> · +{rank.bonusXpPct}% XP · Elemental:{' '}
                <strong className="text-sky-300 font-mono">{totalElem}/80</strong> · Logros:{' '}
                <strong className="text-yellow-300 font-mono">{quests.achievements.length}</strong>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar misiones"
            className="w-8 h-8 rounded-full bg-neutral-900 border border-neutral-700 flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Category & Element Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pb-1">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`relative px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1 border ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-400'
                    : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:border-neutral-600'
                }`}
              >
                <span>{t.icon}</span>
                <span>{t.label}</span>
                {t.badge > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-amber-400 text-neutral-950 font-black text-[10px]">
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Reset Note for Rotating Quests */}
        {!isElementTab && (
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-1.5 text-[11px] text-neutral-300 flex items-center justify-between">
            <span>
              {tab === 'daily' && `Se reinician automáticamente cada día (${quests.dailyResetKey}).`}
              {tab === 'weekly' && `Se reinician cada semana (${quests.weeklyResetKey}).`}
              {tab === 'monthly' && `Se reinician cada mes (${quests.monthlyResetKey}).`}
              {tab === 'challenge' && 'Desafíos permanentes de maestría y exploración en ambos mundos.'}
            </span>
          </div>
        )}

        {/* Elemental Milestones Banner (5 / 10 / 15 / 20 MAX!) */}
        {elementSummary && (
          <div className={`rounded-2xl border p-3 ${elementSummary.meta.borderClass} ${elementSummary.meta.bgClass} flex flex-col gap-2`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg">{elementSummary.meta.icon}</span>
                  <strong className="text-sm text-white uppercase">
                    Senda de {elementSummary.meta.name}: {elementSummary.completedCount}/20 misiones
                  </strong>
                  {elementSummary.hasMaxAchievement && (
                    <span className="px-2 py-0.5 rounded-lg bg-yellow-400 text-neutral-950 text-[10px] font-black uppercase">
                      MAX
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-neutral-200 mt-0.5">
                  Recompensa final (20/20): <strong>{elementSummary.meta.maxAchievementTitle}</strong> +{' '}
                  <strong className="text-amber-300">{elementSummary.meta.legendarySwordName}</strong>
                </p>
              </div>
              <button
                onClick={() => onFocusElement(elementSummary.element)}
                className={`px-3 py-1 rounded-xl text-[11px] font-bold border cursor-pointer ${
                  stats.activeElementFocus === elementSummary.element
                    ? 'bg-emerald-600 text-white border-emerald-400'
                    : 'bg-neutral-900 text-neutral-200 border-neutral-600 hover:bg-neutral-800'
                }`}
              >
                {stats.activeElementFocus === elementSummary.element ? '✓ Fijado en HUD' : 'Fijar en HUD'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {([5, 10, 15, 20] as Array<5 | 10 | 15 | 20>).map((m) => {
                const key = `${elementSummary.element}_${m}`;
                const claimed = Boolean(quests.claimedMilestones[key]);
                const unlocked = elementSummary.completedCount >= m;
                const info = elementSummary.meta.milestones[m];
                return (
                  <div
                    key={m}
                    className={`rounded-xl border p-2 flex flex-col justify-between gap-1 ${
                      claimed
                        ? 'bg-emerald-950/80 border-emerald-600/80'
                        : unlocked
                          ? 'bg-amber-950/80 border-amber-400'
                          : 'bg-neutral-950/70 border-neutral-800'
                    }`}
                  >
                    <div className="text-[10px] font-bold text-neutral-200">
                      Hito {m}/20 {m === 20 ? '👑' : '🎁'}
                    </div>
                    <div className="text-[9px] text-neutral-300 leading-tight">{info.label.replace(/^Hito\s+\d+\/20:\s*/i, '')}</div>
                    {claimed ? (
                      <span className="text-[10px] font-black text-emerald-400">✓ Reclamado</span>
                    ) : unlocked ? (
                      <button
                        onClick={() => onClaimMilestone(elementSummary.element, m)}
                        className="w-full py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 text-[10px] font-black uppercase cursor-pointer"
                      >
                        Reclamar
                      </button>
                    ) : (
                      <span className="text-[10px] font-mono text-neutral-400">
                        {elementSummary.completedCount}/{m}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Quests Scroll List */}
        <div className="overflow-y-auto flex-1 space-y-2 pr-1">
          {list.map((q) => {
            const p = quests.progressMap[q.id] || { progress: 0, completed: false, claimed: false };
            const pct = Math.max(0, Math.min(100, (p.progress / q.target) * 100));
            const badges = formatRewardBadges(q.reward);
            return (
              <div
                key={q.id}
                className={`rounded-2xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  p.claimed
                    ? 'bg-neutral-900/50 border-neutral-800/80 opacity-75'
                    : p.completed
                      ? 'bg-amber-950/40 border-amber-500/80'
                      : 'bg-neutral-900 border-neutral-800'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {q.order !== undefined && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-800 text-amber-300 font-bold">
                        #{q.order}
                      </span>
                    )}
                    <strong className="text-xs sm:text-sm text-white">{q.title}</strong>
                    {q.recommendedLevel && (
                      <span className="text-[10px] font-mono text-sky-300">Nv.{q.recommendedLevel}+</span>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-0.5">{q.description}</p>

                  {/* Progress Bar */}
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex-1 h-2 bg-neutral-950 rounded-full overflow-hidden border border-neutral-800">
                      <div
                        className={`h-full rounded-full transition-all ${
                          p.completed ? 'bg-emerald-400' : 'bg-indigo-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-neutral-300 w-16 text-right tabular-nums">
                      {p.progress}/{q.target}
                    </span>
                  </div>
                </div>

                {/* Reward & Claim CTA */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0">
                  <div className="flex flex-wrap justify-end gap-1 text-[10px] font-mono">
                    {badges.map((b) => (
                      <span key={b} className="px-1.5 py-0.5 rounded bg-neutral-950 border border-neutral-800 text-amber-300">
                        {b}
                      </span>
                    ))}
                  </div>
                  {p.claimed ? (
                    <span className="text-[11px] font-bold text-emerald-400">✓ Reclamada</span>
                  ) : p.completed ? (
                    <button
                      onClick={() => onClaimQuest(q.id)}
                      className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-neutral-950 text-xs font-black uppercase cursor-pointer"
                    >
                      Reclamar
                    </button>
                  ) : (
                    <span className="text-[10px] text-neutral-500 font-bold uppercase">En curso</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
