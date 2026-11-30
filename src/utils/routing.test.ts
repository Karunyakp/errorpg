import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyPath,
  formatMissingPath,
  canSafelyGoBack,
  getLostDistanceProfile,
  suggestWayBack,
  extractLostSeedSegment,
} from './routing';

test('classifyPath identifies valid 200 routes and genuine 404 routes', () => {
  assert.equal(classifyPath('/').kind, 'not-found-showcase');
  assert.equal(classifyPath('/').statusCode, 200);

  assert.equal(classifyPath('/home').kind, 'home');
  assert.equal(classifyPath('/home/').statusCode, 200);

  assert.equal(classifyPath('/village-3d').kind, 'village-3d');
  assert.equal(classifyPath('/village-3d/').statusCode, 200);

  const topLevelMissing = classifyPath('/this-page-does-not-exist');
  assert.equal(topLevelMissing.kind, 'not-found');
  assert.equal(topLevelMissing.statusCode, 404);
  assert.equal(topLevelMissing.normalizedPath, '/this-page-does-not-exist');

  const nestedMissing = classifyPath('/garden/flowers/missing-page');
  assert.equal(nestedMissing.kind, 'not-found');
  assert.equal(nestedMissing.statusCode, 404);
  assert.equal(nestedMissing.normalizedPath, '/garden/flowers/missing-page');

  assert.equal(classifyPath('/api/health').kind, 'api');
  assert.equal(classifyPath('/src/main.tsx').kind, 'asset');
  assert.equal(classifyPath('/assets/index.css').kind, 'asset');
});

test('formatMissingPath returns deterministic parcel metadata for missing URLs', () => {
  const first = formatMissingPath('/garden/flowers/missing-page');
  const repeat = formatMissingPath('/garden/flowers/missing-page');
  assert.deepEqual(first, repeat);
  assert.equal(first.displayPath, '/garden/flowers/missing-page');
  assert.match(first.parcelCode, /^MG-\d{3}$/);
  assert.ok(first.seedVariety.length > 0);

  const malformed = formatMissingPath('/%E0%A4%A');
  assert.equal(malformed.displayPath, '/%E0%A4%A');
});

test('canSafelyGoBack only allows same-origin history with prior entries', () => {
  assert.equal(canSafelyGoBack(1, 'http://localhost:3000/', 'http://localhost:3000'), false);
  assert.equal(canSafelyGoBack(3, '', 'http://localhost:3000'), false);
  assert.equal(canSafelyGoBack(3, 'https://external.example/', 'http://localhost:3000'), false);
  assert.equal(canSafelyGoBack(2, 'http://localhost:3000/', 'http://localhost:3000'), true);
});

test('getLostDistanceProfile scales lanterns, bends, and zone titles with path length', () => {
  const shortPath = getLostDistanceProfile('/oak');
  assert.equal(shortPath.tier, 'near');
  assert.equal(shortPath.charCount, 3);
  assert.equal(shortPath.segmentCount, 1);
  assert.equal(shortPath.lanternCount, 1);

  const mediumPath = getLostDistanceProfile('/this-page-does-not-exist');
  assert.equal(mediumPath.tier, 'hedge');
  assert.equal(mediumPath.charCount, 24);
  assert.equal(mediumPath.segmentCount, 1);
  assert.equal(mediumPath.lanternCount, 2);

  const longNestedPath = getLostDistanceProfile('/garden/flowers/missing-page/beyond-the-toadstool-hollow');
  assert.equal(longNestedPath.tier, 'woods');
  assert.equal(longNestedPath.segmentCount, 4);
  assert.equal(longNestedPath.lanternCount, 3);
  assert.equal(longNestedPath.progressPercent, 100);
});

test('suggestWayBack recommends matching village destinations based on URL clues', () => {
  assert.equal(suggestWayBack('/explore/meadow-walk').target, 'village-3d');
  assert.equal(suggestWayBack('/totally-unknown-route').target, 'home');
  assert.equal(suggestWayBack('/totally-unknown-route').href, '/home');
});

test('extractLostSeedSegment extracts the final URL segment and parent trail cleanly', () => {
  assert.deepEqual(extractLostSeedSegment('/oak'), {
    segment: 'oak',
    displaySegment: 'oak',
    parentTrail: '/',
  });
  assert.deepEqual(extractLostSeedSegment('/garden/flowers/missing-page/'), {
    segment: 'missing-page',
    displaySegment: 'missing-page',
    parentTrail: '/garden/flowers/',
  });
  const longSeg = extractLostSeedSegment('/woods/beyond-the-enormous-red-toadstool-hollow');
  assert.equal(longSeg.segment, 'beyond-the-enormous-red-toadstool-hollow');
  assert.ok(longSeg.displaySegment.endsWith('…'));
  assert.equal(longSeg.parentTrail, '/woods/');
});


