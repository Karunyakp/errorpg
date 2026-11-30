import { extractLostSeedSegment, formatMissingPath } from '../utils/routing';

export type StoryBeat =
  | 'explore'
  | 'ready_to_plant'
  | 'blooming'
  | 'portal_open'
  | 'home_reached';

export type InteractableZoneId =
  | 'barnaby'
  | 'soil_bed'
  | 'guestbook_lectern'
  | 'secret_mailbox'
  | 'home_portal'
  | 'doll_pippa'
  | 'doll_clover'
  | 'doll_rosalie';

export interface StoryLetterNode {
  id: string;
  token: string;
  label: string;
  storyLine: string;
  x: number;
  z: number;
  collected: boolean;
}

export interface CircleObstacle {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export interface StoryWorldSnapshot {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  distanceWalked: number;
  beat: StoryBeat;
  bloomProgress: number; // 0 to 1 for smooth 3D flower growth
  collectedCount: number;
  totalLetters: number;
  secretFound: boolean;
  talkedToBarnaby: boolean;
  elapsedSeconds: number;
  nearbyZone: InteractableZoneId | null;
  letters: StoryLetterNode[];
}

export const STORY_VILLAGE_RADIUS = 19.5;
export const STORY_PLAYER_RADIUS = 0.65;
export const STORY_PLAYER_SPEED = 5.6;
export const STORY_PICKUP_RADIUS = 1.75;

export const STORY_ZONES: Record<
  InteractableZoneId,
  { x: number; z: number; radius: number; title: string; actionLabel: string }
> = {
  doll_pippa: {
    x: -2.4,
    z: 4.5,
    radius: 2.35,
    title: 'Pippa the Ribbon Doll',
    actionLabel: 'Wave to Pippa',
  },
  doll_clover: {
    x: 2.55,
    z: 1.5,
    radius: 2.35,
    title: 'Clover the Lantern Doll',
    actionLabel: 'Greet Clover',
  },
  doll_rosalie: {
    x: 3.15,
    z: -4.4,
    radius: 2.35,
    title: 'Rosalie the Blossom Doll',
    actionLabel: 'Say Hi to Rosalie',
  },
  barnaby: {
    x: 0,
    z: -6.8,
    radius: 3.1,
    title: 'Barnaby Bear at Post Office 404',
    actionLabel: 'Talk to Barnaby',
  },
  soil_bed: {
    x: 0,
    z: 0.2,
    radius: 2.65,
    title: 'Sunlit Garden Soil Bed',
    actionLabel: 'Plant Lost Seed',
  },
  guestbook_lectern: {
    x: 4.5,
    z: -6.2,
    radius: 2.4,
    title: 'Guestbook of the Lost Lectern',
    actionLabel: 'Open Guestbook',
  },
  secret_mailbox: {
    x: -5.4,
    z: -7.1,
    radius: 2.2,
    title: 'Hidden Toadstool Mailbox',
    actionLabel: 'Peek Inside Mailbox',
  },
  home_portal: {
    x: 0,
    z: -2.4,
    radius: 2.2,
    title: 'Bloomed Archway Home',
    actionLabel: 'Step Home',
  },
};

export const STORY_OBSTACLES: CircleObstacle[] = [
  { id: 'post-office', x: 0, z: -10.8, radius: 2.85 },
  { id: 'cottage-west', x: -10.2, z: -3.0, radius: 2.35 },
  { id: 'cottage-east', x: 10.2, z: -2.2, radius: 2.35 },
  { id: 'cottage-southwest', x: -8.6, z: 7.8, radius: 2.2 },
  { id: 'mushroom-nw', x: -5.6, z: -8.8, radius: 1.05 },
  { id: 'mushroom-ne', x: 6.4, z: -8.4, radius: 1.05 },
  { id: 'mushroom-se', x: 8.8, z: 7.0, radius: 1.15 },
  { id: 'doll-pippa', x: -2.4, z: 4.5, radius: 0.55 },
  { id: 'doll-clover', x: 2.55, z: 1.5, radius: 0.55 },
  { id: 'doll-rosalie', x: 3.15, z: -4.4, radius: 0.55 },
];

/**
 * Deterministic gently rolling meadow height function so every 3D prop,
 * welcoming doll, cottage, and blooming flower sits flush on the ground.
 */
export function storyGroundHeightAt(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);
  const plazaFlatness = Math.min(1, Math.max(0, (distFromCenter - 5.2) / 8.0));
  const hill =
    Math.sin(x * 0.14) * Math.cos(z * 0.14) * 0.42 +
    Math.sin((x + z) * 0.09) * 0.24;
  return hill * plazaFlatness;
}

/**
 * Extracts 3 distinct story tokens from the visitor's missing URL
 * (for example, "/garden/flowers/missing-page" -> ["/garden", "/flowers", "/missing-page"]).
 */
export function buildStoryLettersForPath(requestedPath: string): StoryLetterNode[] {
  const parcel = formatMissingPath(requestedPath);
  const seedInfo = extractLostSeedSegment(requestedPath);
  const cleanSegments = parcel.displayPath
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);

  const token1 = cleanSegments[0] || '404';
  const token2 = cleanSegments[1] || parcel.meadowSector.split(' ')[0]?.toLowerCase() || 'clover';
  const token3 = seedInfo.displaySegment || 'missing-page';

  return [
    {
      id: 'story-letter-1',
      token: `/${token1}`,
      label: `First Page: /${token1}`,
      storyLine: `Mallow catches "/${token1}" fluttering beside the western cottage—still warm from the post-bag!`,
      x: -5.4,
      z: 2.4,
      collected: false,
    },
    {
      id: 'story-letter-2',
      token: `/${token2}`,
      label: `Second Page: /${token2}`,
      storyLine: `Tucked by the wild strawberry patch, Mallow finds "/${token2}" shimmering with morning dew.`,
      x: 5.8,
      z: 2.2,
      collected: false,
    },
    {
      id: 'story-letter-3',
      token: `/${token3}`,
      label: `Lost Seed Envelope: /${token3}`,
      storyLine: `Inside "/${token3}" sleeps a ${parcel.seedVariety} seed! Carry it to the glowing Garden Soil Bed in the center plaza.`,
      x: 0.4,
      z: 9.8,
      collected: false,
    },
  ];
}

export function createInitialStorySnapshot(requestedPath: string): StoryWorldSnapshot {
  const letters = buildStoryLettersForPath(requestedPath);
  return {
    playerX: 0,
    playerZ: 5.6,
    playerYaw: Math.PI, // Facing north toward the welcoming dolls, Soil Bed & Post Office 404
    distanceWalked: 0,
    beat: 'explore', // Starts immediately in the live 3D world — zero start gate!
    bloomProgress: 0,
    collectedCount: 0,
    totalLetters: letters.length,
    secretFound: false,
    talkedToBarnaby: false,
    elapsedSeconds: 0,
    nearbyZone: null,
    letters,
  };
}

export function detectNearbyZone(
  x: number,
  z: number,
  beat: StoryBeat,
): InteractableZoneId | null {
  const candidates: InteractableZoneId[] = [
    'home_portal',
    'soil_bed',
    'guestbook_lectern',
    'secret_mailbox',
    'barnaby',
    'doll_pippa',
    'doll_clover',
    'doll_rosalie',
  ];

  let bestZone: InteractableZoneId | null = null;
  let bestDist = Infinity;

  for (const id of candidates) {
    if (id === 'home_portal' && beat !== 'portal_open' && beat !== 'home_reached') {
      continue;
    }
    if (
      id === 'soil_bed' &&
      (beat === 'blooming' || beat === 'portal_open' || beat === 'home_reached')
    ) {
      continue;
    }
    const zone = STORY_ZONES[id];
    const dist = Math.hypot(x - zone.x, z - zone.z);
    if (dist <= zone.radius && dist < bestDist) {
      bestDist = dist;
      bestZone = id;
    }
  }

  return bestZone;
}

export interface StoryStepResult {
  next: StoryWorldSnapshot;
  pickedUpLetter: StoryLetterNode | null;
  justFinishedBloom: boolean;
  enteredPortal: boolean;
}

/**
 * Pure per-frame 3D story simulation step: movement, obstacle push-out,
 * letter collection, 3D bloom progression, and zone proximity detection.
 */
export function stepStoryWorld(
  state: StoryWorldSnapshot,
  inputX: number,
  inputZ: number,
  dt: number,
): StoryStepResult {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  let nextX = state.playerX;
  let nextZ = state.playerZ;
  let nextYaw = state.playerYaw;
  let distanceWalked = state.distanceWalked;

  const inputLen = Math.hypot(inputX, inputZ);
  if (inputLen > 0.001) {
    const dirX = inputX / inputLen;
    const dirZ = inputZ / inputLen;
    const step = STORY_PLAYER_SPEED * clampedDt;
    nextX += dirX * step;
    nextZ += dirZ * step;
    nextYaw = Math.atan2(dirX, dirZ);
  }

  // Natural tree-ring meadow perimeter
  const radial = Math.hypot(nextX, nextZ);
  const maxR = STORY_VILLAGE_RADIUS - STORY_PLAYER_RADIUS;
  if (radial > maxR && radial > 0.001) {
    nextX = (nextX / radial) * maxR;
    nextZ = (nextZ / radial) * maxR;
  }

  // Smooth circular push-out from cottages, post office, giant mushrooms, and welcoming dolls
  for (const obs of STORY_OBSTACLES) {
    const dx = nextX - obs.x;
    const dz = nextZ - obs.z;
    const dist = Math.hypot(dx, dz);
    const minDist = obs.radius + STORY_PLAYER_RADIUS;
    if (dist < minDist) {
      if (dist < 0.0001) {
        nextZ += minDist;
      } else {
        const push = (minDist - dist) / dist;
        nextX += dx * push;
        nextZ += dz * push;
      }
    }
  }

  distanceWalked += Math.hypot(nextX - state.playerX, nextZ - state.playerZ);

  // Check lost letter pickups
  let pickedUpLetter: StoryLetterNode | null = null;
  let collectedCount = state.collectedCount;
  const letters = state.letters.map((item) => {
    if (item.collected) return item;
    if (Math.hypot(nextX - item.x, nextZ - item.z) <= STORY_PICKUP_RADIUS) {
      pickedUpLetter = item;
      collectedCount += 1;
      return { ...item, collected: true };
    }
    return item;
  });

  let beat: StoryBeat = state.beat;
  let bloomProgress = state.bloomProgress;
  let justFinishedBloom = false;

  if (beat === 'explore' && collectedCount >= state.totalLetters) {
    beat = 'ready_to_plant';
  }

  if (beat === 'blooming') {
    bloomProgress = Math.min(1, bloomProgress + clampedDt * 0.42);
    if (bloomProgress >= 1) {
      beat = 'portal_open';
      justFinishedBloom = true;
    }
  }

  let enteredPortal = false;
  if (beat === 'portal_open') {
    const pZone = STORY_ZONES.home_portal;
    if (Math.hypot(nextX - pZone.x, nextZ - pZone.z) <= 1.35) {
      beat = 'home_reached';
      enteredPortal = true;
    }
  }

  const nearbyZone = detectNearbyZone(nextX, nextZ, beat);

  return {
    next: {
      ...state,
      playerX: nextX,
      playerZ: nextZ,
      playerYaw: nextYaw,
      distanceWalked,
      beat,
      bloomProgress,
      collectedCount,
      elapsedSeconds: state.elapsedSeconds + clampedDt,
      nearbyZone,
      letters,
    },
    pickedUpLetter,
    justFinishedBloom,
    enteredPortal,
  };
}
