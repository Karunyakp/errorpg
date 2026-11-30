import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_RITUAL_STATE,
  openEnvelope,
  startPlantingSeed,
  advanceGrowthStage,
  markSecretDiscovery,
  countDiscoveries,
  completeBloomImmediately,
} from './seedRitual';

test('Lost Seed ritual progresses cleanly from sealed to bloomed and awards secret stamp', () => {
  let state = INITIAL_RITUAL_STATE;
  assert.equal(state.step, 'sealed');
  assert.equal(state.discoveries.secretStampEarned, false);

  state = openEnvelope(state);
  assert.equal(state.step, 'opened');

  state = startPlantingSeed(state);
  assert.equal(state.step, 'planting');
  assert.equal(state.growthStage, 1);

  state = advanceGrowthStage(state);
  assert.equal(state.step, 'sprouting');
  assert.equal(state.growthStage, 2);

  state = advanceGrowthStage(state);
  assert.equal(state.step, 'leafing');
  assert.equal(state.growthStage, 3);

  state = advanceGrowthStage(state);
  assert.equal(state.step, 'bloomed');
  assert.equal(state.growthStage, 4);
  assert.equal(state.discoveries.secretStampEarned, true);
  assert.equal(state.discoveries.journalUnlocked, true);
});

test('Secret discovery counter tracks all three village secrets accurately', () => {
  let state = INITIAL_RITUAL_STATE;
  assert.deepEqual(countDiscoveries(state.discoveries), { found: 0, total: 3 });

  state = markSecretDiscovery(state, 'hatWhispered');
  assert.deepEqual(countDiscoveries(state.discoveries), { found: 1, total: 3 });

  state = markSecretDiscovery(state, 'mushroomMailboxFound');
  assert.deepEqual(countDiscoveries(state.discoveries), { found: 2, total: 3 });

  state = completeBloomImmediately(state);
  assert.deepEqual(countDiscoveries(state.discoveries), { found: 3, total: 3 });
});

test('Dragging the lost seed directly into the garden slot starts planting immediately', () => {
  const planted = startPlantingSeed(INITIAL_RITUAL_STATE);
  assert.equal(planted.step, 'planting');
  assert.equal(planted.growthStage, 1);
});

