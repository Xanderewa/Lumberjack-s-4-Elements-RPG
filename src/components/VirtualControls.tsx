import React, { useRef, useState, useEffect } from 'react';
import { ControlsLayout } from '../game/settings';

type ControlGroupId = keyof ControlsLayout;

interface VirtualControlsProps {
  onMove: (x: number, y: number) => void;
  onAttack: () => void;
  onWhirlwind: () => void;
  onCastMagic: () => void;
  onIceShield: () => void;
  onDash: () => void;
  onUltimate: () => void;
  whirlwindCooldownPercent: number;
  magicCooldownPercent: number;
  iceShieldCooldownPercent: number;
  dashCooldownPercent: number;
  ultimateCooldownPercent: number;
  onOpenInventory: () => void;
  onOpenCrafting: () => void;
  quickHealCount?: number;
  fishCount?: number;
  quickMpCount?: number;
  hpPercent?: number;
  mpPercent?: number;
  onQuickHeal?: () => void;
  onQuickRestoreMp?: () => void;
  layout: ControlsLayout;
  scale: number;
  visible: boolean;
  isEditing: boolean;
  onLayoutChange: (next: ControlsLayout) => void;
  onFinishEdit: () => void;
  onResetLayout: () => void;
  unlockedSkills?: Record<string, number>;
}

const GROUP_LABELS: Record<ControlGroupId, string> = {
  joystick: 'Joystick',
  quickActions: 'Bolsa/Forja',
  attack: 'Acción',
  whirlwind: 'Giro [E]',
  magic: 'Magia [F]',
  iceShield: 'Escudo [G]',
  dash: 'Dash [Q]',
  ultimate: 'Definitiva [R]',
};

export const VirtualControls: React.FC<VirtualControlsProps> = React.memo(({
  onMove,
  onAttack,
  onWhirlwind,
  onCastMagic,
  onIceShield,
  onDash,
  onUltimate,
  whirlwindCooldownPercent,
  magicCooldownPercent,
  iceShieldCooldownPercent,
  dashCooldownPercent,
  ultimateCooldownPercent,
  onOpenInventory,
  onOpenCrafting,
  quickHealCount = 0,
  fishCount = 0,
  quickMpCount = 0,
  hpPercent = 100,
  mpPercent = 100,
  onQuickHeal,
  onQuickRestoreMp,
  layout,
  scale,
  visible,
  isEditing,
  onLayoutChange,
  onFinishEdit,
  onResetLayout,
  unlockedSkills,
}) => {
  const isUnlocked = (id: 'dash' | 'whirlwind' | 'magic' | 'ice_shield' | 'ultimate') => {
    if (!unlockedSkills) return id === 'dash';
    return (unlockedSkills[id] ?? 0) >= 1;
  };
  const joystickRef = useRef<HTMLDivElement>(null);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const [isDraggingJoy, setIsDraggingJoy] = useState(false);
  const activeTouchId = useRef<number | null>(null);

  const dragGroupRef = useRef<{
    id: ControlGroupId;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const [draggingGroup, setDraggingGroup] = useState<ControlGroupId | null>(null);
  const attackHoldRef = useRef<number | null>(null);

  const stopAttackHold = () => {
    if (attackHoldRef.current !== null) {
      window.clearInterval(attackHoldRef.current);
      attackHoldRef.current = null;
    }
  };

  useEffect(() => stopAttackHold, []);

  const radius = 32;

  const handleStartJoy = (clientX: number, clientY: number) => {
    if (isEditing) return;
    setIsDraggingJoy(true);
    handleMoveJoy(clientX, clientY);
  };

  const handleMoveJoy = (clientX: number, clientY: number) => {
    if (!joystickRef.current) return;
    const rect = joystickRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance === 0) {
      setKnobPos({ x: 0, y: 0 });
      onMove(0, 0);
      return;
    }

    const clampedDist = Math.min(distance, radius);
    const nx = dx / distance;
    const ny = dy / distance;

    setKnobPos({ x: nx * clampedDist, y: ny * clampedDist });
    const normMag = clampedDist / radius;
    onMove(nx * normMag, ny * normMag);
  };

  const handleEndJoy = () => {
    setIsDraggingJoy(false);
    activeTouchId.current = null;
    setKnobPos({ x: 0, y: 0 });
    onMove(0, 0);
  };

  useEffect(() => {
    const onWindowTouchMove = (e: TouchEvent) => {
      if (!isDraggingJoy) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === activeTouchId.current) {
          handleMoveJoy(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
          break;
        }
      }
    };

    const onWindowTouchEnd = (e: TouchEvent) => {
      if (!isDraggingJoy) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === activeTouchId.current) {
          handleEndJoy();
          break;
        }
      }
    };

    const onWindowMouseMove = (e: MouseEvent) => {
      if (isDraggingJoy) {
        handleMoveJoy(e.clientX, e.clientY);
      }
    };

    const onWindowMouseUp = () => {
      if (isDraggingJoy) {
        handleEndJoy();
      }
    };

    window.addEventListener('touchmove', onWindowTouchMove, { passive: false });
    window.addEventListener('touchend', onWindowTouchEnd);
    window.addEventListener('mousemove', onWindowMouseMove);
    window.addEventListener('mouseup', onWindowMouseUp);

    return () => {
      window.removeEventListener('touchmove', onWindowTouchMove);
      window.removeEventListener('touchend', onWindowTouchEnd);
      window.removeEventListener('mousemove', onWindowMouseMove);
      window.removeEventListener('mouseup', onWindowMouseUp);
    };
  }, [isDraggingJoy]);

  useEffect(() => {
    if (!isEditing) return;

    const onPointerMove = (e: PointerEvent) => {
      const dg = dragGroupRef.current;
      if (!dg) return;
      const nx = Math.round(dg.origX + (e.clientX - dg.startX));
      const ny = Math.round(dg.origY + (e.clientY - dg.startY));
      onLayoutChange({
        ...layout,
        [dg.id]: {
          x: Math.max(-480, Math.min(480, nx)),
          y: Math.max(-360, Math.min(220, ny)),
        },
      });
    };

    const onPointerUp = () => {
      dragGroupRef.current = null;
      setDraggingGroup(null);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [isEditing, layout, onLayoutChange]);

  const beginDragGroup = (id: ControlGroupId) => (e: React.PointerEvent) => {
    if (!isEditing) return;
    e.preventDefault();
    e.stopPropagation();
    const orig = layout[id] || { x: 0, y: 0 };
    dragGroupRef.current = {
      id,
      startX: e.clientX,
      startY: e.clientY,
      origX: orig.x,
      origY: orig.y,
    };
    setDraggingGroup(id);
  };

  const groupStyle = (id: ControlGroupId): React.CSSProperties => {
    const off = layout[id] || { x: 0, y: 0 };
    return {
      transform: `translate(${off.x}px, ${off.y}px) scale(${scale})`,
      transformOrigin: id === 'joystick' || id === 'quickActions' ? 'bottom left' : 'bottom right',
    };
  };

  const editFrameClass = (id: ControlGroupId) =>
    isEditing
      ? `cursor-move rounded-2xl ring-2 ring-dashed p-1 ${
          draggingGroup === id ? 'ring-amber-300 bg-amber-500/20' : 'ring-amber-400/80 bg-neutral-950/35'
        }`
      : '';

  if (!visible && !isEditing) return null;

  const healCountDisplay = quickHealCount > 0 ? quickHealCount : fishCount;

  return (
    <div
      className={`fixed inset-0 select-none z-30 flex flex-col justify-end ${
        isEditing ? 'pointer-events-auto bg-black/45' : 'pointer-events-none'
      }`}
    >
      {/* Layout Editor Floating Toolbar */}
      {isEditing && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-neutral-950 border-2 border-amber-400 rounded-2xl px-4 py-2 shadow-2xl pointer-events-auto">
          <div className="flex flex-col pr-2 border-r border-neutral-800">
            <span className="text-xs font-black text-amber-300">Editor de Controles</span>
            <span className="text-[10px] text-neutral-400">Arrastra cada grupo a tu gusto</span>
          </div>
          <button
            onClick={onResetLayout}
            className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            Restablecer
          </button>
          <button
            onClick={onFinishEdit}
            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer whitespace-nowrap"
          >
            Guardar Diseño
          </button>
        </div>
      )}

      {/* Landscape Bottom Controls Anchor Row */}
      <div className="w-full pb-2.5 sm:pb-4 px-2.5 sm:px-4 flex items-end justify-between gap-2">
        {/* LEFT ANCHOR: Circular LDoE Bronze Joystick + Bolsa/Forja */}
        <div className="flex items-end gap-2 pointer-events-none">
          <div
            className={`pointer-events-auto relative ${editFrameClass('joystick')}`}
            style={groupStyle('joystick')}
            onPointerDown={beginDragGroup('joystick')}
          >
            {isEditing && (
              <span className="absolute -top-5 left-0 text-[9px] font-bold text-amber-300 bg-neutral-950 px-1.5 py-0.5 rounded whitespace-nowrap">
                {GROUP_LABELS.joystick}
              </span>
            )}
            <div className="flex flex-col items-center">
              <div
                ref={joystickRef}
                className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#19120c]/88 border-2 border-[#a87c4f] flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.85)] touch-none"
                onTouchStart={(e) => {
                  if (isEditing) return;
                  e.preventDefault();
                  activeTouchId.current = e.changedTouches[0].identifier;
                  handleStartJoy(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
                }}
                onMouseDown={(e) => {
                  handleStartJoy(e.clientX, e.clientY);
                }}
              >
                <div className="absolute top-1 text-[7px] font-bold text-amber-400/55">▲</div>
                <div className="absolute bottom-1 text-[7px] font-bold text-amber-400/55">▼</div>
                <div className="absolute left-1.5 text-[7px] font-bold text-amber-400/55">◀</div>
                <div className="absolute right-1.5 text-[7px] font-bold text-amber-400/55">▶</div>

                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-amber-500/25 pointer-events-none" />

                <div
                  className={`absolute w-7 h-7 sm:w-8 sm:h-8 rounded-full shadow-lg border-2 border-[#e0b87a] pointer-events-none ${
                    isDraggingJoy
                      ? 'bg-[#8d6233] ring-4 ring-amber-400/35 scale-105'
                      : 'bg-[#684723]/95'
                  }`}
                  style={{
                    transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
                    transition: isDraggingJoy ? 'none' : 'transform 0.15s ease-out',
                  }}
                >
                  <div className="w-full h-full rounded-full flex items-center justify-center text-amber-100 text-[8px] font-black">
                    ●
                  </div>
                </div>
              </div>
              <span className="text-[8px] text-amber-200 font-bold tracking-wider uppercase mt-0.5 bg-stone-950/80 px-1.5 rounded leading-tight">
                Mover
              </span>
            </div>
          </div>

          <div
            className={`pointer-events-auto relative ${editFrameClass('quickActions')}`}
            style={groupStyle('quickActions')}
            onPointerDown={beginDragGroup('quickActions')}
          >
            {isEditing && (
              <span className="absolute -top-5 left-0 text-[9px] font-bold text-amber-300 bg-neutral-950 px-1.5 py-0.5 rounded whitespace-nowrap">
                {GROUP_LABELS.quickActions}
              </span>
            )}
            <div className="flex items-center gap-1.5">
              <button
                data-tutorial-target="inventory-btn"
                onClick={() => !isEditing && onOpenInventory()}
                className="flex flex-col items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#1a130e]/95 border-2 border-[#8b683e] text-amber-100 shadow-xl active:scale-95 transition-transform cursor-pointer hover:border-amber-300"
                aria-label="Abrir Mochila"
                title="Mochila (I)"
              >
                <span className="text-sm sm:text-base leading-none">🎒</span>
                <span className="text-[6.5px] sm:text-[7px] font-bold uppercase text-amber-300 leading-none mt-0.5">
                  Bolsa
                </span>
              </button>

              <button
                data-tutorial-target="forge-btn"
                onClick={() => !isEditing && onOpenCrafting()}
                className="flex flex-col items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#24180f]/95 border-2 border-[#a87c4f] text-amber-100 shadow-xl active:scale-95 transition-transform cursor-pointer hover:border-amber-300"
                aria-label="Abrir Forja"
                title="Forja (T)"
              >
                <span className="text-sm sm:text-base leading-none">⚒️</span>
                <span className="text-[6.5px] sm:text-[7px] font-bold uppercase text-amber-300 leading-none mt-0.5">
                  Forja
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT ANCHOR: 2 Heal/Restore Slots + 5 Active Skills Arc + Primary Acción / Atacar */}
        <div className="flex items-end gap-1.5 sm:gap-2 pointer-events-none">
          {/* 2 Quick-Consume Healing / MP-Energy Slots matching LDoE mockup */}
          {(onQuickHeal || onQuickRestoreMp) && (
            <div className="pointer-events-auto flex items-center gap-1.5 mb-0.5">
              {onQuickHeal && (
                <button
                  onClick={(e) => {
                    if (!isEditing) onQuickHeal();
                    e.currentTarget.blur();
                  }}
                  className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full border-2 flex items-center justify-center shadow-lg active:scale-90 transition-transform cursor-pointer ${
                    hpPercent < 80 && healCountDisplay > 0
                      ? 'bg-[#381014] border-rose-400 ring-2 ring-rose-500/40'
                      : 'bg-[#1a120e]/95 border-[#8b683e] hover:border-rose-400'
                  }`}
                  title="Curación Rápida Vida [H]"
                  aria-label="Curación rápida Vida"
                >
                  <span className="text-sm sm:text-base leading-none">
                    {quickHealCount > 0 ? '🧪' : '🐟'}
                  </span>
                  <span className="absolute -bottom-1 -right-1 px-1 rounded-full bg-stone-950 border border-rose-500/80 text-[8px] font-mono font-black text-rose-200 leading-tight">
                    ×{healCountDisplay}
                  </span>
                </button>
              )}

              {onQuickRestoreMp && (
                <button
                  onClick={(e) => {
                    if (!isEditing) onQuickRestoreMp();
                    e.currentTarget.blur();
                  }}
                  className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full border-2 flex items-center justify-center shadow-lg active:scale-90 transition-transform cursor-pointer ${
                    mpPercent < 70 && quickMpCount > 0
                      ? 'bg-[#0e2236] border-sky-400 ring-2 ring-sky-500/40'
                      : 'bg-[#1a120e]/95 border-[#8b683e] hover:border-sky-400'
                  }`}
                  title="Restaurar Maná / Vigor [K]"
                  aria-label="Curación rápida Maná"
                >
                  <span className="text-sm sm:text-base leading-none">💧</span>
                  <span className="absolute -bottom-1 -right-1 px-1 rounded-full bg-stone-950 border border-sky-500/80 text-[8px] font-mono font-black text-sky-200 leading-tight">
                    ×{quickMpCount}
                  </span>
                </button>
              )}
            </div>
          )}

          {/* 5 Skills (2 top + 3 bottom) */}
          <div className="flex flex-col items-end gap-1 pointer-events-none">
            {/* Upper row: Dash [Q] + Ultimate [R] */}
            <div className="flex items-end gap-1.5 pointer-events-none">
              {/* Dash [Q] */}
              <div
                className={`pointer-events-auto relative ${editFrameClass('dash')}`}
                style={groupStyle('dash')}
                onPointerDown={beginDragGroup('dash')}
              >
                {isEditing && (
                  <span className="absolute -top-5 right-0 text-[9px] font-bold text-amber-300 bg-neutral-950 px-1.5 py-0.5 rounded whitespace-nowrap">
                    {GROUP_LABELS.dash}
                  </span>
                )}
                <div className="flex flex-col items-center">
                  <button
                    onClick={() => !isEditing && onDash()}
                    className={`relative overflow-hidden w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 flex items-center justify-center shadow-lg active:scale-90 transition-transform cursor-pointer ${
                      !isUnlocked('dash') && !isEditing
                        ? 'bg-stone-950/90 border-stone-700 text-stone-500 opacity-65'
                        : dashCooldownPercent > 0 && !isEditing
                          ? 'bg-neutral-900/90 border-neutral-600 text-neutral-400'
                          : 'border-emerald-400 bg-gradient-to-tr from-emerald-800 to-teal-500 text-white'
                    }`}
                    aria-label="Dash Táctico"
                    title="Dash Táctico (Q / Shift)"
                  >
                    <span className="relative z-10 text-xs sm:text-sm">{isUnlocked('dash') ? '💨' : '🔒'}</span>
                    {dashCooldownPercent > 0 && !isEditing && (
                      <div
                        className="absolute bottom-0 left-0 right-0 bg-black/65 pointer-events-none"
                        style={{ height: `${Math.min(100, Math.round(dashCooldownPercent * 100))}%` }}
                      />
                    )}
                  </button>
                  <span className="text-[7px] text-emerald-300 font-bold uppercase mt-0.5 bg-slate-950/80 px-1 rounded leading-tight">
                    [Q]
                  </span>
                </div>
              </div>

              {/* Class Ultimate [R] */}
              <div
                className={`pointer-events-auto relative ${editFrameClass('ultimate')}`}
                style={groupStyle('ultimate')}
                onPointerDown={beginDragGroup('ultimate')}
              >
                {isEditing && (
                  <span className="absolute -top-5 right-0 text-[9px] font-bold text-amber-300 bg-neutral-950 px-1.5 py-0.5 rounded whitespace-nowrap">
                    {GROUP_LABELS.ultimate}
                  </span>
                )}
                <div className="flex flex-col items-center">
                  <button
                    onClick={() => !isEditing && onUltimate()}
                    className={`relative overflow-hidden w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 flex items-center justify-center shadow-lg active:scale-90 transition-transform cursor-pointer ${
                      !isUnlocked('ultimate') && !isEditing
                        ? 'bg-stone-950/90 border-stone-700 text-stone-500 opacity-65'
                        : ultimateCooldownPercent > 0 && !isEditing
                          ? 'bg-neutral-900/90 border-neutral-600 text-neutral-400'
                          : 'border-fuchsia-400 bg-gradient-to-tr from-purple-700 via-fuchsia-600 to-amber-500 text-white ring-1 ring-fuchsia-300/60'
                    }`}
                    aria-label="Definitiva de Clase"
                    title={
                      isUnlocked('ultimate')
                        ? 'Definitiva de Clase (R)'
                        : 'Bloqueada · Desbloquéala en Personaje > Habilidades'
                    }
                  >
                    <span className="relative z-10 text-xs sm:text-sm">
                      {isUnlocked('ultimate') ? '💥' : '🔒'}
                    </span>
                    {ultimateCooldownPercent > 0 && !isEditing && (
                      <div
                        className="absolute bottom-0 left-0 right-0 bg-black/65 pointer-events-none"
                        style={{ height: `${Math.min(100, Math.round(ultimateCooldownPercent * 100))}%` }}
                      />
                    )}
                  </button>
                  <span className="text-[7px] text-fuchsia-300 font-bold uppercase mt-0.5 bg-slate-950/80 px-1 rounded leading-tight">
                    [R]
                  </span>
                </div>
              </div>
            </div>

            {/* Lower row: Ice Shield [G] + Magic [F] + Whirlwind [E] */}
            <div className="flex items-end gap-1.5 pointer-events-none">
              {/* Ice Shield [G] */}
              <div
                className={`pointer-events-auto relative ${editFrameClass('iceShield')}`}
                style={groupStyle('iceShield')}
                onPointerDown={beginDragGroup('iceShield')}
              >
                {isEditing && (
                  <span className="absolute -top-5 right-0 text-[9px] font-bold text-amber-300 bg-neutral-950 px-1.5 py-0.5 rounded whitespace-nowrap">
                    {GROUP_LABELS.iceShield}
                  </span>
                )}
                <div className="flex flex-col items-center">
                  <button
                    onClick={() => !isEditing && onIceShield()}
                    className={`relative overflow-hidden w-9 h-9 sm:w-10 sm:h-10 rounded-full border-2 flex items-center justify-center shadow-lg active:scale-90 transition-transform cursor-pointer ${
                      !isUnlocked('ice_shield') && !isEditing
                        ? 'bg-stone-950/90 border-stone-700 text-stone-500 opacity-65'
                        : iceShieldCooldownPercent > 0 && !isEditing
                          ? 'bg-neutral-900/90 border-neutral-600 text-neutral-400'
                          : 'border-cyan-400 bg-gradient-to-tr from-cyan-700 to-sky-500 text-white'
                    }`}
                    aria-label="Escudo y Nova Glacial"
                    title={
                      isUnlocked('ice_shield')
                        ? 'Escudo + Nova Glacial (G)'
                        : 'Bloqueada · Desbloquéala en Personaje > Habilidades'
                    }
                  >
                    <span className="relative z-10 text-sm sm:text-base">
                      {isUnlocked('ice_shield') ? '❄️' : '🔒'}
                    </span>
                    {iceShieldCooldownPercent > 0 && !isEditing && (
                      <div
                        className="absolute bottom-0 left-0 right-0 bg-black/65 pointer-events-none"
                        style={{ height: `${Math.min(100, Math.round(iceShieldCooldownPercent * 100))}%` }}
                      />
                    )}
                  </button>
                  <span className="text-[7px] text-cyan-300 font-bold uppercase mt-0.5 bg-slate-950/80 px-1 rounded leading-tight">
                    [G]
                  </span>
                </div>
              </div>

              {/* Magic Projectile [F] */}
              <div
                className={`pointer-events-auto relative ${editFrameClass('magic')}`}
                style={groupStyle('magic')}
                onPointerDown={beginDragGroup('magic')}
              >
                {isEditing && (
                  <span className="absolute -top-5 right-0 text-[9px] font-bold text-amber-300 bg-neutral-950 px-1.5 py-0.5 rounded whitespace-nowrap">
                    {GROUP_LABELS.magic}
                  </span>
                )}
                <div className="flex flex-col items-center">
                  <button
                    onClick={() => !isEditing && onCastMagic()}
                    className={`relative overflow-hidden w-9 h-9 sm:w-10 sm:h-10 rounded-full border-2 flex items-center justify-center shadow-lg active:scale-90 transition-transform cursor-pointer ${
                      !isUnlocked('magic') && !isEditing
                        ? 'bg-stone-950/90 border-stone-700 text-stone-500 opacity-65'
                        : magicCooldownPercent > 0 && !isEditing
                          ? 'bg-neutral-900/90 border-neutral-600 text-neutral-400'
                          : 'border-sky-400 bg-gradient-to-tr from-sky-600 to-cyan-500 text-white'
                    }`}
                    aria-label="Disparo Mágico"
                    title={
                      isUnlocked('magic')
                        ? 'Magia Elemental (F)'
                        : 'Bloqueada · Desbloquéala en Personaje > Habilidades'
                    }
                  >
                    <span className="relative z-10 text-sm sm:text-base">
                      {isUnlocked('magic') ? '🔮' : '🔒'}
                    </span>
                    {magicCooldownPercent > 0 && !isEditing && (
                      <div
                        className="absolute bottom-0 left-0 right-0 bg-black/65 pointer-events-none"
                        style={{ height: `${Math.min(100, Math.round(magicCooldownPercent * 100))}%` }}
                      />
                    )}
                  </button>
                  <span className="text-[7px] text-sky-300 font-bold uppercase mt-0.5 bg-slate-950/80 px-1 rounded leading-tight">
                    [F]
                  </span>
                </div>
              </div>

              {/* Whirlwind [E] */}
              <div
                className={`pointer-events-auto relative ${editFrameClass('whirlwind')}`}
                style={groupStyle('whirlwind')}
                onPointerDown={beginDragGroup('whirlwind')}
              >
                {isEditing && (
                  <span className="absolute -top-5 right-0 text-[9px] font-bold text-amber-300 bg-neutral-950 px-1.5 py-0.5 rounded whitespace-nowrap">
                    {GROUP_LABELS.whirlwind}
                  </span>
                )}
                <div className="flex flex-col items-center">
                  <button
                    data-tutorial-target="skill-btn"
                    onClick={() => !isEditing && onWhirlwind()}
                    className={`relative overflow-hidden w-9 h-9 sm:w-10 sm:h-10 rounded-full border-2 flex items-center justify-center shadow-lg active:scale-90 transition-transform cursor-pointer ${
                      !isUnlocked('whirlwind') && !isEditing
                        ? 'bg-stone-950/90 border-stone-700 text-stone-500 opacity-65'
                        : whirlwindCooldownPercent > 0 && !isEditing
                          ? 'bg-neutral-900/90 border-neutral-600 text-neutral-400'
                          : 'border-amber-400 bg-gradient-to-tr from-amber-600 to-yellow-500 text-white'
                    }`}
                    aria-label="Giro de Hacha"
                    title={
                      isUnlocked('whirlwind')
                        ? 'Giro de Hacha 360° (E)'
                        : 'Bloqueada · Desbloquéala en Personaje > Habilidades'
                    }
                  >
                    <span className="relative z-10 text-sm sm:text-base">
                      {isUnlocked('whirlwind') ? '🌪️' : '🔒'}
                    </span>
                    {whirlwindCooldownPercent > 0 && !isEditing && (
                      <div
                        className="absolute bottom-0 left-0 right-0 bg-black/65 pointer-events-none"
                        style={{ height: `${Math.min(100, Math.round(whirlwindCooldownPercent * 100))}%` }}
                      />
                    )}
                  </button>
                  <span className="text-[7px] text-amber-300 font-bold uppercase mt-0.5 bg-slate-950/80 px-1 rounded leading-tight">
                    [E]
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Primary Attack / Acción Button */}
          <div
            className={`pointer-events-auto relative ${editFrameClass('attack')}`}
            style={groupStyle('attack')}
            onPointerDown={beginDragGroup('attack')}
          >
            {isEditing && (
              <span className="absolute -top-5 right-0 text-[9px] font-bold text-amber-300 bg-neutral-950 px-1.5 py-0.5 rounded whitespace-nowrap">
                {GROUP_LABELS.attack}
              </span>
            )}
            <div className="flex flex-col items-center">
              <button
                onPointerDown={(e) => {
                  if (isEditing) return;
                  e.preventDefault();
                  onAttack();
                  stopAttackHold();
                  attackHoldRef.current = window.setInterval(() => {
                    onAttack();
                  }, 115);
                }}
                onPointerUp={stopAttackHold}
                onPointerLeave={stopAttackHold}
                onPointerCancel={stopAttackHold}
                className="w-13 h-13 sm:w-15 sm:h-15 rounded-full bg-gradient-to-tr from-[#7c3e18] via-[#b45309] to-[#d97706] border-2 border-[#f3c677] shadow-[0_8px_24px_rgba(0,0,0,0.85)] flex items-center justify-center text-white active:scale-90 transition-transform ring-2 ring-amber-500/35 cursor-pointer touch-none"
                aria-label="Atacar"
                title="Atacar / Acción (Mantén o pulsa Espacio)"
              >
                <span className="text-2xl sm:text-3xl">⚔️</span>
              </button>
              <span className="text-[7.5px] sm:text-[8.5px] text-amber-200 font-bold uppercase mt-0.5 tracking-wide bg-stone-950/85 px-1.5 rounded leading-tight">
                Atacar
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
