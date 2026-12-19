import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import type { GameMode } from '../game/types';

export type AndroidBackAction =
  | 'close_modal'
  | 'resume_game'
  | 'pause_game'
  | 'exit_app';

export interface AndroidBackContext {
  anyModalOpen: boolean;
  gameState: GameMode;
}

/**
 * Pure decision helper for the Android hardware Back button.
 * 1. Any open modal/editor -> close modals
 * 2. Active gameplay -> pause
 * 3. Paused screen -> resume
 * 4. Title / Fallen / Victory -> exit native Android app cleanly
 */
export function resolveAndroidBackAction(ctx: AndroidBackContext): AndroidBackAction {
  if (ctx.anyModalOpen) return 'close_modal';
  if (ctx.gameState === 'playing') return 'pause_game';
  if (ctx.gameState === 'paused') return 'resume_game';
  return 'exit_app';
}

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getNativePlatform(): string {
  try {
    return Capacitor.getPlatform();
  } catch {
    return 'web';
  }
}

export interface AndroidLifecycleCallbacks {
  getContext: () => AndroidBackContext;
  onCloseModals: () => void;
  onPauseGame: () => void;
  onResumeGame: () => void;
  onBackgroundSave: () => void;
}

/**
 * Wires Capacitor Android hardware Back button and app background/foreground state.
 * Safe no-op in regular browser sessions.
 */
export function setupAndroidLifecycle(callbacks: AndroidLifecycleCallbacks): () => void {
  if (!isNativeApp()) {
    return () => {};
  }

  let disposed = false;
  const handles: Array<{ remove: () => Promise<void> }> = [];

  void CapApp.addListener('backButton', () => {
    const action = resolveAndroidBackAction(callbacks.getContext());
    switch (action) {
      case 'close_modal':
        callbacks.onCloseModals();
        break;
      case 'pause_game':
        callbacks.onPauseGame();
        break;
      case 'resume_game':
        callbacks.onResumeGame();
        break;
      case 'exit_app':
        callbacks.onBackgroundSave();
        void CapApp.exitApp();
        break;
    }
  }).then((h) => {
    if (disposed) {
      void h.remove();
    } else {
      handles.push(h);
    }
  });

  void CapApp.addListener('appStateChange', ({ isActive }) => {
    if (!isActive) {
      callbacks.onBackgroundSave();
      const ctx = callbacks.getContext();
      if (ctx.gameState === 'playing') {
        callbacks.onPauseGame();
      }
    }
  }).then((h) => {
    if (disposed) {
      void h.remove();
    } else {
      handles.push(h);
    }
  });

  return () => {
    disposed = true;
    for (const h of handles) {
      void h.remove();
    }
  };
}
