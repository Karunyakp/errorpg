export type LetterGameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export const LETTER_CATCH_GOAL = 8;
export const LETTER_CATCH_MAX_HEARTS = 3;
export const LETTER_CATCH_BEST_SCORE_KEY = 'mallows_garden_letter_catch_best_v1';

/**
 * Extracts stylized single-character postal tokens from the visitor's actual
 * missing URL so every 404 route rains its own lost letters in Mallow's meadow.
 */
export function extractFallingTokens(rawPath: string): string[] {
  const cleaned = (rawPath || '/clover-lane')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();

  const base = ['4', '0', '4'];
  if (!cleaned) {
    return [...base, 'M', 'A', 'L', 'L', 'O', 'W'];
  }

  const chars = cleaned.slice(0, 12).split('');
  return [...base, ...chars];
}

export function loadBestCatchScore(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(LETTER_CATCH_BEST_SCORE_KEY);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

export function saveBestCatchScore(score: number): number {
  const safeScore = Math.max(0, Math.floor(score));
  const current = loadBestCatchScore();
  const best = Math.max(current, safeScore);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LETTER_CATCH_BEST_SCORE_KEY, String(best));
    } catch {
      // Ignore storage errors gracefully
    }
  }
  return best;
}
