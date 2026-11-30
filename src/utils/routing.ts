export type RouteClassification =
  | { kind: 'not-found-showcase'; statusCode: 200; normalizedPath: '/' }
  | { kind: 'home'; statusCode: 200; normalizedPath: '/home' }
  | { kind: 'village-3d'; statusCode: 200; normalizedPath: '/village-3d' }
  | { kind: 'api'; statusCode: 200; normalizedPath: string }
  | { kind: 'asset'; statusCode: 200; normalizedPath: string }
  | { kind: 'not-found'; statusCode: 404; normalizedPath: string };

export interface LostParcelMetadata {
  displayPath: string;
  parcelCode: string;
  meadowSector: string;
  seedVariety: string;
  flowerColorHex: string;
  flowerAccentHex: string;
  petalCount: number;
  postmarkNote: string;
}

const STATIC_ASSET_EXT_RE =
  /\.(?:js|mjs|cjs|css|map|png|jpe?g|webp|gif|svg|ico|woff2?|ttf|eot|otf|mp4|webm|json|txt|xml)$/i;

const INTERNAL_DEV_PREFIXES = ['/@vite', '/@react-refresh', '/@fs', '/@id', '/src/', '/node_modules/', '/assets/'];

/**
 * Classifies an incoming pathname so both the Express HTTP server and React
 * application agree on valid 200 routes vs. genuine HTTP 404 garden routes.
 */
export function classifyPath(rawPathname: string): RouteClassification {
  const pathOnly = rawPathname.split('?')[0]?.split('#')[0] ?? '/';
  const cleaned = pathOnly.length > 1 ? pathOnly.replace(/\/+$/, '') : pathOnly || '/';

  if (cleaned === '/api' || cleaned.startsWith('/api/')) {
    return { kind: 'api', statusCode: 200, normalizedPath: cleaned };
  }

  if (
    INTERNAL_DEV_PREFIXES.some((prefix) => cleaned.startsWith(prefix)) ||
    STATIC_ASSET_EXT_RE.test(cleaned)
  ) {
    return { kind: 'asset', statusCode: 200, normalizedPath: cleaned };
  }

  if (cleaned === '/' || cleaned === '') {
    return { kind: 'not-found-showcase', statusCode: 200, normalizedPath: '/' };
  }

  if (cleaned === '/home') {
    return { kind: 'home', statusCode: 200, normalizedPath: '/home' };
  }

  if (cleaned === '/village-3d') {
    return { kind: 'village-3d', statusCode: 200, normalizedPath: '/village-3d' };
  }

  return { kind: 'not-found', statusCode: 404, normalizedPath: cleaned };
}

/**
 * Deterministic string hash so every missing URL blooms into a consistent,
 * memorable seed variety and village parcel number.
 */
function hashPath(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

const SEED_VARIETIES = [
  {
    name: 'Apricot Meadowsweet',
    color: '#F8C9BA',
    accent: '#B87579',
    sector: 'Clover Brook Lane',
    petals: 6,
    note: 'Found tucked beside the red-capped toadstool.',
  },
  {
    name: 'Buttercream Bellflower',
    color: '#FFF1CB',
    accent: '#C98A63',
    sector: 'Thimbleberry Hollow',
    petals: 5,
    note: 'Carried south on a warm morning draft.',
  },
  {
    name: 'Dusty Blue Forget-Me-Not',
    color: '#C8D8D9',
    accent: '#592A35',
    sector: 'Pebble Bridge Corner',
    petals: 6,
    note: 'Returned gently by the robin post-carrier.',
  },
  {
    name: 'Wild Strawberry Blossom',
    color: '#F6B8A8',
    accent: '#592A35',
    sector: 'Bramble Gate Row',
    petals: 5,
    note: 'Resting neatly under a dewy strawberry leaf.',
  },
  {
    name: 'Muted Rose Harebell',
    color: '#E7B0B2',
    accent: '#8D4952',
    sector: 'Postmaster’s Orchard',
    petals: 7,
    note: 'Sorted twice at the wooden counter before sprouting.',
  },
];

/**
 * Formats a missing URL into a safe, human-readable postal address label
 * and assigns a deterministic botanical seed identity.
 */
export function formatMissingPath(rawPathname: string): LostParcelMetadata {
  let decoded = rawPathname || '/lost-in-the-meadow';
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Keep raw path if percent-encoding is malformed
  }

  const trimmed = decoded.trim();
  const displayPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const hash = hashPath(displayPath);
  const variety = SEED_VARIETIES[hash % SEED_VARIETIES.length];
  const parcelNum = String((hash % 899) + 101);

  return {
    displayPath: displayPath.length > 68 ? `${displayPath.slice(0, 65)}...` : displayPath,
    parcelCode: `MG-${parcelNum}`,
    meadowSector: variety.sector,
    seedVariety: variety.name,
    flowerColorHex: variety.color,
    flowerAccentHex: variety.accent,
    petalCount: variety.petals,
    postmarkNote: variety.note,
  };
}

/**
 * Determines whether browser back navigation is safe to invoke or whether we
 * should gracefully return the visitor directly to the village homepage "/".
 */
export function canSafelyGoBack(
  historyLength: number,
  referrer: string,
  currentOrigin: string,
): boolean {
  if (historyLength <= 1) return false;
  if (!referrer) return false;
  try {
    const refUrl = new URL(referrer);
    return refUrl.origin === currentOrigin;
  } catch {
    return false;
  }
}

export type LostDistanceTier = 'near' | 'hedge' | 'woods';

export interface LostDistanceProfile {
  tier: LostDistanceTier;
  charCount: number;
  segmentCount: number;
  zoneTitle: string;
  distanceCaption: string;
  lanternCount: 1 | 2 | 3;
  progressPercent: number;
}

/**
 * Computes a deterministic distance profile from the missing URL's length
 * and directory depth so the hand-painted Lost & Found header visibly
 * adapts its footpath bends, hanging lanterns, and field notes.
 */
export function getLostDistanceProfile(rawPathname: string): LostDistanceProfile {
  let decoded = rawPathname || '/';
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Keep raw pathname if percent-encoding is malformed
  }

  const cleaned = decoded.split('?')[0]?.split('#')[0]?.trim() || '/';
  const normalized = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  const withoutLeadingSlash = normalized.replace(/^\/+|\/+$/g, '');
  const charCount = withoutLeadingSlash.length;
  const segments = withoutLeadingSlash ? withoutLeadingSlash.split('/').filter(Boolean) : [];
  const segmentCount = Math.max(1, segments.length);

  // Clamp visual progress between 18% and 100% across 1..54 chars
  const progressPercent = Math.min(100, Math.max(18, Math.round((charCount / 48) * 100)));

  if (charCount <= 16) {
    return {
      tier: 'near',
      charCount,
      segmentCount,
      zoneTitle: 'Just Past the Garden Gate',
      distanceCaption: 'A short detour — Mallow can still hear the post-office bell.',
      lanternCount: 1,
      progressPercent,
    };
  }

  if (charCount <= 34) {
    return {
      tier: 'hedge',
      charCount,
      segmentCount,
      zoneTitle: 'Deep in the Clover Hedge',
      distanceCaption: 'A winding turn — Mallow lit two brass lanterns to guide you back.',
      lanternCount: 2,
      progressPercent,
    };
  }

  return {
    tier: 'woods',
    charCount,
    segmentCount,
    zoneTitle: 'Far Beyond the Toadstool Woods',
    distanceCaption: 'A long storybook ramble — Mallow brought the brass compass and three lanterns.',
    lanternCount: 3,
    progressPercent,
  };
}

export interface WayBackSuggestion {
  target: 'home' | 'village-3d';
  label: string;
  reason: string;
  href: string;
}

/**
 * Inspects the missing URL for gentle clues about where the visitor may
 * have meant to go, offering a smart shortcut back to a real destination.
 */
export function suggestWayBack(rawPathname: string): WayBackSuggestion {
  const lower = (rawPathname || '').toLowerCase();

  if (/(3d|game|play|walk|meadow|explore|map|world|mouse|mallow)/.test(lower)) {
    return {
      target: 'village-3d',
      label: 'Walk the 3D Meadow',
      reason: 'That address sounds like a meadow stroll — Mallow’s 3D village is right this way.',
      href: '/village-3d',
    };
  }

  return {
    target: 'home',
    label: 'Return to Village Hearth',
    reason: 'The warm village cottage hearth and garden map are waiting safely at /home.',
    href: '/home',
  };
}

export interface LostSeedSegmentInfo {
  segment: string;
  displaySegment: string;
  parentTrail: string;
}

/**
 * Extracts the final missing URL segment so the draggable Lost Seed token
 * represents the exact wandering fragment of the visitor's URL.
 */
export function extractLostSeedSegment(rawPathname: string): LostSeedSegmentInfo {
  let decoded = rawPathname || '/clover-lane';
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Keep raw pathname if percent-encoding is malformed
  }

  const cleaned = decoded.split('?')[0]?.split('#')[0]?.trim() || '/clover-lane';
  const parts = cleaned.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  const segment = parts.length > 0 ? parts[parts.length - 1] : 'clover-lane';
  const parentParts = parts.slice(0, -1);
  const parentTrail = parentParts.length > 0 ? `/${parentParts.join('/')}/` : '/';
  const displaySegment = segment.length > 26 ? `${segment.slice(0, 23)}…` : segment;

  return {
    segment,
    displaySegment,
    parentTrail,
  };
}


