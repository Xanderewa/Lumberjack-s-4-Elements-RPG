export type FpsLimit = 30 | 60 | 120 | 0; // 0 = Sin límite
export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export interface ControlOffset {
  x: number; // px offset from default anchor
  y: number; // px offset from default anchor
}

export interface ControlsLayout {
  joystick: ControlOffset;
  quickActions: ControlOffset;
  attack: ControlOffset;
  whirlwind: ControlOffset;
  magic: ControlOffset;
  iceShield: ControlOffset;
  dash: ControlOffset;
  ultimate: ControlOffset;
}

export interface GameSettings {
  fpsLimit: FpsLimit;
  graphicsQuality: GraphicsQuality;
  chunkRenderDistance: 1 | 2 | 3; // radius in chunks around player
  controlsScale: number; // 0.75 to 1.35
  showTouchControls: boolean;
  autoSaveEnabled: boolean;
  soundVolume: number; // 0 to 1 (Volumen general)
  musicVolume: number; // 0 to 1 (Música medieval)
  sfxVolume: number; // 0 to 1 (Efectos de sonido)
  showFpsCounter: boolean;
  controlsLayout: ControlsLayout;
}

export const SETTINGS_STORAGE_KEY = 'lumberjacks_quest_settings_v1';

export const DEFAULT_CONTROLS_LAYOUT: ControlsLayout = {
  joystick: { x: 0, y: 0 },
  quickActions: { x: 0, y: 0 },
  attack: { x: 0, y: 0 },
  whirlwind: { x: 0, y: 0 },
  magic: { x: 0, y: 0 },
  iceShield: { x: 0, y: 0 },
  dash: { x: 0, y: 0 },
  ultimate: { x: 0, y: 0 },
};

export function createDefaultSettings(): GameSettings {
  return {
    fpsLimit: 60,
    graphicsQuality: 'high',
    chunkRenderDistance: 2,
    controlsScale: 1.0,
    showTouchControls: true,
    autoSaveEnabled: true,
    soundVolume: 0.88,
    musicVolume: 0.85,
    sfxVolume: 0.92,
    showFpsCounter: false,
    controlsLayout: {
      joystick: { ...DEFAULT_CONTROLS_LAYOUT.joystick },
      quickActions: { ...DEFAULT_CONTROLS_LAYOUT.quickActions },
      attack: { ...DEFAULT_CONTROLS_LAYOUT.attack },
      whirlwind: { ...DEFAULT_CONTROLS_LAYOUT.whirlwind },
      magic: { ...DEFAULT_CONTROLS_LAYOUT.magic },
      iceShield: { ...DEFAULT_CONTROLS_LAYOUT.iceShield },
      dash: { ...DEFAULT_CONTROLS_LAYOUT.dash },
      ultimate: { ...DEFAULT_CONTROLS_LAYOUT.ultimate },
    },
  };
}

export function loadSettings(): GameSettings {
  const defaults = createDefaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...defaults,
      ...parsed,
      chunkRenderDistance:
        parsed.chunkRenderDistance === 1 || parsed.chunkRenderDistance === 2 || parsed.chunkRenderDistance === 3
          ? parsed.chunkRenderDistance
          : defaults.chunkRenderDistance,
      controlsScale:
        typeof parsed.controlsScale === 'number'
          ? Math.min(1.35, Math.max(0.75, parsed.controlsScale))
          : defaults.controlsScale,
      soundVolume:
        typeof parsed.soundVolume === 'number'
          ? Math.min(1, Math.max(0, parsed.soundVolume))
          : defaults.soundVolume,
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? Math.min(1, Math.max(0, parsed.musicVolume))
          : defaults.musicVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? Math.min(1, Math.max(0, parsed.sfxVolume))
          : defaults.sfxVolume,
      controlsLayout: {
        joystick: parsed.controlsLayout?.joystick || { x: 0, y: 0 },
        quickActions: parsed.controlsLayout?.quickActions || { x: 0, y: 0 },
        attack: parsed.controlsLayout?.attack || { x: 0, y: 0 },
        whirlwind: parsed.controlsLayout?.whirlwind || { x: 0, y: 0 },
        magic: parsed.controlsLayout?.magic || { x: 0, y: 0 },
        iceShield: parsed.controlsLayout?.iceShield || { x: 0, y: 0 },
        dash: parsed.controlsLayout?.dash || { x: 0, y: 0 },
        ultimate: parsed.controlsLayout?.ultimate || { x: 0, y: 0 },
      },
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: GameSettings): boolean {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

export const GRAPHICS_QUALITY_PRESETS: Record<
  GraphicsQuality,
  {
    label: string;
    desc: string;
    pixelRatioCap: number;
    shadows: boolean;
    fogDensityScale: number;
    particleCap: number;
    exposure: number;
  }
> = {
  low: {
    label: 'Baja',
    desc: 'Máximo rendimiento en dispositivos sencillos. Sin sombras dinámicas.',
    pixelRatioCap: 0.85,
    shadows: false,
    fogDensityScale: 1.25,
    particleCap: 220,
    exposure: 0.96,
  },
  medium: {
    label: 'Media',
    desc: 'Equilibrio entre fluidez y detalle visual.',
    pixelRatioCap: 1.0,
    shadows: false,
    fogDensityScale: 1.08,
    particleCap: 420,
    exposure: 1.0,
  },
  high: {
    label: 'Alta',
    desc: 'Iluminación nítida, sombras suaves y reflejos PBR completos.',
    pixelRatioCap: 1.5,
    shadows: true,
    fogDensityScale: 1.0,
    particleCap: 650,
    exposure: 1.02,
  },
  ultra: {
    label: 'Ultra',
    desc: 'Calidad máxima de píxeles, sombras finas y mayor visibilidad.',
    pixelRatioCap: 2.0,
    shadows: true,
    fogDensityScale: 0.82,
    particleCap: 650,
    exposure: 1.06,
  },
};
