import React from 'react';
import { SystemMail } from '../game/types';
import { sound } from '../game/sound';

interface MailboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  mails: SystemMail[];
  onClaimMail: (mailId: string) => void;
  onClaimAll: () => void;
}

export const MailboxModal: React.FC<MailboxModalProps> = ({
  isOpen,
  onClose,
  mails,
  onClaimMail,
  onClaimAll
}) => {
  if (!isOpen) return null;

  const unclaimedCount = mails.filter(m => !m.claimed).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-none select-none">
      <div className="w-full max-w-lg bg-neutral-900 border-2 border-sky-600/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col text-neutral-100 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-gradient-to-r from-sky-950 to-neutral-900 px-5 py-3.5 border-b border-sky-800/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">📬✨</span>
            <div>
              <h2 className="text-base font-black tracking-wide text-sky-300">
                BUZÓN DE CORREO ({unclaimedCount} NUEVOS)
              </h2>
              <p className="text-xs text-sky-400/80">
                Mensajes del gremio, anuncios y paquetes de bienvenida
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white flex items-center justify-center font-bold text-sm cursor-pointer"
            aria-label="Cerrar Buzón"
          >
            ✕
          </button>
        </div>

        {/* Action Header */}
        <div className="bg-neutral-950/80 px-5 py-2.5 border-b border-neutral-800 flex items-center justify-between">
          <span className="text-xs text-neutral-400">
            {unclaimedCount > 0 ? `${unclaimedCount} recompensas listas` : 'Todos los correos leídos'}
          </span>
          {unclaimedCount > 0 && (
            <button
              onClick={() => {
                onClaimAll();
                sound.playLevelUp();
              }}
              className="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Reclamar Todo
            </button>
          )}
        </div>

        {/* Mails List */}
        <div className="p-5 max-h-[60vh] overflow-y-auto space-y-3">
          {mails.map((mail) => (
            <div
              key={mail.id}
              className={`p-4 rounded-2xl border transition-all ${
                mail.claimed
                  ? 'bg-neutral-950/40 border-neutral-800 opacity-70'
                  : 'bg-neutral-950/80 border-sky-700/60 shadow-lg'
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-1.5">
                <div>
                  <span className="text-[10px] text-sky-400 font-bold uppercase tracking-wider block">
                    De: {mail.sender} · {mail.date}
                  </span>
                  <h4 className="text-sm font-bold text-neutral-100">{mail.title}</h4>
                </div>
                {!mail.claimed ? (
                  <button
                    onClick={() => {
                      onClaimMail(mail.id);
                      sound.playPickup();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer shrink-0"
                  >
                    Reclamar
                  </button>
                ) : (
                  <span className="text-xs text-neutral-500 font-semibold shrink-0">
                    ✓ Reclamado
                  </span>
                )}
              </div>

              <p className="text-xs text-neutral-300 leading-relaxed mb-3">
                {mail.body}
              </p>

              {/* Reward Attachments */}
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-neutral-800/80 text-[11px] font-mono">
                <span className="text-neutral-400 text-[10px] uppercase font-sans">Adjuntos:</span>
                {mail.reward.gold && (
                  <span className="bg-yellow-950/60 text-yellow-300 px-2 py-0.5 rounded border border-yellow-800/50">
                    +{mail.reward.gold} 🪙 Oro
                  </span>
                )}
                {mail.reward.wood && (
                  <span className="bg-amber-950/60 text-amber-300 px-2 py-0.5 rounded border border-amber-800/50">
                    +{mail.reward.wood} 🪵 Madera
                  </span>
                )}
                {mail.reward.potions && (
                  <span className="bg-emerald-950/60 text-emerald-300 px-2 py-0.5 rounded border border-emerald-800/50">
                    +{mail.reward.potions} 🧪 Pociones
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="bg-neutral-950 px-5 py-3 border-t border-neutral-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            Volver al Juego
          </button>
        </div>
      </div>
    </div>
  );
};
