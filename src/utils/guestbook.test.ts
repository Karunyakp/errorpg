import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_GUESTBOOK_MESSAGE_LENGTH,
  SEED_GUESTBOOK_ENTRIES,
  addGuestbookEntry,
  createGuestbookEntry,
  removeGuestbookEntry,
  toggleEntryLantern,
  validateGuestbookMessage,
} from './guestbook.ts';

test('validateGuestbookMessage enforces minimum and maximum length', () => {
  assert.equal(validateGuestbookMessage('  ').valid, false);
  assert.equal(validateGuestbookMessage('hi').valid, false);
  assert.equal(validateGuestbookMessage('May your next path bloom!').valid, true);
  assert.equal(validateGuestbookMessage('a'.repeat(MAX_GUESTBOOK_MESSAGE_LENGTH + 1)).valid, false);
});

test('createGuestbookEntry defaults blank author and adds newest entry first', () => {
  const entry = createGuestbookEntry({
    author: '   ',
    message: 'Wishing you clover tea and safe roads home.',
    lostPath: '/garden/flowers/missing-page',
    stamp: 'lantern',
  });
  assert.equal(entry.author, 'A Wandering Traveller');
  assert.equal(entry.lostPath, '/garden/flowers/missing-page');
  assert.equal(entry.authoredByMe, true);

  const list = addGuestbookEntry(SEED_GUESTBOOK_ENTRIES, entry);
  assert.equal(list[0].id, entry.id);
  assert.equal(list.length, SEED_GUESTBOOK_ENTRIES.length + 1);
});

test('toggleEntryLantern increments/decrements count and removeGuestbookEntry deletes by id', () => {
  const targetId = SEED_GUESTBOOK_ENTRIES[0].id;
  const initialCount = SEED_GUESTBOOK_ENTRIES[0].lanterns;

  const warmed = toggleEntryLantern(SEED_GUESTBOOK_ENTRIES, targetId);
  assert.equal(warmed[0].lanterns, initialCount + 1);
  assert.equal(warmed[0].lanternedByMe, true);

  const unwarmed = toggleEntryLantern(warmed, targetId);
  assert.equal(unwarmed[0].lanterns, initialCount);
  assert.equal(unwarmed[0].lanternedByMe, false);

  const removed = removeGuestbookEntry(unwarmed, targetId);
  assert.equal(removed.some((item) => item.id === targetId), false);
});
