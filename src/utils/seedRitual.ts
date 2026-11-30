export type SeedRitualStep =
  | 'sealed'
  | 'opened'
  | 'planting'
  | 'sprouting'
  | 'leafing'
  | 'bloomed';

export interface SecretDiscoveries {
  hatWhispered: boolean;
  mushroomMailboxFound: boolean;
  journalUnlocked: boolean;
  secretStampEarned: boolean;
}

export interface RitualState {
  step: SeedRitualStep;
  growthStage: 0 | 1 | 2 | 3 | 4;
  postcardFlipped: boolean;
  discoveries: SecretDiscoveries;
}

export const INITIAL_RITUAL_STATE: RitualState = {
  step: 'sealed',
  growthStage: 0,
  postcardFlipped: false,
  discoveries: {
    hatWhispered: false,
    mushroomMailboxFound: false,
    journalUnlocked: false,
    secretStampEarned: false,
  },
};

export function openEnvelope(state: RitualState): RitualState {
  if (state.step !== 'sealed') return state;
  return {
    ...state,
    step: 'opened',
  };
}

export function startPlantingSeed(state: RitualState): RitualState {
  if (state.step !== 'sealed' && state.step !== 'opened') return state;
  return {
    ...state,
    step: 'planting',
    growthStage: 1,
  };
}

export function advanceGrowthStage(state: RitualState): RitualState {
  if (state.step === 'planting') {
    return { ...state, step: 'sprouting', growthStage: 2 };
  }
  if (state.step === 'sprouting') {
    return { ...state, step: 'leafing', growthStage: 3 };
  }
  if (state.step === 'leafing') {
    return {
      ...state,
      step: 'bloomed',
      growthStage: 4,
      discoveries: {
        ...state.discoveries,
        journalUnlocked: true,
        secretStampEarned: true,
      },
    };
  }
  return state;
}

export function completeBloomImmediately(state: RitualState): RitualState {
  return {
    ...state,
    step: 'bloomed',
    growthStage: 4,
    discoveries: {
      ...state.discoveries,
      journalUnlocked: true,
      secretStampEarned: true,
    },
  };
}

export function markSecretDiscovery(
  state: RitualState,
  secret: keyof Pick<SecretDiscoveries, 'hatWhispered' | 'mushroomMailboxFound'>,
): RitualState {
  return {
    ...state,
    discoveries: {
      ...state.discoveries,
      [secret]: true,
    },
  };
}

export function countDiscoveries(discoveries: SecretDiscoveries): {
  found: number;
  total: number;
} {
  const flags = [
    discoveries.hatWhispered,
    discoveries.mushroomMailboxFound,
    discoveries.secretStampEarned,
  ];
  return {
    found: flags.filter(Boolean).length,
    total: flags.length,
  };
}

export function getGrowthNarration(step: SeedRitualStep): string {
  switch (step) {
    case 'sealed':
      return 'A returned wax-sealed envelope from the village post office waits for you.';
    case 'opened':
      return 'Inside lies a tiny garden seed and a handwritten note from Mallow.';
    case 'planting':
      return 'The little seed nestles gently into the warm garden soil.';
    case 'sprouting':
      return 'A tender sage-green shoot pushes softly through the earth.';
    case 'leafing':
      return 'Tiny serrated leaves unfurl along a rising stem.';
    case 'bloomed':
      return 'A fairytale flower blooms in full glory, revealing Mallow’s secret postcard and stamp.';
  }
}
