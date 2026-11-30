import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TRIVIA_QUESTIONS,
  checkTriviaAnswer,
} from './gardenRiddles.ts';

test('TRIVIA_QUESTIONS contains 3 well-formed questions', () => {
  assert.equal(TRIVIA_QUESTIONS.length, 3);
  TRIVIA_QUESTIONS.forEach((q) => {
    assert.ok(q.question.length > 10);
    assert.equal(q.options.length, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
  });
});

test('checkTriviaAnswer correctly validates answers', () => {
  assert.equal(checkTriviaAnswer(1, 0), true);
  assert.equal(checkTriviaAnswer(1, 1), false);
  assert.equal(checkTriviaAnswer(2, 1), true);
  assert.equal(checkTriviaAnswer(2, 0), false);
});
