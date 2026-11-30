export type GuestbookStamp = 'clover' | 'rose' | 'acorn' | 'lantern';

export interface GuestbookEntry {
  id: string;
  author: string;
  message: string;
  lostPath: string;
  stamp: GuestbookStamp;
  createdAt: string;
  lanterns: number;
  lanternedByMe?: boolean;
  authoredByMe?: boolean;
}

export const GUESTBOOK_STORAGE_KEY = 'mallows_garden_guestbook_v1';
export const MAX_GUESTBOOK_MESSAGE_LENGTH = 180;
export const MAX_GUESTBOOK_AUTHOR_LENGTH = 32;
export const MAX_GUESTBOOK_ENTRIES = 40;

export const SEED_GUESTBOOK_ENTRIES: GuestbookEntry[] = [
  {
    id: 'seed-1',
    author: 'Pippa from Bramble Lane',
    message:
      'I took a wrong turn looking for recipes and stayed ten minutes catching letters with Mallow. May your next link bloom right where you need it!',
    lostPath: '/kitchen/lost-jam',
    stamp: 'rose',
    createdAt: '2026-11-28T14:20:00.000Z',
    lanterns: 7,
  },
  {
    id: 'seed-2',
    author: 'Taro the Night Owl',
    message:
      'To whoever lands here late at night: breathe easy, drink a warm glass of water, and carry a clover home from the meadow.',
    lostPath: '/midnight/stargazing',
    stamp: 'lantern',
    createdAt: '2026-11-29T02:15:00.000Z',
    lanterns: 12,
  },
  {
    id: 'seed-3',
    author: 'Barnaby Bear (Postmaster)',
    message:
      'Kettle is always on behind the wooden counter. Leave a wish for the next wanderer — every stray URL finds a friend here.',
    lostPath: '/clover-lane',
    stamp: 'acorn',
    createdAt: '2026-11-29T09:40:00.000Z',
    lanterns: 9,
  },
  {
    id: 'seed-4',
    author: 'Nora of Willow Creek',
    message:
      'Wishing gentle tailwinds and zero broken bookmarks to whoever reads this next.',
    lostPath: '/maps/north-meadow',
    stamp: 'clover',
    createdAt: '2026-11-29T18:05:00.000Z',
    lanterns: 5,
  },
];

const VALID_STAMPS = new Set<GuestbookStamp>(['clover', 'rose', 'acorn', 'lantern']);

export function validateGuestbookMessage(raw: string): { valid: boolean; error: string | null } {
  const trimmed = raw.trim();
  if (trimmed.length < 3) {
    return { valid: false, error: 'Please write at least 3 characters for the next wanderer.' };
  }
  if (trimmed.length > MAX_GUESTBOOK_MESSAGE_LENGTH) {
    return {
      valid: false,
      error: `Please keep your wish within ${MAX_GUESTBOOK_MESSAGE_LENGTH} characters.`,
    };
  }
  return { valid: true, error: null };
}

export function normalizeLostPathLabel(rawPath: string): string {
  const trimmed = (rawPath || '/clover-lane').trim();
  if (!trimmed || trimmed === '/') return '/clover-lane';
  const withSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withSlash.length > 42 ? `${withSlash.slice(0, 39)}...` : withSlash;
}

export function createGuestbookEntry(input: {
  author: string;
  message: string;
  lostPath: string;
  stamp: GuestbookStamp;
  now?: Date;
}): GuestbookEntry {
  const cleanAuthor =
    input.author.trim().slice(0, MAX_GUESTBOOK_AUTHOR_LENGTH) || 'A Wandering Traveller';
  const cleanMessage = input.message.trim().slice(0, MAX_GUESTBOOK_MESSAGE_LENGTH);
  const cleanStamp: GuestbookStamp = VALID_STAMPS.has(input.stamp) ? input.stamp : 'clover';
  const timestamp = (input.now ?? new Date()).toISOString();

  return {
    id: `wish-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    author: cleanAuthor,
    message: cleanMessage,
    lostPath: normalizeLostPathLabel(input.lostPath),
    stamp: cleanStamp,
    createdAt: timestamp,
    lanterns: 1,
    lanternedByMe: true,
    authoredByMe: true,
  };
}

export function addGuestbookEntry(
  existing: GuestbookEntry[],
  entry: GuestbookEntry,
): GuestbookEntry[] {
  return [entry, ...existing].slice(0, MAX_GUESTBOOK_ENTRIES);
}

export function toggleEntryLantern(
  existing: GuestbookEntry[],
  entryId: string,
): GuestbookEntry[] {
  return existing.map((entry) => {
    if (entry.id !== entryId) return entry;
    const nextLanterned = !entry.lanternedByMe;
    const nextCount = Math.max(0, entry.lanterns + (nextLanterned ? 1 : -1));
    return {
      ...entry,
      lanternedByMe: nextLanterned,
      lanterns: nextCount,
    };
  });
}

export function removeGuestbookEntry(
  existing: GuestbookEntry[],
  entryId: string,
): GuestbookEntry[] {
  return existing.filter((entry) => entry.id !== entryId);
}

export function loadGuestbookEntries(): GuestbookEntry[] {
  if (typeof window === 'undefined') return SEED_GUESTBOOK_ENTRIES;
  try {
    const raw = window.localStorage.getItem(GUESTBOOK_STORAGE_KEY);
    if (!raw) return SEED_GUESTBOOK_ENTRIES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return SEED_GUESTBOOK_ENTRIES;
    }
    const sanitized: GuestbookEntry[] = parsed
      .filter(
        (item): item is GuestbookEntry =>
          item &&
          typeof item.id === 'string' &&
          typeof item.author === 'string' &&
          typeof item.message === 'string' &&
          typeof item.lostPath === 'string',
      )
      .map((item) => ({
        id: item.id,
        author: item.author.slice(0, MAX_GUESTBOOK_AUTHOR_LENGTH) || 'A Wandering Traveller',
        message: item.message.slice(0, MAX_GUESTBOOK_MESSAGE_LENGTH),
        lostPath: normalizeLostPathLabel(item.lostPath),
        stamp: VALID_STAMPS.has(item.stamp) ? item.stamp : 'clover',
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        lanterns: typeof item.lanterns === 'number' && item.lanterns >= 0 ? item.lanterns : 1,
        lanternedByMe: Boolean(item.lanternedByMe),
        authoredByMe: Boolean(item.authoredByMe),
      }))
      .slice(0, MAX_GUESTBOOK_ENTRIES);

    return sanitized.length > 0 ? sanitized : SEED_GUESTBOOK_ENTRIES;
  } catch {
    return SEED_GUESTBOOK_ENTRIES;
  }
}

export function saveGuestbookEntries(entries: GuestbookEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUESTBOOK_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota or private-browsing errors gracefully
  }
}

export function formatEntryTimestamp(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recently';
  const diffMs = Math.max(0, now.getTime() - date.getTime());
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
