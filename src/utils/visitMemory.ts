export interface RescuedBloomEntry {
  path: string;
  seedVariety: string;
  parcelCode: string;
}

export interface VisitMemoryState {
  visitCount: number;
  rescuedBlooms: RescuedBloomEntry[];
}

export interface VisitGreeting {
  badgeText: string;
  whisper: string;
  isHonoraryKeeper: boolean;
}

const STORAGE_KEY = 'mallows_missing_garden_ledger_v1';

export const EMPTY_VISIT_MEMORY: VisitMemoryState = {
  visitCount: 0,
  rescuedBlooms: [],
};

/**
 * Pure update that increments the traveller's lost-garden visit count.
 */
export function recordLostVisit(prev: VisitMemoryState): VisitMemoryState {
  return {
    ...prev,
    visitCount: prev.visitCount + 1,
  };
}

/**
 * Pure update that presses a newly bloomed missing URL into the traveller's
 * herbarium ledger without duplicating identical paths (keeps latest 6).
 */
export function recordRescuedBloom(
  prev: VisitMemoryState,
  entry: RescuedBloomEntry,
): VisitMemoryState {
  const filtered = prev.rescuedBlooms.filter((item) => item.path !== entry.path);
  return {
    ...prev,
    rescuedBlooms: [entry, ...filtered].slice(0, 6),
  };
}

/**
 * Returns progressive, charming Mallow greetings so the 404 page surprises on
 * the first visit, remembers on the second, and awards Honorary Keeper status
 * on the third visit and beyond.
 */
export function getVisitGreeting(state: VisitMemoryState): VisitGreeting {
  if (state.visitCount <= 1) {
    return {
      badgeText: 'First Wandering Visit',
      whisper: 'Welcome to the Lost & Found Counter—every missing address here hides a tiny seed.',
      isHonoraryKeeper: false,
    };
  }

  if (state.visitCount === 2) {
    return {
      badgeText: `Visit #${state.visitCount} · Familiar Footsteps`,
      whisper: 'Back again, little traveller? Mallow kept the kettle warm and set aside a fresh envelope.',
      isHonoraryKeeper: false,
    };
  }

  return {
    badgeText: `Visit #${state.visitCount} · Honorary Lost-Letter Keeper`,
    whisper: `You’ve wandered down ${state.visitCount} unmapped garden lanes—Barnaby stamped your name into the brass ledger.`,
    isHonoraryKeeper: true,
  };
}

/**
 * Safe browser persistence wrapper that gracefully degrades in private tabs
 * or SSR environments.
 */
export function loadVisitMemory(): VisitMemoryState {
  if (typeof window === 'undefined') return EMPTY_VISIT_MEMORY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_VISIT_MEMORY;
    const parsed = JSON.parse(raw) as Partial<VisitMemoryState>;
    const visitCount =
      typeof parsed.visitCount === 'number' && Number.isFinite(parsed.visitCount) && parsed.visitCount >= 0
        ? Math.floor(parsed.visitCount)
        : 0;
    const rescuedBlooms = Array.isArray(parsed.rescuedBlooms)
      ? parsed.rescuedBlooms
          .filter(
            (item): item is RescuedBloomEntry =>
              Boolean(item) &&
              typeof item.path === 'string' &&
              typeof item.seedVariety === 'string' &&
              typeof item.parcelCode === 'string',
          )
          .slice(0, 6)
      : [];
    return { visitCount, rescuedBlooms };
  } catch {
    return EMPTY_VISIT_MEMORY;
  }
}

export function saveVisitMemory(state: VisitMemoryState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or storage restriction errors
  }
}
