import React, { useState } from 'react';
import { NpcEntity } from '../game/types';

interface NpcModalProps {
  npc: NpcEntity | null;
  blessingClaimed: boolean;
  riddleSolved?: boolean;
  onClose: () => void;
  onClaimBlessing: (npc: NpcEntity) => void;
  onAnswerRiddle?: (npc: NpcEntity, optionIndex: number) => { correct: boolean; message: string };
}

function getKindLabel(kind: NpcEntity['kind']): string {
  switch (kind) {
    case 'old_wizard': return 'Viejo Mago';
    case 'fallen_hero': return 'Héroe Caído';
    case 'philosopher': return 'Filósofo Intelectual';
    case 'astronomer': return 'Astrónomo Estelar';
    case 'scholar': return 'Erudito de Shy Wu Zar';
    default: return 'Sabio';
  }
}

function getNpcPortrait(kind: NpcEntity['kind']): string {
  switch (kind) {
    case 'old_wizard':
      return '/art/skins/mage.jpg';
    case 'fallen_hero':
      return '/art/skins/paladin.jpg';
    case 'philosopher':
      return '/art/skins/necromancer.jpg';
    case 'astronomer':
      return '/assets/ai/enchant_banner.jpg';
    case 'scholar':
    default:
      return '/art/skins/dwarf.jpg';
  }
}

export const NpcModal: React.FC<NpcModalProps> = ({
  npc,
  blessingClaimed,
  riddleSolved = false,
  onClose,
  onClaimBlessing,
  onAnswerRiddle,
}) => {
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null);
  const [portraitError, setPortraitError] = useState(false);

  React.useEffect(() => {
    setPortraitError(false);
  }, [npc?.id]);

  if (!npc) return null;

  const portraitUrl = getNpcPortrait(npc.kind);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 select-none">
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-neutral-950 rounded-3xl p-5 sm:p-6 shadow-2xl border-2 flex flex-col gap-4 text-neutral-100"
        style={{ borderColor: npc.accentColor }}
      >
        <div className="flex items-start justify-between gap-3 border-b border-neutral-800 pb-3">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-2xl overflow-hidden flex items-center justify-center text-2xl border shrink-0 bg-neutral-900"
              style={{ borderColor: npc.accentColor }}
            >
              {!portraitError ? (
                <img
                  src={portraitUrl}
                  alt={npc.name}
                  draggable={false}
                  onError={() => setPortraitError(true)}
                  className="w-full h-full object-cover object-top select-none"
                />
              ) : (
                <span>{npc.icon}</span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-white">{npc.name}</h2>
                {npc.isIntellectual && (
                  <span className="px-2 py-0.5 rounded bg-teal-950 border border-teal-500/70 text-teal-200 text-[10px] font-black uppercase">
                    Intelectual
                  </span>
                )}
              </div>
              <p className="text-xs font-bold" style={{ color: npc.accentColor }}>
                {npc.title} · {getKindLabel(npc.kind)}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setFeedback(null);
              onClose();
            }}
            aria-label="Cerrar diálogo"
            className="w-8 h-8 rounded-full bg-neutral-900 border border-neutral-700 text-neutral-400 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>

        <p className="text-sm text-neutral-100 leading-relaxed bg-neutral-900 border border-neutral-800 rounded-2xl p-3">
          “{npc.greeting}”
        </p>

        <div className="space-y-1.5">
          {npc.lore.map((line, idx) => (
            <p key={idx} className="text-xs text-neutral-300 leading-relaxed flex gap-2">
              <span style={{ color: npc.accentColor }}>✦</span>
              <span>{line}</span>
            </p>
          ))}
        </div>

        {/* Intellectual Riddle Section */}
        {npc.riddle && (
          <div className="rounded-2xl border border-teal-600/70 bg-teal-950/30 p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-teal-300 uppercase tracking-wider">
                🧠 Acertijo Intelectual
              </span>
              <span className="text-[11px] font-mono text-amber-300 font-bold">
                +{npc.riddle.rewardShards} 🌟 · +{npc.riddle.rewardGold} 🪙
              </span>
            </div>
            <p className="text-xs text-neutral-100 leading-relaxed">{npc.riddle.question}</p>

            {riddleSolved ? (
              <div className="rounded-xl bg-emerald-950/70 border border-emerald-500/70 px-3 py-2 text-xs text-emerald-200 font-semibold">
                ✓ Acertijo resuelto: {npc.riddle.explanation}
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {npc.riddle.options.map((opt, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      if (!onAnswerRiddle) return;
                      const res = onAnswerRiddle(npc, idx);
                      setFeedback(res);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-teal-400 text-xs font-semibold text-neutral-100 cursor-pointer transition-colors"
                  >
                    {idx + 1}. {opt}
                  </button>
                ))}
                {feedback && (
                  <div
                    className={`rounded-xl px-3 py-2 text-xs font-bold border ${
                      feedback.correct
                        ? 'bg-emerald-950/80 border-emerald-500 text-emerald-200'
                        : 'bg-rose-950/80 border-rose-500 text-rose-200'
                    }`}
                  >
                    {feedback.message}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="rounded-xl bg-indigo-950/50 border border-indigo-700/60 px-3 py-2 text-xs text-indigo-200">
          <strong>Consejo:</strong> {npc.advice}
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          {!blessingClaimed ? (
            <button
              onClick={() => onClaimBlessing(npc)}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-neutral-950 font-black text-xs uppercase cursor-pointer"
            >
              {npc.blessingLabel}
            </button>
          ) : (
            <span className="text-xs font-bold text-emerald-400 mr-auto">✓ Bendición recibida</span>
          )}
          <button
            onClick={() => {
              setFeedback(null);
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs uppercase cursor-pointer"
          >
            Despedirse
          </button>
        </div>
      </div>
    </div>
  );
};
