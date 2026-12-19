import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_QUESTS,
  CHALLENGE_QUESTS,
  DAILY_QUESTS,
  ELEMENTAL_QUESTS,
  ELEMENT_META,
  MONTHLY_QUESTS,
  WEEKLY_QUESTS,
  claimElementMilestone,
  claimQuestReward,
  createInitialQuestsState,
  ensureQuestResets,
  getElementSummary,
  getNextGuidedMission,
  getPlayerRankInfo,
  getTotalElementalCompleted,
  getUnclaimedQuestCount,
  recordQuestEvent,
} from './quests';
import { ElementType } from './types';

test('Each of the 4 elements has exactly 20 missions (80 total)', () => {
  const elements: ElementType[] = ['lava', 'fire', 'ice', 'infernal'];
  assert.equal(ELEMENTAL_QUESTS.length, 80);
  for (const el of elements) {
    const list = ELEMENTAL_QUESTS.filter((q) => q.element === el);
    assert.equal(list.length, 20, `${el} must have exactly 20 quests`);
    assert.ok(ELEMENT_META[el].legendarySwordId.startsWith('legendary_'));
    assert.ok(ELEMENT_META[el].milestones[5]);
    assert.ok(ELEMENT_META[el].milestones[10]);
    assert.ok(ELEMENT_META[el].milestones[15]);
    assert.ok(ELEMENT_META[el].milestones[20].reward.swordId);
    assert.ok(ELEMENT_META[el].milestones[20].reward.achievementId);
  }
});

test('Daily, Weekly, Challenge, and Monthly quest pools are populated', () => {
  assert.ok(DAILY_QUESTS.length >= 4);
  assert.ok(WEEKLY_QUESTS.length >= 4);
  assert.ok(CHALLENGE_QUESTS.length >= 6);
  assert.ok(MONTHLY_QUESTS.length >= 4);
  assert.equal(
    ALL_QUESTS.length,
    DAILY_QUESTS.length + WEEKLY_QUESTS.length + CHALLENGE_QUESTS.length + MONTHLY_QUESTS.length + ELEMENTAL_QUESTS.length
  );
});

test('recordQuestEvent completes quests and claimQuestReward grants reward once', () => {
  const init = createInitialQuestsState(new Date('2026-05-01T12:00:00Z'));
  const firstLava = ELEMENTAL_QUESTS.find((q) => q.element === 'lava' && q.order === 1)!;

  const progressed = recordQuestEvent(init, firstLava.eventType, firstLava.target);
  assert.ok(progressed.newlyCompleted.some((q) => q.id === firstLava.id));
  assert.ok(getUnclaimedQuestCount(progressed.nextState) >= 1);

  const claimed = claimQuestReward(progressed.nextState, firstLava.id);
  assert.ok(claimed.reward);
  assert.equal(claimed.nextState.progressMap[firstLava.id].claimed, true);

  const secondClaim = claimQuestReward(claimed.nextState, firstLava.id);
  assert.equal(secondClaim.reward, null, 'Cannot claim same quest twice');
});

test('Completing all 20 elemental missions unlocks MAX achievement and legendary sword', () => {
  let state = createInitialQuestsState();
  for (const q of ELEMENTAL_QUESTS.filter((x) => x.element === 'ice')) {
    state = recordQuestEvent(state, q.eventType, q.target).nextState;
  }

  const summary = getElementSummary(state, 'ice');
  assert.equal(summary.completedCount, 20);
  assert.deepEqual(summary.availableMilestones, [5, 10, 15, 20]);

  const m20 = claimElementMilestone(state, 'ice', 20);
  assert.ok(m20.reward);
  assert.equal(m20.reward!.swordId, 'legendary_ice');
  assert.equal(m20.reward!.achievementId, 'ach_max_ice');
  assert.ok(m20.nextState.achievements.includes('ach_max_ice'));
  assert.ok(getTotalElementalCompleted(m20.nextState) >= 20);
});

test('ensureQuestResets resets rotating daily/weekly/monthly quests on date rollover', () => {
  const day1 = new Date('2026-05-01T12:00:00Z');
  let state = createInitialQuestsState(day1);
  state = recordQuestEvent(state, DAILY_QUESTS[0].eventType, 999).nextState;
  assert.ok(state.progressMap[DAILY_QUESTS[0].id]?.completed);

  const day2 = new Date('2026-05-02T12:00:00Z');
  const reset = ensureQuestResets(state, day2);
  assert.equal(reset.progressMap[DAILY_QUESTS[0].id], undefined);
});

test('Guided mission and rank progression advance with completed elemental quests', () => {
  const state = createInitialQuestsState();
  const guided = getNextGuidedMission(state, 'lava');
  assert.equal(guided?.element, 'lava');
  assert.equal(guided?.order, 1);

  const rank1 = getPlayerRankInfo(1, state);
  assert.equal(rank1.rank, 1);
});
