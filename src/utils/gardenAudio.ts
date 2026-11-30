/**
 * Gentle, zero-dependency Web Audio storybook chimes for Mallow's 404 garden.
 * Strictly silent unless the visitor explicitly enables sound via the header toggle.
 */

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export type GardenSoundKind = 'envelope' | 'plant' | 'bloom' | 'secret' | 'toggle';

const CHORD_MAP: Record<GardenSoundKind, number[]> = {
  toggle: [523.25, 659.25],
  envelope: [440, 554.37, 659.25],
  plant: [392, 493.88, 587.33],
  bloom: [523.25, 659.25, 783.99, 1046.5],
  secret: [659.25, 880, 1046.5],
};

export function playGardenChime(kind: GardenSoundKind, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = CHORD_MAP[kind];
  const now = ctx.currentTime;

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = now + idx * 0.08;
    const duration = kind === 'bloom' ? 0.55 : 0.34;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.045, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + duration + 0.02);
  });
}
