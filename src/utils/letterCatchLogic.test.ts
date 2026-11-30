import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LETTER_CATCH_GOAL,
  LETTER_CATCH_MAX_HEARTS,
  extractFallingTokens,
} from './letterCatchLogic.ts';

test('extractFallingTokens turns missing URL into 404-prefixed uppercase tokens', () => {
  const tokens = extractFallingTokens('/garden/missing-page');
  assert.deepEqual(tokens.slice(0, 6), ['4', '0', '4', 'G', 'A', 'R']);
  assert.ok(tokens.length <= 15);
});

test('extractFallingTokens handles empty or slash-only path gracefully', () => {
  const tokens = extractFallingTokens('/');
  assert.deepEqual(tokens.slice(0, 4), ['4', '0', '4', 'M']);
  assert.equal(LETTER_CATCH_GOAL, 8);
  assert.equal(LETTER_CATCH_MAX_HEARTS, 3);
});
