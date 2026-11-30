/**
 * Gentle, zero-dependency Web Audio storybook chimes & ambient nature soundscape
 * for Mallow's 404 garden.
 * Strictly silent unless the visitor explicitly turns it on.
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

export type GardenSoundKind =
  | 'envelope'
  | 'plant'
  | 'bloom'
  | 'secret'
  | 'toggle'
  | 'bell'
  | 'catch';

const CHORD_MAP: Record<GardenSoundKind, number[]> = {
  toggle: [523.25, 659.25],
  envelope: [440, 554.37, 659.25],
  plant: [392, 493.88, 587.33],
  bloom: [523.25, 659.25, 783.99, 1046.5],
  secret: [659.25, 880, 1046.5],
  bell: [1046.5, 1318.51, 1567.98],
  catch: [659.25, 783.99, 987.77],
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

/**
 * Ambient Garden Soundscape: Soft wind rustle + distant meadow crickets
 */
interface AmbientSoundscapeState {
  masterGain: GainNode;
  windSource: AudioBufferSourceNode;
  lfoOsc: OscillatorNode;
  cricketTimer: number | null;
}

let activeSoundscape: AmbientSoundscapeState | null = null;

function createPinkNoiseBuffer(ctx: AudioContext, seconds: number = 3): AudioBuffer {
  const bufferSize = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0,
    b1 = 0,
    b2 = 0,
    b3 = 0,
    b4 = 0,
    b5 = 0,
    b6 = 0;

  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
    b6 = white * 0.115926;
  }
  return buffer;
}

function scheduleCricketChirps(ctx: AudioContext, targetGain: GainNode) {
  if (!activeSoundscape) return;

  const now = ctx.currentTime;
  const numChirps = 3 + Math.floor(Math.random() * 3);
  const baseFreq = 4400 + Math.random() * 500;

  for (let c = 0; c < numChirps; c++) {
    const chirpStart = now + c * 0.06;
    const osc = ctx.createOscillator();
    const chirpGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, chirpStart);
    osc.frequency.linearRampToValueAtTime(baseFreq + 350, chirpStart + 0.03);

    chirpGain.gain.setValueAtTime(0.0001, chirpStart);
    chirpGain.gain.linearRampToValueAtTime(0.015, chirpStart + 0.015);
    chirpGain.gain.exponentialRampToValueAtTime(0.0001, chirpStart + 0.045);

    osc.connect(chirpGain);
    chirpGain.connect(targetGain);

    osc.start(chirpStart);
    osc.stop(chirpStart + 0.05);
  }

  // Schedule next chirp in 3 to 6 seconds
  const nextIntervalMs = 3000 + Math.random() * 3200;
  if (activeSoundscape) {
    activeSoundscape.cricketTimer = window.setTimeout(() => {
      scheduleCricketChirps(ctx, targetGain);
    }, nextIntervalMs);
  }
}

export function startGardenSoundscape(): boolean {
  if (typeof window === 'undefined') return false;
  const ctx = getAudioContext();
  if (!ctx) return false;

  if (activeSoundscape) {
    return true; // Already playing
  }

  try {
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + 1.2);
    masterGain.connect(ctx.destination);

    // 1. Soft wind generator
    const noiseBuffer = createPinkNoiseBuffer(ctx, 4);
    const windSource = ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.setValueAtTime(280, ctx.currentTime);
    windFilter.Q.setValueAtTime(1.8, ctx.currentTime);

    // Gentle LFO modulating wind frequency for natural gusts
    const lfoOsc = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfoOsc.type = 'sine';
    lfoOsc.frequency.setValueAtTime(0.12, ctx.currentTime); // slow breathing cycle
    lfoGain.gain.setValueAtTime(140, ctx.currentTime); // modulate ±140 Hz

    lfoOsc.connect(lfoGain);
    lfoGain.connect(windFilter.frequency);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.28, ctx.currentTime);

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(masterGain);

    windSource.start(0);
    lfoOsc.start(0);

    // 2. Distant meadow crickets
    const cricketGain = ctx.createGain();
    cricketGain.gain.setValueAtTime(0.2, ctx.currentTime);
    cricketGain.connect(masterGain);

    activeSoundscape = {
      masterGain,
      windSource,
      lfoOsc,
      cricketTimer: null,
    };

    scheduleCricketChirps(ctx, cricketGain);
    return true;
  } catch (err) {
    console.error('Failed to start ambient garden soundscape:', err);
    return false;
  }
}

export function stopGardenSoundscape(): void {
  if (!activeSoundscape) return;
  const ctx = getAudioContext();

  try {
    if (activeSoundscape.cricketTimer !== null) {
      window.clearTimeout(activeSoundscape.cricketTimer);
    }

    if (ctx && activeSoundscape.masterGain) {
      activeSoundscape.masterGain.gain.setValueAtTime(
        activeSoundscape.masterGain.gain.value,
        ctx.currentTime,
      );
      activeSoundscape.masterGain.gain.exponentialRampToValueAtTime(
        0.0001,
        ctx.currentTime + 0.6,
      );
    }

    const { windSource, lfoOsc } = activeSoundscape;
    setTimeout(() => {
      try {
        windSource.stop();
        windSource.disconnect();
        lfoOsc.stop();
        lfoOsc.disconnect();
      } catch {}
    }, 700);
  } finally {
    activeSoundscape = null;
  }
}

export function isGardenSoundscapeActive(): boolean {
  return activeSoundscape !== null;
}
