import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BossTelegraph,
  COMBO_RESET_WINDOW_MS,
  advanceComboStep,
  decideCompanionAction,
  isPointInsideTelegraph,
  resolveElementalReaction,
  stepBossTelegraphs,
} from './combatSystem';

test('advanceComboStep cycles 1 -> 2 -> 3 finisher and resets after window', () => {
  const s1 = advanceComboStep({ step: 0, lastHitAtMs: 0 }, 1000);
  assert.equal(s1.step, 1);
  assert.equal(s1.damageMult, 1.0);
  assert.equal(s1.isFinisher, false);

  const s2 = advanceComboStep(s1.nextState, 1500);
  assert.equal(s2.step, 2);
  assert.equal(s2.damageMult, 1.18);

  const s3 = advanceComboStep(s2.nextState, 2100);
  assert.equal(s3.step, 3);
  assert.equal(s3.isFinisher, true);
  assert.equal(s3.damageMult, 1.68);
  assert.equal(s3.label, '¡REMATE ×3!');

  // Reset after combo timeout window
  const reset = advanceComboStep(s2.nextState, 1500 + COMBO_RESET_WINDOW_MS + 100);
  assert.equal(reset.step, 1);
});

test('resolveElementalReaction triggers all 4 reactions and consumes source statuses', () => {
  const steam = resolveElementalReaction({ freeze: 3 }, 'burn');
  assert.equal(steam.reaction?.kind, 'steam');
  assert.equal(steam.nextStatuses.freeze, undefined);
  assert.equal(steam.nextStatuses.burn, undefined);

  const overload = resolveElementalReaction({ burn: 3 }, 'poison');
  assert.equal(overload.reaction?.kind, 'overload');
  assert.equal(overload.reaction?.aoeRadius, 105);

  const shatter = resolveElementalReaction({ freeze: 3 }, 'shock');
  assert.equal(shatter.reaction?.kind, 'shatter');

  const corrosion = resolveElementalReaction({ poison: 3 }, 'shock');
  assert.equal(corrosion.reaction?.kind, 'corrosion');

  const applyOnly = resolveElementalReaction({}, 'burn');
  assert.equal(applyOnly.reaction, null);
  assert.ok((applyOnly.nextStatuses.burn ?? 0) > 0);
});

test('stepBossTelegraphs and isPointInsideTelegraph handle circle and ring shapes', () => {
  const circle: BossTelegraph = {
    id: 1,
    kind: 'circle',
    x: 100,
    y: 100,
    radius: 60,
    elapsed: 0.9,
    duration: 1.0,
    damage: 30,
    color: '#ef4444',
    label: 'Impacto',
  };
  const ring: BossTelegraph = {
    id: 2,
    kind: 'ring',
    x: 200,
    y: 200,
    radius: 100,
    innerRadius: 45,
    elapsed: 0.1,
    duration: 1.0,
    damage: 40,
    color: '#f97316',
    label: 'Onda',
  };

  assert.equal(isPointInsideTelegraph(120, 100, circle), true);
  assert.equal(isPointInsideTelegraph(170, 100, circle), false);
  // Safe inside ring center!
  assert.equal(isPointInsideTelegraph(200, 200, ring), false);
  assert.equal(isPointInsideTelegraph(270, 200, ring), true);
  assert.equal(isPointInsideTelegraph(310, 200, ring), false);

  const stepped = stepBossTelegraphs([circle, ring], 0.25);
  assert.equal(stepped.triggered.length, 1);
  assert.equal(stepped.triggered[0].id, 1);
  assert.equal(stepped.remaining.length, 1);
  assert.equal(stepped.remaining[0].id, 2);
});

test('decideCompanionAction engages nearest enemy, attacks in range, and tethers when far', () => {
  const engage = decideCompanionAction({
    petX: 10,
    petY: 10,
    playerX: 0,
    playerY: 0,
    enemies: [{ x: 35, y: 10, hp: 50 }, { x: 200, y: 10, hp: 80 }],
    attackRange: 45,
    aggroRange: 250,
    cooldownReady: true,
  });
  assert.equal(engage.targetEnemyIndex, 0);
  assert.equal(engage.shouldAttack, true);

  const tether = decideCompanionAction({
    petX: 600,
    petY: 0,
    playerX: 0,
    playerY: 0,
    enemies: [{ x: 50, y: 0, hp: 50 }],
    attackRange: 45,
    aggroRange: 250,
    cooldownReady: true,
  });
  assert.equal(tether.targetEnemyIndex, -1);
  assert.equal(tether.shouldAttack, false);
});
