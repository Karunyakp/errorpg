import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialGameSnapshot,
  groundHeightAt,
  stepVillageSimulation,
  VILLAGE_RADIUS,
  POST_OFFICE_DROP_ZONE,
} from './villageGameLogic';

test('groundHeightAt is flat at the central village plaza and smooth outward', () => {
  assert.equal(groundHeightAt(0, 0), 0);
  assert.equal(groundHeightAt(2, -2), 0);
  assert.ok(Math.abs(groundHeightAt(12, 12)) < 0.75);
});

test('player moves with clamped dt, collects letters, and delivers at the Post Office', () => {
  let state = createInitialGameSnapshot();
  assert.equal(state.collectedCount, 0);
  assert.equal(state.delivered, false);

  // Walk toward letter-1 at (-4.2, 1.5)
  state = { ...state, playerX: -4.0, playerZ: 1.4 };
  const pickupRes = stepVillageSimulation(state, -1, 0, 0.016);
  assert.equal(pickupRes.pickedUpId, 'letter-1');
  assert.equal(pickupRes.next.collectedCount, 1);

  // Mark all remaining letters collected and step onto Post Office porch
  const allCollected = {
    ...pickupRes.next,
    collectedCount: pickupRes.next.totalLetters,
    letters: pickupRes.next.letters.map((l) => ({ ...l, collected: true })),
    playerX: POST_OFFICE_DROP_ZONE.x,
    playerZ: POST_OFFICE_DROP_ZONE.z + 1.0,
  };
  const deliverRes = stepVillageSimulation(allCollected, 0, -1, 0.016);
  assert.equal(deliverRes.justDelivered, true);
  assert.equal(deliverRes.next.delivered, true);
});

test('player stays clamped inside natural village meadow radius', () => {
  const farState = { ...createInitialGameSnapshot(), playerX: 40, playerZ: 0 };
  const res = stepVillageSimulation(farState, 1, 0, 0.05);
  assert.ok(Math.hypot(res.next.playerX, res.next.playerZ) <= VILLAGE_RADIUS);
});
