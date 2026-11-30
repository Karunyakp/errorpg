import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPTY_VISIT_MEMORY,
  getVisitGreeting,
  recordLostVisit,
  recordRescuedBloom,
} from './visitMemory';

test('visit memory evolves across first, second, and third+ visits', () => {
  const visit1 = recordLostVisit(EMPTY_VISIT_MEMORY);
  assert.equal(visit1.visitCount, 1);
  assert.equal(getVisitGreeting(visit1).isHonoraryKeeper, false);
  assert.match(getVisitGreeting(visit1).badgeText, /First/);

  const visit2 = recordLostVisit(visit1);
  assert.equal(visit2.visitCount, 2);
  assert.equal(getVisitGreeting(visit2).isHonoraryKeeper, false);
  assert.match(getVisitGreeting(visit2).badgeText, /Visit #2/);

  const visit3 = recordLostVisit(visit2);
  assert.equal(visit3.visitCount, 3);
  assert.equal(getVisitGreeting(visit3).isHonoraryKeeper, true);
  assert.match(getVisitGreeting(visit3).badgeText, /Honorary/);
});

test('recordRescuedBloom deduplicates paths and preserves newest entries up to 6', () => {
  let state = EMPTY_VISIT_MEMORY;
  state = recordRescuedBloom(state, {
    path: '/oak',
    seedVariety: 'Muted Rose Harebell',
    parcelCode: 'MG-688',
  });
  state = recordRescuedBloom(state, {
    path: '/clover-lane',
    seedVariety: 'Apricot Meadowsweet',
    parcelCode: 'MG-204',
  });
  state = recordRescuedBloom(state, {
    path: '/oak',
    seedVariety: 'Muted Rose Harebell',
    parcelCode: 'MG-688',
  });

  assert.equal(state.rescuedBlooms.length, 2);
  assert.equal(state.rescuedBlooms[0]?.path, '/oak');
});
