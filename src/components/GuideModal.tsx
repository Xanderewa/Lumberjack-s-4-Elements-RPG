import React, { useState } from 'react';
import { HERO_SKINS } from '../game/skins';
import {
  PORTAL_LOADING_THEMES,
  PORTAL_MIN_LEVELS,
  PROLOGUE_STEPS,
  getPrologueStepValue,
} from '../game/prologue';
import { DungeonId, PlayerStats } from '../game/types';
import { sound } from '../game/sound';

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: PlayerStats;
  onOpenStory: () => void;
  onRestartTutorial: () => void;
  onSkipTutorial: () => void;
}

type GuideTab = 'tutorial' | 'controls' | 'reactions' | 'forge' | 'portals' | 'skins';

const GUIDE_PORTAL_ORDER: DungeonId[] = [
  'subterranean',
  'lava',
  'fire',
  'imagination',
  'ice',
  'infernal_lands',
  'infernal',
  'cosmic_void',
];

const TIER_LABEL: Record<string, { text: string; color: string }> = {
  basico: { text: 'Básico', color: '#34d399' },
  intermedio: { text: 'Intermedio', color: '#fbbf24' },
  avanzado: { text: 'Avanzado', color: '#c084fc' },
};

export const GuideModal: React.FC<GuideModalProps> = ({
  isOpen,
  onClose,
  stats,
  onOpenStory,
  onRestartTutorial,
  onSkipTutorial,
}) => {
  const [tab, setTab] = useState<GuideTab>('tutorial');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  if (!isOpen) return null;

  const prologue = stats.prologue;
  const completedSteps = PROLOGUE_STEPS.filter(
    (s) => getPrologueStepValue(prologue, s.id) >= s.target
  ).length;

  const switchTab = (next: GuideTab) => {
    sound.playUiClick();
    setTab(next);
  };

  return (
    <div
      data-testid="guide-modal"
      className="fixed inset-0 z-[65] flex items-center justify-center p-2 sm:p-4 bg-black/82 select-none"
    >
      <div className="w-full max-w-3xl bg-neutral-950 border-2 border-sky-500/80 rounded-2xl sm:rounded-3xl p-3 sm:p-5 shadow-2xl flex flex-col gap-2 sm:gap-3 text-neutral-100 max-h-[96dvh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-neutral-800 pb-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xl sm:text-2xl">📘</span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black uppercase text-sky-300 leading-tight truncate">
                Guía e Instrucciones de Zan Dur
              </h2>
              <p className="hidden sm:block text-[11px] text-neutral-400">
                Todo lo que necesitas desde tus primeros pasos hasta los jefes del Vacío Cósmico.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar Guía"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-neutral-900 border border-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1.5 border-b border-neutral-800 shrink-0 whitespace-nowrap">
          {(
            [
              ['tutorial', '📜 Tutorial'],
              ['controls', '🎮 Controles'],
              ['reactions', '⚡ Reacciones & Cocina'],
              ['forge', '⚒️ Forja y +Nv'],
              ['portals', '🌋 Portales y Jefes'],
              ['skins', '🎭 10 Skins'],
            ] as Array<[GuideTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => switchTab(id)}
              className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-bold cursor-pointer shrink-0 ${
                tab === id
                  ? 'bg-sky-600 text-white'
                  : 'bg-neutral-900 text-neutral-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-2.5">
          {tab === 'tutorial' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-950/55 border border-emerald-700/70 rounded-2xl p-3">
                <div>
                  <strong className="text-xs sm:text-sm text-emerald-300 block">
                    Progreso del Tutorial: {completedSteps}/{PROLOGUE_STEPS.length}
                  </strong>
                  <span className="text-[10px] sm:text-[11px] text-neutral-300">
                    {prologue.completed
                      ? '¡Completado! Ya dominas las mecánicas clave.'
                      : prologue.skipped
                        ? 'Tutorial en pausa. Puedes reactivarlo cuando quieras.'
                        : 'La flecha dorada 3D y los focos te guían paso a paso.'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      sound.playUiClick();
                      onOpenStory();
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-emerald-600 text-emerald-200 text-[10px] font-bold cursor-pointer"
                  >
                    📖 Historia
                  </button>
                  {!prologue.completed && !prologue.skipped ? (
                    <button
                      onClick={() => {
                        sound.playUiClick();
                        onSkipTutorial();
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-600 text-neutral-300 text-[10px] font-bold cursor-pointer"
                    >
                      Saltar
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        sound.playUiClick();
                        onRestartTutorial();
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 text-[10px] font-black cursor-pointer"
                    >
                      Repetir Tutorial
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {PROLOGUE_STEPS.map((step) => {
                  const val = Math.min(step.target, getPrologueStepValue(prologue, step.id));
                  const done = val >= step.target;
                  const meta = TIER_LABEL[step.tier];
                  return (
                    <div
                      key={step.id}
                      className={`p-2.5 rounded-xl border text-[11px] flex flex-col gap-1 ${
                        done
                          ? 'bg-emerald-950/35 border-emerald-700/60'
                          : 'bg-neutral-900/90 border-neutral-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white truncate">
                          {done ? '✅' : step.icon} {step.index + 1}. {step.title}
                        </span>
                        <span
                          className="text-[9px] font-black uppercase shrink-0"
                          style={{ color: meta.color }}
                        >
                          {meta.text}
                        </span>
                      </div>
                      <p className="text-[10px] text-neutral-300 leading-snug">{step.hintMessage}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'controls' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-3 space-y-1.5">
                <h3 className="font-black text-amber-300 uppercase text-xs">⌨️ Teclado (PC)</h3>
                <p><strong className="text-white">WASD / Flechas:</strong> Moverse por Zan Dur</p>
                <p><strong className="text-white">Espacio:</strong> Atacar, talar, picar o pescar</p>
                <p><strong className="text-white">1 / 2 / 3 / 4:</strong> Espada, Hacha, Pico y Caña</p>
                <p><strong className="text-white">E:</strong> Giro de Hacha 360° (doble golpe)</p>
                <p><strong className="text-white">F:</strong> Magia Elemental en área (según espada)</p>
                <p><strong className="text-white">G:</strong> Escudo + Nova Glacial expansiva</p>
                <p><strong className="text-white">Q / Shift:</strong> Dash Táctico con esquiva</p>
                <p><strong className="text-white">R:</strong> Definitiva de Clase (Tajo, Martillo o Nova)</p>
                <p><strong className="text-white">N:</strong> Hablar con NPCs / Entrar a casas</p>
                <p><strong className="text-white">C / I / J / M:</strong> Forja, Mochila, Misiones y Mapa</p>
                <p><strong className="text-white">V:</strong> Cambiar cámara 3D (Iso / Cerca)</p>
              </div>
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-3 space-y-1.5">
                <h3 className="font-black text-emerald-300 uppercase text-xs">📱 Táctil (Móvil Horizontal)</h3>
                <p><strong className="text-white">Joystick Izquierdo:</strong> Movimiento fluido 360°</p>
                <p><strong className="text-white">Mantener Acción (⚔️):</strong> Ataque y tala continua</p>
                <p><strong className="text-white">5 Habilidades:</strong> Dash, Definitiva, Escudo, Magia y Giro con recarga visible</p>
                <p><strong className="text-white">Botón Ajustes (⚙️):</strong> Mueve los controles, cambia FPS y calidad 3D</p>
                <p><strong className="text-white">Botón Música (🎵):</strong> Activa o silencia la banda sonora</p>
                <p><strong className="text-white">Minimapa:</strong> Tócalo para abrir Shy Wu Zar y fijar rumbo</p>
              </div>
            </div>
          )}

          {tab === 'reactions' && (
            <div className="space-y-2.5 text-[11px]" data-testid="guide-reactions-tab">
              <div className="relative rounded-2xl overflow-hidden border border-amber-500/60 bg-neutral-950">
                <img
                  src="/assets/ai/reactions_banner.jpg"
                  alt="Reacciones Elementales de Zan Dur"
                  className="w-full h-32 sm:h-40 object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent flex flex-col justify-end p-2.5 sm:p-3">
                  <strong className="text-xs sm:text-sm font-black uppercase text-amber-300">
                    ⚡ Combos Tácticos y Reacciones Elementales
                  </strong>
                  <span className="text-[10px] text-neutral-200">
                    Encadena 3 golpes rápidos (1.0× → 1.18× → ¡REMATE ×3 1.68×!) y combina elementos para desatar explosiones en área.
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="rounded-xl bg-[#1b1410] border border-sky-400/50 p-2.5">
                  <strong className="text-sky-200 block text-xs">💨 ¡VAPOR! (Fuego + Hielo)</strong>
                  <span className="text-[10px] text-neutral-300">Daño ×1.75 en área (88px) y aturdimiento de 0.6s.</span>
                </div>
                <div className="rounded-xl bg-[#1b1410] border border-orange-400/50 p-2.5">
                  <strong className="text-orange-300 block text-xs">💥 ¡EXPLOSIÓN! (Fuego + Veneno)</strong>
                  <span className="text-[10px] text-neutral-300">Daño ×2.10 explosivo (105px) y aturdimiento de 1.0s.</span>
                </div>
                <div className="rounded-xl bg-[#1b1410] border border-cyan-400/50 p-2.5">
                  <strong className="text-cyan-200 block text-xs">❄️ ¡QUEBRADURA! (Hielo + Choque)</strong>
                  <span className="text-[10px] text-neutral-300">Daño ×1.90 cortante (72px) y aturdimiento de 1.2s.</span>
                </div>
                <div className="rounded-xl bg-[#1b1410] border border-lime-400/50 p-2.5">
                  <strong className="text-lime-300 block text-xs">☣️ ¡CORROSIÓN! (Veneno + Choque)</strong>
                  <span className="text-[10px] text-neutral-300">Daño ×1.70 tóxico (78px) y aturdimiento de 0.5s.</span>
                </div>
              </div>
              <div className="rounded-xl bg-amber-950/35 border border-amber-600/50 p-2.5 text-[10px] text-neutral-200 leading-snug">
                <strong className="text-amber-300">🍲 Supervivencia Real (Hambre, Sed y Temperatura):</strong>{' '}
                Mantén tu barra de hambre (🍖) y sed (💧) arriba cocinando en una <strong>Hoguera</strong> o pulsando <strong>[O]</strong>. Usa <strong>[Q]</strong> para esquivar los anillos rojos 3D de los jefes y descansa en una <strong>Cama</strong> para avanzar hasta el amanecer con HP/MP completos.
              </div>
              <div className="relative rounded-2xl overflow-hidden border border-violet-500/60 bg-neutral-950">
                <img
                  src="/assets/ai/enchant_banner.jpg"
                  alt="Altar de Runas y Gremio"
                  className="w-full h-24 sm:h-28 object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/35 to-transparent flex flex-col justify-end p-2.5">
                  <strong className="text-[11px] font-black uppercase text-violet-300">
                    🔮 Runas [L] · 📖 Bestiario [Y] · 🏛️ Gremio [Z]
                  </strong>
                  <span className="text-[9.5px] text-neutral-200">
                    Inscribe runas elementales (Fuego, Hielo, Tormenta, Vacío), reclama recompensas del Bestiario y completa contratos diarios bajo lluvia, tormenta o ventisca.
                  </span>
                </div>
              </div>
            </div>
          )}

          {tab === 'forge' && (
            <div className="space-y-2.5 text-[11px]">
              <div className="bg-amber-950/35 border border-amber-700/70 rounded-2xl p-3 space-y-1">
                <h3 className="font-black text-amber-300 uppercase text-xs">⚒️ Supervivencia y Forja (+0 a +10)</h3>
                <p className="text-neutral-200 leading-relaxed">
                  Al estilo Terraria y Minecraft, comienza talando madera y picando piedra/hierro cerca de La Forja. Luego invierte <strong>oro, diamantes (💠), estrellas (⭐)</strong> y <strong>núcleos de jefes</strong> en la pestaña <strong>Mejorar (+Nv)</strong>.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <strong className="text-cyan-300 block mb-0.5">💠 Diamantes</strong>
                  <span className="text-[10px] text-neutral-300">Se encuentran en vetas profundas, cofres, dragones y jefes elementales.</span>
                </div>
                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <strong className="text-amber-200 block mb-0.5">⭐ Estrellas</strong>
                  <span className="text-[10px] text-neutral-300">Cae de jefes, misiones, eventos aleatorios y el cierre del tutorial.</span>
                </div>
                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <strong className="text-fuchsia-300 block mb-0.5">🔥 Núcleos de Jefe</strong>
                  <span className="text-[10px] text-neutral-300">Necesarios desde +4 hasta +10: Magma, Ascua, Glacial, Alma y Vacío.</span>
                </div>
              </div>
            </div>
          )}

          {tab === 'portals' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {GUIDE_PORTAL_ORDER.map((id) => {
                const theme = PORTAL_LOADING_THEMES[id];
                const minLv = PORTAL_MIN_LEVELS[id];
                const unlocked = stats.level >= minLv;
                return (
                  <div
                    key={id}
                    className="p-2.5 rounded-xl bg-neutral-900 border flex items-start gap-2.5"
                    style={{ borderColor: unlocked ? `${theme.accentColor}99` : '#27272a' }}
                  >
                    <span className="text-2xl shrink-0">{theme.icon}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-xs text-white truncate">{theme.title}</strong>
                        <span
                          className={`text-[9px] font-mono font-black px-1.5 py-0.5 rounded shrink-0 ${
                            unlocked
                              ? 'bg-emerald-950 text-emerald-300'
                              : 'bg-red-950 text-red-300'
                          }`}
                        >
                          Nv.{minLv}+
                        </span>
                      </div>
                      <p className="text-[10px] text-neutral-400">Guardián: {theme.bossName}</p>
                      <p className="text-[10px] text-neutral-300 mt-0.5 leading-snug">{theme.tip}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'skins' && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {HERO_SKINS.map((skin) => {
                const owned = stats.unlockedSkins?.includes(skin.id);
                const failed = brokenImages[skin.id];
                return (
                  <div
                    key={skin.id}
                    className="rounded-xl overflow-hidden bg-neutral-900 border flex flex-col"
                    style={{ borderColor: owned ? skin.accentColor : '#27272a' }}
                  >
                    <div className="aspect-square w-full bg-neutral-950 relative overflow-hidden">
                      {!failed ? (
                        <img
                          src={skin.portraitUrl}
                          alt={skin.name}
                          referrerPolicy="no-referrer"
                          onError={() => setBrokenImages((p) => ({ ...p, [skin.id]: true }))}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center text-3xl"
                          style={{
                            background: `linear-gradient(135deg, ${skin.shirtColor} 0%, #09090b 100%)`,
                          }}
                        >
                          {skin.icon}
                        </div>
                      )}
                      <span
                        className={`absolute top-1 right-1 px-1 py-0.5 rounded text-[8px] font-black uppercase ${
                          owned
                            ? 'bg-emerald-950/90 text-emerald-300'
                            : 'bg-neutral-950/90 text-amber-300'
                        }`}
                      >
                        {owned ? 'Tuya' : `${skin.cost}🪙`}
                      </span>
                    </div>
                    <div className="p-1.5 text-center">
                      <strong className="text-[10px] text-white block truncate">{skin.name}</strong>
                      <span className="text-[9px] block truncate" style={{ color: skin.accentColor }}>
                        {skin.role}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
