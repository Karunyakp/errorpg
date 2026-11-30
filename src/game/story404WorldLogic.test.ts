import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STORY_ZONES,
  buildStoryLettersForPath,
  createInitialStorySnapshot,
  stepStoryWorld,
} from './story404WorldLogic.ts';

test('buildStoryLettersForPath maps nested missing URL segments into 3 story letters', () => {
  const letters = buildStoryLettersForPath('/garden/flowers/missing-page');
  assert.equal(letters.length, 3);
  assert.equal(letters[0].token, '/garden');
  assert.equal(letters[1].token, '/flowers');
  assert.equal(letters[2].token, '/missing-page');
});

test('createInitialStorySnapshot enters live explore mode immediately with welcoming doll zones', () => {
  const snap = createInitialStorySnapshot('/garden/flowers/missing-page');
  assert.equal(snap.beat, 'explore');
  assert.ok(STORY_ZONES.doll_pippa);
  assert.ok(STORY_ZONES.doll_clover);
  assert.ok(STORY_ZONES.doll_rosalie);
});

test('stepStoryWorld collects letters, advances to ready_to_plant, and grows 3D bloom to portal_open', () => {
  let snap = createInitialStorySnapshot('/garden/flowers/missing-page');

  for (const letter of snap.letters) {
    const res = stepStoryWorld(
      { ...snap, playerX: letter.x, playerZ: letter.z },
      0,
      0,
      0.016,
    );
    snap = res.next;
    assert.ok(res.pickedUpLetter !== null);
  }

  assert.equal(snap.collectedCount, 3);
  assert.equal(snap.beat, 'ready_to_plant');

  snap = { ...snap, beat: 'blooming', bloomProgress: 0.98 };
  const bloomed = stepStoryWorld(snap, 0, 0, 0.05);
  assert.equal(bloomed.justFinishedBloom, true);
  assert.equal(bloomed.next.beat, 'portal_open');

  const portalRes = stepStoryWorld(
    {
      ...bloomed.next,
      playerX: STORY_ZONES.home_portal.x,
      playerZ: STORY_ZONES.home_portal.z,
    },
    0,
    0,
    0.016,
  );
  assert.equal(portalRes.enteredPortal, true);
  assert.equal(portalRes.next.beat, 'home_reached');
});
