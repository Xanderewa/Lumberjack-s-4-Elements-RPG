import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { isNativeApp } from '../utils/androidBridge';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isNativeApp() || isInstalled) return null;

  if (isIOS) {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowIOSGuide((v) => !v)}
          className={`${
            compact ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2 text-xs'
          } rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-amber-500/70 text-amber-200 font-bold cursor-pointer`}
        >
          📲 Instalar App
        </button>
        {showIOSGuide && (
          <div className="absolute right-0 bottom-full mb-2 w-64 bg-neutral-950 border border-amber-400 rounded-2xl p-3 shadow-2xl text-left text-[11px] text-neutral-200 z-50">
            <div className="flex items-center justify-between mb-1">
              <strong className="text-amber-300">Instalar en iPhone / iPad</strong>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="text-neutral-400 hover:text-white font-bold cursor-pointer"
                aria-label="Cerrar guía"
              >
                ✕
              </button>
            </div>
            <p className="text-neutral-300 leading-relaxed">
              Toca el botón <strong>Compartir</strong> en Safari y elige <strong>&quot;Añadir a pantalla de inicio&quot;</strong> para jugar a pantalla completa.
            </p>
          </div>
        )}
      </div>
    );
  }

  if (!canInstall) return null;

  return (
    <button
      type="button"
      onClick={() => {
        void promptInstall();
      }}
      className={`${
        compact ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2 text-xs'
      } rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-black cursor-pointer shadow-lg`}
    >
      📲 Instalar en Android / PC
    </button>
  );
};
