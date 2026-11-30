export interface Vec2 {
  x: number;
  z: number;
}

export interface CircleObstacle {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export interface LostLetterItem {
  id: string;
  label: string;
  x: number;
  z: number;
  collected: boolean;
}

export interface VillageGameSnapshot {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  distanceWalked: number;
  collectedCount: number;
  totalLetters: number;
  delivered: boolean;
  elapsedSeconds: number;
  letters: LostLetterItem[];
}

export const VILLAGE_RADIUS = 19.5;
export const PLAYER_RADIUS = 0.65;
export const PLAYER_SPEED = 5.4;
export const LETTER_PICKUP_RADIUS = 1.65;
export const POST_OFFICE_DROP_ZONE = { x: 0, z: -6.8, radius: 3.1 };

/**
 * Deterministic rolling meadow height function so every cottage, mushroom,
 * flower, and Mallow sits flush on the ground with zero floating props.
 */
export function groundHeightAt(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);
  // Keep the central village footpath and post office plaza gently level
  const plazaFlatness = Math.min(1, Math.max(0, (distFromCenter - 4.5) / 8.0));
  const hill =
    Math.sin(x * 0.14) * Math.cos(z * 0.14) * 0.42 +
    Math.sin((x + z) * 0.09) * 0.24;
  return hill * plazaFlatness;
}

export const VILLAGE_OBSTACLES: CircleObstacle[] = [
  // Wooden Post Office at north plaza
  { id: 'post-office', x: 0, z: -10.4, radius: 2.85 },
  // Three fairytale cottages spaced with wide >= 4m open lanes
  { id: 'cottage-west', x: -9.8, z: -3.2, radius: 2.35 },
  { id: 'cottage-east', x: 9.6, z: -2.4, radius: 2.35 },
  { id: 'cottage-southwest', x: -8.2, z: 7.4, radius: 2.2 },
  // Giant spotted mushrooms
  { id: 'mushroom-nw', x: -5.4, z: -8.8, radius: 1.05 },
  { id: 'mushroom-ne', x: 6.2, z: -8.2, radius: 1.05 },
  { id: 'mushroom-se', x: 8.6, z: 6.8, radius: 1.15 },
];

export function createInitialLetters(): LostLetterItem[] {
  return [
    { id: 'letter-1', label: 'Clover Lane Letter', x: -4.2, z: 1.5, collected: false },
    { id: 'letter-2', label: 'Strawberry Patch Seed', x: 5.1, z: 2.2, collected: false },
    { id: 'letter-3', label: 'Toadstool Hollow Post', x: -11.5, z: 2.8, collected: false },
    { id: 'letter-4', label: 'Bellflower Note', x: 11.4, z: 3.4, collected: false },
    { id: 'letter-5', label: 'Brookside Return Mail', x: 0.4, z: 10.6, collected: false },
  ];
}

export function createInitialGameSnapshot(): VillageGameSnapshot {
  const letters = createInitialLetters();
  return {
    // Spawn Mallow on the open central footpath facing north toward the Post Office
    playerX: 0,
    playerZ: 4.2,
    playerYaw: Math.PI,
    distanceWalked: 0,
    collectedCount: 0,
    totalLetters: letters.length,
    delivered: false,
    elapsedSeconds: 0,
    letters,
  };
}

/**
 * Resolves movement, natural meadow perimeter clamping, circular obstacle
 * push-out, letter collection, and post-office delivery in pure math.
 */
export function stepVillageSimulation(
  state: VillageGameSnapshot,
  inputX: number,
  inputZ: number,
  dt: number,
): {
  next: VillageGameSnapshot;
  pickedUpId: string | null;
  justDelivered: boolean;
} {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  let nextX = state.playerX;
  let nextZ = state.playerZ;
  let nextYaw = state.playerYaw;
  let distanceWalked = state.distanceWalked;

  const inputLen = Math.hypot(inputX, inputZ);
  if (inputLen > 0.001) {
    const dirX = inputX / inputLen;
    const dirZ = inputZ / inputLen;
    const step = PLAYER_SPEED * clampedDt;
    nextX += dirX * step;
    nextZ += dirZ * step;
    nextYaw = Math.atan2(dirX, dirZ);
  }

  // Clamp smoothly within the natural tree-ring village meadow
  const radial = Math.hypot(nextX, nextZ);
  const maxR = VILLAGE_RADIUS - PLAYER_RADIUS;
  if (radial > maxR && radial > 0.001) {
    nextX = (nextX / radial) * maxR;
    nextZ = (nextZ / radial) * maxR;
  }

  // Push cleanly out of cottages, post office, and giant mushrooms
  for (const obs of VILLAGE_OBSTACLES) {
    const dx = nextX - obs.x;
    const dz = nextZ - obs.z;
    const dist = Math.hypot(dx, dz);
    const minDist = obs.radius + PLAYER_RADIUS;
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
  let pickedUpId: string | null = null;
  let collectedCount = state.collectedCount;
  const letters = state.letters.map((item) => {
    if (item.collected) return item;
    if (Math.hypot(nextX - item.x, nextZ - item.z) <= LETTER_PICKUP_RADIUS) {
      pickedUpId = item.id;
      collectedCount += 1;
      return { ...item, collected: true };
    }
    return item;
  });

  // Check delivery to the wooden Post Office porch once all letters are gathered
  let delivered = state.delivered;
  let justDelivered = false;
  if (!delivered && collectedCount === state.totalLetters) {
    const distToPost = Math.hypot(
      nextX - POST_OFFICE_DROP_ZONE.x,
      nextZ - POST_OFFICE_DROP_ZONE.z,
    );
    if (distToPost <= POST_OFFICE_DROP_ZONE.radius) {
      delivered = true;
      justDelivered = true;
    }
  }

  return {
    next: {
      playerX: nextX,
      playerZ: nextZ,
      playerYaw: nextYaw,
      distanceWalked,
      collectedCount,
      totalLetters: state.totalLetters,
      delivered,
      elapsedSeconds: state.elapsedSeconds + clampedDt,
      letters,
    },
    pickedUpId,
    justDelivered,
  };
}
