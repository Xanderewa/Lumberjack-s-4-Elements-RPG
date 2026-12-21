import React, { useRef, useState } from 'react';
import {
  FpsLimit,
  GRAPHICS_QUALITY_PRESETS,
  GameSettings,
  GraphicsQuality,
} from '../game/settings';
import { isNativeApp } from '../utils/androidBridge';
import { PWAInstallButton } from './PWAInstallButton';
import { assetPackManager } from '../game/assetPacks';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onStartEditControls: () => void;
  onResetControlsLayout: () => void;
  onSaveNow: () => boolean;
  onExportSave: () => void;
  onImportSave: (jsonText: string) => { ok: boolean; message: string };
  onResetProgress: () => void;
  onActivateSupremeCode?: (code: string) => { ok: boolean; message: string };
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onStartEditControls,
  onResetControlsLayout,
  onSaveNow,
  onExportSave,
  onImportSave,
  onResetProgress,
  onActivateSupremeCode,
}) => {
  const [tab, setTab] = useState<'graphics' | 'audio' | 'controls' | 'storage'>('graphics');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showSecretPanel, setShowSecretPanel] = useState(false);
  const [secretInput, setSecretInput] = useState('');
  const [packTick, setPackTick] = useState(0);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;
  const memStats = assetPackManager.getMemoryStats();
  void packTick;

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2800);
  };

  const fpsOptions: Array<{ value: FpsLimit; label: string }> = [
    { value: 30, label: '30 FPS' },
    { value: 60, label: '60 FPS' },
    { value: 120, label: '120 FPS' },
    { value: 0, label: 'Sin límite' },
  ];

  const qualityKeys: GraphicsQuality[] = ['low', 'medium', 'high', 'ultra'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/82 select-none">
      <div className="w-full max-w-2xl max-h-[90vh] bg-neutral-950 border border-neutral-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-neutral-100">
        {/* Header */}
        <div className="px-4 py-3 border-b border-neutral-800 bg-neutral-900 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Ajustes del Juego</h2>
            <p className="text-[11px] text-neutral-400">
              Rendimiento, gráficos, posición de controles y guardado en el navegador
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center text-sm font-bold cursor-pointer"
            aria-label="Cerrar Ajustes"
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-neutral-800 bg-neutral-900/50 overflow-x-auto">
          {[
            { id: 'graphics', label: 'FPS y Gráficos' },
            { id: 'audio', label: 'Audio y Memoria' },
            { id: 'controls', label: 'Controles' },
            { id: 'storage', label: 'Guardado' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as 'graphics' | 'audio' | 'controls' | 'storage')}
              className={`flex-1 py-2.5 px-2 text-xs font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'border-amber-400 text-amber-300 bg-neutral-900'
                  : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-4 flex flex-col gap-4 overflow-y-auto flex-1">
          {feedback && (
            <div className="bg-emerald-950 border border-emerald-600 text-emerald-200 text-xs font-semibold rounded-xl px-3 py-2">
              {feedback}
            </div>
          )}

          {tab === 'graphics' && (
            <div className="flex flex-col gap-4">
              <div>
                <div className="text-xs font-bold text-neutral-200 mb-2">Límite de FPS</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {fpsOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => onUpdateSettings({ ...settings, fpsLimit: opt.value })}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                        settings.fpsLimit === opt.value
                          ? 'bg-amber-500 text-neutral-950 border-amber-300'
                          : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:border-neutral-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-neutral-200 mb-2">Calidad Gráfica 3D</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {qualityKeys.map((q) => (
                    <button
                      key={q}
                      onClick={() => onUpdateSettings({ ...settings, graphicsQuality: q })}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                        settings.graphicsQuality === q
                          ? 'bg-sky-500 text-neutral-950 border-sky-300'
                          : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:border-neutral-600'
                      }`}
                    >
                      {GRAPHICS_QUALITY_PRESETS[q].label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-neutral-400 mt-1.5">
                  {GRAPHICS_QUALITY_PRESETS[settings.graphicsQuality].desc}
                </p>
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold text-neutral-200 mb-2">
                  <span>Distancia de chunks (Lava Infernal)</span>
                  <span className="font-mono tabular-nums text-orange-300">
                    {settings.chunkRenderDistance} ({(settings.chunkRenderDistance * 2 + 1) ** 2} chunks)
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {([1, 2, 3] as Array<1 | 2 | 3>).map((d) => (
                    <button
                      key={d}
                      onClick={() => onUpdateSettings({ ...settings, chunkRenderDistance: d })}
                      className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        settings.chunkRenderDistance === d
                          ? 'bg-orange-500 text-neutral-950 border-orange-300'
                          : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:border-neutral-600'
                      }`}
                    >
                      {d === 1 ? 'Corta (3×3)' : d === 2 ? 'Media (5×5)' : 'Amplia (7×7)'}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between bg-neutral-900 border border-neutral-800 rounded-xl px-3.5 py-2.5 cursor-pointer">
                <div>
                  <div className="text-xs font-bold text-neutral-200">Mostrar contador de FPS</div>
                  <div className="text-[11px] text-neutral-400">Muestra los cuadros por segundo en tiempo real.</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showFpsCounter}
                  onChange={(e) => onUpdateSettings({ ...settings, showFpsCounter: e.target.checked })}
                  className="w-4 h-4 accent-amber-400"
                />
              </label>
            </div>
          )}

          {tab === 'audio' && (
            <div className="flex flex-col gap-3">
              <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-3.5 flex flex-col gap-3">
                <div className="text-xs font-black uppercase text-amber-300">🎵 Audio y Banda Sonora Medieval</div>

                <label className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-bold text-neutral-200">
                    <span>Volumen General</span>
                    <span className="font-mono text-amber-300 tabular-nums">{Math.round(settings.soundVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.soundVolume}
                    onChange={(e) => onUpdateSettings({ ...settings, soundVolume: parseFloat(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-bold text-neutral-200">
                    <span>Música Medieval (Laúd, Flauta y Bodhrán)</span>
                    <span className="font-mono text-emerald-300 tabular-nums">{Math.round((settings.musicVolume ?? 0.85) * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.musicVolume ?? 0.85}
                    onChange={(e) => onUpdateSettings({ ...settings, musicVolume: parseFloat(e.target.value) })}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-bold text-neutral-200">
                    <span>Efectos (Tala, Minería, Horno, Combate)</span>
                    <span className="font-mono text-sky-300 tabular-nums">{Math.round((settings.sfxVolume ?? 0.92) * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.sfxVolume ?? 0.92}
                    onChange={(e) => onUpdateSettings({ ...settings, sfxVolume: parseFloat(e.target.value) })}
                    className="w-full accent-sky-400"
                  />
                </label>
              </div>

              <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black uppercase text-sky-300">
                      💾 Gestor de Paquetes (~{(memStats.catalogTargetMb / 1024).toFixed(2)} GB)
                    </div>
                    <div className="text-[10px] text-neutral-400">
                      Carga modular por zona con expulsión automática para mantener 60 FPS en móvil.
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      const evicted = assetPackManager.clearCache('zar_du_base');
                      setPackTick((t) => t + 1);
                      notify(evicted.length > 0 ? `Caché liberada (${evicted.length} paquetes descargados).` : 'La memoria ya está optimizada.');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-[10px] font-black cursor-pointer whitespace-nowrap"
                  >
                    Liberar Caché
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-mono">
                  <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-1.5">
                    <div className="text-neutral-400">Paquetes</div>
                    <div className="text-white font-bold">{memStats.loadedCount}/{memStats.totalPackCount}</div>
                  </div>
                  <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-1.5">
                    <div className="text-neutral-400">RAM Activa</div>
                    <div className="text-emerald-300 font-bold">{memStats.activeRuntimeMb} / {memStats.budgetMb} MB</div>
                  </div>
                  <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-1.5">
                    <div className="text-neutral-400">Catálogo HD</div>
                    <div className="text-amber-300 font-bold">{memStats.catalogTargetMb} MB</div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 pt-1">
                  {memStats.loadedPacks.map((p) => (
                    <span
                      key={p.id}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border ${
                        p.pinned
                          ? 'bg-emerald-950/70 border-emerald-700 text-emerald-200'
                          : 'bg-neutral-950 border-neutral-700 text-neutral-300'
                      }`}
                    >
                      {p.pinned ? '📌 ' : ''}{p.name} ({p.runtimeMb} MB)
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'controls' && (
            <div className="flex flex-col gap-4">
              <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-white">Mover Controles en Pantalla</div>
                  <div className="text-[11px] text-neutral-400 mt-0.5">
                    Arrastra el joystick, botones de habilidad y ataque adonde te resulte más cómodo.
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => {
                      onClose();
                      onStartEditControls();
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    Mover Controles
                  </button>
                  <button
                    onClick={() => {
                      onResetControlsLayout();
                      notify('Posiciones restablecidas al diseño horizontal estándar.');
                    }}
                    className="px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Restablecer
                  </button>
                </div>
              </div>

              <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-3.5 flex flex-col gap-2">
                <div className="flex justify-between text-xs font-bold text-neutral-200">
                  <span>Tamaño de botones táctiles</span>
                  <span className="font-mono tabular-nums text-amber-300">{Math.round(settings.controlsScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.35}
                  step={0.05}
                  value={settings.controlsScale}
                  onChange={(e) => onUpdateSettings({ ...settings, controlsScale: parseFloat(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </div>

              <label className="flex items-center justify-between bg-neutral-900 border border-neutral-800 rounded-xl px-3.5 py-2.5 cursor-pointer">
                <div>
                  <div className="text-xs font-bold text-neutral-200">Mostrar controles táctiles</div>
                  <div className="text-[11px] text-neutral-400">Oculta el joystick y botones si juegas solo con teclado.</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showTouchControls}
                  onChange={(e) => onUpdateSettings({ ...settings, showTouchControls: e.target.checked })}
                  className="w-4 h-4 accent-amber-400"
                />
              </label>
            </div>
          )}

          {tab === 'storage' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 bg-neutral-900 border border-neutral-800 rounded-xl px-3.5 py-2.5">
                <div>
                  <div className="text-xs font-bold text-neutral-200">
                    {isNativeApp() ? 'Modo APK Android Nativo' : 'Modo Web / App Offline (PWA)'}
                  </div>
                  <div className="text-[11px] text-neutral-400">
                    {isNativeApp()
                      ? 'Ejecutando con recursos locales empaquetados para Android.'
                      : 'Caché sin conexión activa y guardado local persistente.'}
                  </div>
                </div>
                <PWAInstallButton compact />
              </div>

              <label className="flex items-center justify-between bg-neutral-900 border border-neutral-800 rounded-xl px-3.5 py-2.5 cursor-pointer">
                <div>
                  <div className="text-xs font-bold text-neutral-200">Guardado automático en el navegador</div>
                  <div className="text-[11px] text-neutral-400">Conserva nivel, inventario, misiones y chunks explorados.</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoSaveEnabled}
                  onChange={(e) => onUpdateSettings({ ...settings, autoSaveEnabled: e.target.checked })}
                  className="w-4 h-4 accent-emerald-400"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    const ok = onSaveNow();
                    notify(ok ? 'Progreso guardado correctamente en el navegador.' : 'No se pudo guardar en el navegador.');
                  }}
                  className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  Guardar Progreso Ahora
                </button>
                <button
                  onClick={() => {
                    onExportSave();
                    notify('Copia de seguridad descargada.');
                  }}
                  className="py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                >
                  Descargar Copia (.json)
                </button>
              </div>

              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      const res = onImportSave(String(reader.result || ''));
                      notify(res.message);
                    };
                    reader.readAsText(f);
                    e.target.value = '';
                  }}
                />
                <button
                  onClick={() => fileRef.current?.click()}
                  className="w-full py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-100 text-xs font-bold cursor-pointer"
                >
                  Importar Copia de Seguridad (.json)
                </button>
              </div>

              <div className="border-t border-neutral-800 pt-3 mt-1">
                {!confirmReset ? (
                  <button
                    onClick={() => setConfirmReset(true)}
                    className="w-full py-2 px-4 rounded-xl bg-red-950/70 hover:bg-red-900/80 border border-red-800 text-red-300 text-xs font-bold cursor-pointer"
                  >
                    Reiniciar Partida Guardada
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-2 bg-red-950 border border-red-600 rounded-xl p-2.5">
                    <span className="text-xs text-red-200 font-semibold">¿Borrar todo el progreso guardado?</span>
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => {
                          onResetProgress();
                          setConfirmReset(false);
                          notify('Progreso reiniciado.');
                        }}
                        className="px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Sí, borrar
                      </button>
                      <button
                        onClick={() => setConfirmReset(false)}
                        className="px-3 py-1 rounded-lg bg-neutral-800 text-neutral-200 text-xs font-bold cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {onActivateSupremeCode && (
                <div className="border-t border-neutral-800/70 pt-2">
                  <button
                    onClick={() => setShowSecretPanel((v) => !v)}
                    className="text-[10px] text-neutral-500 hover:text-amber-300 font-semibold cursor-pointer"
                  >
                    {showSecretPanel ? '▾ Ocultar código de maestro' : '▸ Código de Maestro (Pruebas)'}
                  </button>
                  {showSecretPanel && (
                    <div className="mt-2 flex gap-2">
                      <input
                        type="text"
                        value={secretInput}
                        onChange={(e) => setSecretInput(e.target.value)}
                        placeholder="Ingresa el código secreto..."
                        className="flex-1 rounded-lg bg-neutral-900 border border-neutral-700 px-3 py-1.5 text-xs text-amber-200 focus:outline-none focus:border-amber-400"
                      />
                      <button
                        onClick={() => {
                          const res = onActivateSupremeCode(secretInput);
                          notify(res.message);
                          if (res.ok) setSecretInput('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-neutral-950 text-xs font-black cursor-pointer"
                      >
                        Activar
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
