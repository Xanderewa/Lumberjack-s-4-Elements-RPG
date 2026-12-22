export type ElementalStatus = 'burn' | 'freeze' | 'shock' | 'poison';

export type ElementalReactionKind = 'steam' | 'overload' | 'shatter' | 'corrosion';

export interface ElementalReactionResult {
  kind: ElementalReactionKind;
  label: string;
  color: string;
  icon: string;
  damageMult: number;
  aoeRadius: number;
  stunSec: number;
  consumeStatuses: ElementalStatus[];
}

export const ELEMENTAL_REACTIONS_INFO: Record<ElementalReactionKind, ElementalReactionResult> = {
  steam: {
    kind: 'steam',
    label: '¡VAPOR!',
    color: '#e0f2fe',
    icon: '💨',
    damageMult: 1.75,
    aoeRadius: 88,
    stunSec: 0.6,
    consumeStatuses: ['burn', 'freeze'],
  },
  overload: {
    kind: 'overload',
    label: '¡EXPLOSIÓN!',
    color: '#fb923c',
    icon: '💥',
    damageMult: 2.1,
    aoeRadius: 105,
    stunSec: 1.0,
    consumeStatuses: ['burn', 'poison'],
  },
  shatter: {
    kind: 'shatter',
    label: '¡QUEBRADURA!',
    color: '#38bdf8',
    icon: '❄️',
    damageMult: 1.9,
    aoeRadius: 72,
    stunSec: 1.2,
    consumeStatuses: ['freeze', 'shock'],
  },
  corrosion: {
    kind: 'corrosion',
    label: '¡CORROSIÓN!',
    color: '#a3e635',
    icon: '☣️',
    damageMult: 1.7,
    aoeRadius: 78,
    stunSec: 0.5,
    consumeStatuses: ['poison', 'shock'],
  },
};

export interface ComboState {
  step: 0 | 1 | 2 | 3;
  lastHitAtMs: number;
}

export interface ComboAdvanceResult {
  nextState: ComboState;
  step: 1 | 2 | 3;
  damageMult: number;
  knockbackMult: number;
  hitstopSec: number;
  isFinisher: boolean;
  label: string;
}

export const COMBO_RESET_WINDOW_MS = 1150;

export function advanceComboStep(prev: ComboState, nowMs: number): ComboAdvanceResult {
  const expired = nowMs - prev.lastHitAtMs > COMBO_RESET_WINDOW_MS;
  const nextStep: 1 | 2 | 3 = expired || prev.step >= 3 ? 1 : ((prev.step + 1) as 1 | 2 | 3);

  if (nextStep === 1) {
    return {
      nextState: { step: 1, lastHitAtMs: nowMs },
      step: 1,
      damageMult: 1.0,
      knockbackMult: 1.0,
      hitstopSec: 0.02,
      isFinisher: false,
      label: 'Golpe I',
    };
  }
  if (nextStep === 2) {
    return {
      nextState: { step: 2, lastHitAtMs: nowMs },
      step: 2,
      damageMult: 1.18,
      knockbackMult: 1.25,
      hitstopSec: 0.03,
      isFinisher: false,
      label: 'Combo ×2',
    };
  }
  return {
    nextState: { step: 3, lastHitAtMs: nowMs },
    step: 3,
    damageMult: 1.68,
    knockbackMult: 1.9,
    hitstopSec: 0.055,
    isFinisher: true,
    label: '¡REMATE ×3!',
  };
}

/**
 * Resolves elemental status application and triggers cross-element reactions.
 */
export function resolveElementalReaction(
  activeStatuses: Partial<Record<ElementalStatus, number>>,
  incoming: ElementalStatus,
  durationSec = 4.0
): {
  nextStatuses: Partial<Record<ElementalStatus, number>>;
  reaction: ElementalReactionResult | null;
} {
  const next: Partial<Record<ElementalStatus, number>> = { ...activeStatuses };

  const has = (st: ElementalStatus) => (next[st] || 0) > 0;
  let reaction: ElementalReactionResult | null = null;

  if ((incoming === 'burn' && has('freeze')) || (incoming === 'freeze' && has('burn'))) {
    reaction = ELEMENTAL_REACTIONS_INFO.steam;
  } else if ((incoming === 'burn' && has('poison')) || (incoming === 'poison' && has('burn'))) {
    reaction = ELEMENTAL_REACTIONS_INFO.overload;
  } else if ((incoming === 'freeze' && has('shock')) || (incoming === 'shock' && has('freeze'))) {
    reaction = ELEMENTAL_REACTIONS_INFO.shatter;
  } else if ((incoming === 'poison' && has('shock')) || (incoming === 'shock' && has('poison'))) {
    reaction = ELEMENTAL_REACTIONS_INFO.corrosion;
  }

  if (reaction) {
    for (const k of reaction.consumeStatuses) {
      delete next[k];
    }
    return { nextStatuses: next, reaction };
  }

  next[incoming] = Math.max(next[incoming] || 0, durationSec);
  return { nextStatuses: next, reaction: null };
}

export interface BossTelegraph {
  id: number;
  kind: 'circle' | 'ring';
  x: number;
  y: number;
  radius: number;
  innerRadius?: number;
  elapsed: number;
  duration: number;
  damage: number;
  color: string;
  label: string;
  element?: ElementalStatus;
}

export interface TelegraphStepResult {
  remaining: BossTelegraph[];
  triggered: BossTelegraph[];
}

export function stepBossTelegraphs(list: BossTelegraph[], dt: number): TelegraphStepResult {
  const remaining: BossTelegraph[] = [];
  const triggered: BossTelegraph[] = [];
  for (const tg of list) {
    const next = { ...tg, elapsed: tg.elapsed + dt };
    if (next.elapsed >= next.duration) {
      triggered.push(next);
    } else {
      remaining.push(next);
    }
  }
  return { remaining, triggered };
}

export function isPointInsideTelegraph(px: number, py: number, tg: BossTelegraph): boolean {
  const d = Math.hypot(px - tg.x, py - tg.y);
  if (tg.kind === 'ring') {
    const inner = tg.innerRadius ?? tg.radius * 0.48;
    return d >= inner && d <= tg.radius;
  }
  return d <= tg.radius;
}

export interface CompanionTargetDecision {
  moveX: number;
  moveY: number;
  shouldAttack: boolean;
  targetEnemyIndex: number;
}

export function decideCompanionAction(params: {
  petX: number;
  petY: number;
  playerX: number;
  playerY: number;
  enemies: Array<{ x: number; y: number; hp: number }>;
  attackRange: number;
  aggroRange: number;
  cooldownReady: boolean;
}): CompanionTargetDecision {
  const { petX, petY, playerX, playerY, enemies, attackRange, aggroRange, cooldownReady } = params;
  const distToPlayer = Math.hypot(petX - playerX, petY - playerY);

  // Stay tethered if player moved very far
  if (distToPlayer > aggroRange * 1.45) {
    return { moveX: playerX - 30, moveY: playerY + 18, shouldAttack: false, targetEnemyIndex: -1 };
  }

  let bestIdx = -1;
  let bestDist = aggroRange;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.hp <= 0) continue;
    const dPlayer = Math.hypot(e.x - playerX, e.y - playerY);
    if (dPlayer < bestDist) {
      bestDist = dPlayer;
      bestIdx = i;
    }
  }

  if (bestIdx >= 0) {
    const target = enemies[bestIdx];
    const distPet = Math.hypot(target.x - petX, target.y - petY);
    return {
      moveX: target.x,
      moveY: target.y,
      shouldAttack: cooldownReady && distPet <= attackRange,
      targetEnemyIndex: bestIdx,
    };
  }

  return {
    moveX: playerX - 34,
    moveY: playerY + 20,
    shouldAttack: false,
    targetEnemyIndex: -1,
  };
}
