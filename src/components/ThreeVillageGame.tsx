import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  POST_OFFICE_DROP_ZONE,
  VILLAGE_RADIUS,
  createInitialGameSnapshot,
  groundHeightAt,
  stepVillageSimulation,
  type VillageGameSnapshot,
} from '../game/villageGameLogic';

type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

interface ThreeVillageGameProps {
  onExit: () => void;
  autostart?: boolean;
}

// Pre-allocated scratch math helpers (zero GC inside render loop)
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function createProceduralMeadowTexture(renderer: THREE.WebGLRenderer): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  // Warm sage-meadow watercolor base with rich painterly contrast
  ctx.fillStyle = '#7E9670';
  ctx.fillRect(0, 0, size, size);

  // Hand-painted soft mottled meadow patches
  for (let i = 0; i < 480; i++) {
    const x = (i * 173.3) % size;
    const y = (i * 257.1) % size;
    const r = 10 + (i % 26);
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(130, 152, 112, 0.42)'
        : i % 3 === 1
          ? 'rgba(218, 204, 156, 0.22)'
          : 'rgba(92, 116, 82, 0.32)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny wildflower speckles
  for (let i = 0; i < 160; i++) {
    const x = (i * 97.7) % size;
    const y = (i * 193.9) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 249, 236, 0.7)' : 'rgba(248, 201, 186, 0.65)';
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) {
    const x = (i * 61.3) % 256;
    const y = (i * 109.7) % 256;
    const shade = 105 + (i % 50);
    bCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    bCtx.fillRect(x, y, 4, 4);
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(9, 9);
  colorMap.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(9, 9);

  return { colorMap, bumpMap };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(89, 42, 53, 0.42)');
  grad.addColorStop(0.65, 'rgba(89, 42, 53, 0.16)');
  grad.addColorStop(1, 'rgba(89, 42, 53, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a composite 8-part storybook cottage pivoted at bottom-center.
 */
function buildStorybookCottage(
  wallHex: number,
  roofHex: number,
  shadowTex: THREE.CanvasTexture,
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();

  const plasterMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.88, metalness: 0.0 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.92, metalness: 0.0 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8c5845, roughness: 0.72, metalness: 0.05 });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xfff1cb,
    emissive: 0xffd584,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.1,
  });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb8, roughness: 0.95, metalness: 0.0 });

  // 1. Stone foundation plinth
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.2, 0.42, 12), stoneMat);
  base.position.y = 0.21;
  base.receiveShadow = true;
  group.add(base);

  // 2. Main cottage body
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.1, 2.6), plasterMat);
  body.position.y = 1.45;
  body.castShadow = castShadow;
  body.receiveShadow = true;
  group.add(body);

  // 3. Pitched fairytale roof (cone rotated 45 deg for 4-sided hip)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.75, 2.05, 4), roofMat);
  roof.position.y = 3.45;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = castShadow;
  group.add(roof);

  // 4. Stone chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.35, 0.52), stoneMat);
  chimney.position.set(0.9, 3.65, -0.5);
  chimney.castShadow = castShadow;
  group.add(chimney);

  // 5. Timber arched door frame + door
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.28, 0.16), woodMat);
  door.position.set(0, 1.04, 1.32);
  group.add(door);

  // 6 & 7. Warm glowing cottage windows
  const winGeo = new THREE.BoxGeometry(0.56, 0.56, 0.14);
  const winL = new THREE.Mesh(winGeo, windowMat);
  winL.position.set(-0.88, 1.55, 1.3);
  const winR = new THREE.Mesh(winGeo, windowMat);
  winR.position.set(0.88, 1.55, 1.3);
  group.add(winL, winR);

  // 8. Soft contact shadow disc
  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(2.65, 24),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.025;
  group.add(contact);

  return group;
}

/**
 * Builds the hero 9-part Wooden Animal Post Office landmark at the north plaza.
 */
function buildAnimalPostOffice(
  shadowTex: THREE.CanvasTexture,
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();

  const timberMat = new THREE.MeshStandardMaterial({ color: 0xb68462, roughness: 0.78, metalness: 0.04 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x6f4338, roughness: 0.65, metalness: 0.08 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0xd7b382, roughness: 0.94, metalness: 0.0 });
  const warmWindowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3cf,
    emissive: 0xffc96b,
    emissiveIntensity: 0.9,
    roughness: 0.22,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd6a95d, roughness: 0.28, metalness: 0.75 });
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xb87579, roughness: 0.55, metalness: 0.05 });

  // 1. Stone porch steps
  const porch = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.36, 4.4), darkWoodMat);
  porch.position.set(0, 0.18, 0.45);
  porch.receiveShadow = true;
  group.add(porch);

  // 2. Main wooden post office building
  const hall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 3.2), timberMat);
  hall.position.set(0, 1.66, -0.1);
  hall.castShadow = castShadow;
  hall.receiveShadow = true;
  group.add(hall);

  // 3. Tall fairytale gable roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.65, 2.55, 4), thatchMat);
  roof.position.set(0, 4.18, -0.1);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.08, 1.0, 0.95);
  roof.castShadow = castShadow;
  group.add(roof);

  // 4. Front porch awning
  const awning = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 1.45), berryMat);
  awning.position.set(0, 2.55, 2.05);
  awning.rotation.x = 0.22;
  awning.castShadow = castShadow;
  group.add(awning);

  // 5. Two carved porch pillars
  const pillarGeo = new THREE.CylinderGeometry(0.11, 0.13, 2.15, 8);
  const pLeft = new THREE.Mesh(pillarGeo, darkWoodMat);
  pLeft.position.set(-1.95, 1.4, 2.45);
  const pRight = new THREE.Mesh(pillarGeo, darkWoodMat);
  pRight.position.set(1.95, 1.4, 2.45);
  group.add(pLeft, pRight);

  // 6. Postal signboard above awning
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.58, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xfff9ec, roughness: 0.7 }),
  );
  sign.position.set(0, 3.02, 1.72);
  group.add(sign);

  // 7. Double timber doors + warm windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.65, 0.16), darkWoodMat);
  door.position.set(0, 1.2, 1.54);
  const wL = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.72, 0.16), warmWindowMat);
  wL.position.set(-1.26, 1.65, 1.53);
  const wR = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.72, 0.16), warmWindowMat);
  wR.position.set(1.26, 1.65, 1.53);
  group.add(door, wL, wR);

  // 8. Hanging brass lantern
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), brassMat);
  lantern.position.set(1.45, 2.05, 2.42);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), warmWindowMat);
  bulb.position.set(1.45, 2.02, 2.42);
  group.add(lantern, bulb);

  // 9. Ground contact shadow
  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 28),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.025;
  group.add(contact);

  return group;
}

/**
 * Builds a composite 6-part spotted fairytale mushroom.
 */
function buildGiantMushroom(
  scale: number,
  shadowTex: THREE.CanvasTexture,
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const stemPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.42, 0),
    new THREE.Vector2(0.32, 0.6),
    new THREE.Vector2(0.26, 1.3),
    new THREE.Vector2(0.34, 1.55),
  ];
  const stem = new THREE.Mesh(
    new THREE.LatheGeometry(stemPts, 14),
    new THREE.MeshStandardMaterial({ color: 0xfff4dc, roughness: 0.82 }),
  );
  stem.castShadow = castShadow;
  group.add(stem);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    new THREE.MeshStandardMaterial({ color: 0xb34a52, roughness: 0.48, metalness: 0.04 }),
  );
  cap.position.y = 1.38;
  cap.scale.set(1, 0.72, 1);
  cap.castShadow = castShadow;
  group.add(cap);

  // Cream mushroom spots
  const spotGeo = new THREE.SphereGeometry(0.14, 10, 8);
  const spotMat = new THREE.MeshStandardMaterial({ color: 0xfff9ec, roughness: 0.75 });
  const spots: Array<[number, number, number]> = [
    [0.52, 1.98, 0.36],
    [-0.58, 1.9, 0.28],
    [0.12, 2.12, -0.52],
    [-0.25, 2.02, -0.45],
    [0.64, 1.75, -0.32],
  ];
  for (const [sx, sy, sz] of spots) {
    const spot = new THREE.Mesh(spotGeo, spotMat);
    spot.position.set(sx, sy, sz);
    spot.scale.set(1, 0.55, 1);
    group.add(spot);
  }

  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(1.25, 18),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.025;
  group.add(contact);

  group.scale.setScalar(scale);
  return group;
}

/**
 * Builds composite 10-part Mallow the Mouse character pivoted at bottom-center.
 */
function buildMallow3D(shadowTex: THREE.CanvasTexture, castShadow: boolean): {
  root: THREE.Group;
  bodyGroup: THREE.Group;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const furMat = new THREE.MeshStandardMaterial({ color: 0xf7e7d2, roughness: 0.82 });
  const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xf8c9ba, roughness: 0.75 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x99ab88, roughness: 0.85 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xb87579, roughness: 0.78 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff1cb, roughness: 0.7 });
  const inkMat = new THREE.MeshStandardMaterial({ color: 0x592a35, roughness: 0.25, metalness: 0.1 });

  // 1. Plump body + sage waistcoat
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), vestMat);
  torso.position.y = 0.52;
  torso.scale.set(0.95, 1.15, 0.9);
  torso.castShadow = castShadow;
  bodyGroup.add(torso);

  // 2. Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), furMat);
  head.position.set(0, 1.1, 0.04);
  head.castShadow = castShadow;
  bodyGroup.add(head);

  // 3 & 4. Oversized round mouse ears + rosy interiors
  const earGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.09, 16);
  const earInnerGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.1, 14);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, furMat);
    ear.position.set(side * 0.34, 1.4, -0.02);
    ear.rotation.x = Math.PI / 2;
    ear.rotation.z = side * -0.25;
    const inner = new THREE.Mesh(earInnerGeo, innerEarMat);
    inner.position.set(side * 0.34, 1.4, 0.0);
    inner.rotation.x = Math.PI / 2;
    inner.rotation.z = side * -0.25;
    bodyGroup.add(ear, inner);
  }

  // 5. Snout & berry nose (facing +Z local)
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), furMat);
  snout.position.set(0, 1.04, 0.34);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), hatMat);
  nose.position.set(0, 1.08, 0.46);
  bodyGroup.add(snout, nose);

  // 6. Glossy dark eyes
  const eyeGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const eyeL = new THREE.Mesh(eyeGeo, inkMat);
  eyeL.position.set(-0.15, 1.16, 0.34);
  const eyeR = new THREE.Mesh(eyeGeo, inkMat);
  eyeR.position.set(0.15, 1.16, 0.34);
  bodyGroup.add(eyeL, eyeR);

  // 7 & 8. Knitted berry cap + butter-cream brim
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.075, 10, 18), creamMat);
  hatBrim.position.set(0, 1.44, 0.04);
  hatBrim.rotation.x = Math.PI / 2;
  const hatDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hatMat,
  );
  hatDome.position.set(0, 1.44, 0.04);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), innerEarMat);
  pom.position.set(0, 1.72, 0.04);
  bodyGroup.add(hatBrim, hatDome, pom);

  // 9. Curved tail
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.3, -0.38),
    new THREE.Vector3(0.22, 0.34, -0.68),
    new THREE.Vector3(0.32, 0.62, -0.82),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.045, 8, false), innerEarMat);
  bodyGroup.add(tail);

  // 10. Ground contact shadow
  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 20),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.025;
  root.add(contact);

  return { root, bodyGroup };
}

/**
 * Builds a floating collectible wax-sealed Lost Envelope pickup.
 */
function buildLostEnvelope3D(shadowTex: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();
  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xfff9ec,
    emissive: 0xfff1cb,
    emissiveIntensity: 0.25,
    roughness: 0.5,
  });
  const sealMat = new THREE.MeshStandardMaterial({
    color: 0xc96b70,
    roughness: 0.3,
    metalness: 0.1,
  });
  const glowRingMat = new THREE.MeshBasicMaterial({
    color: 0xfff1cb,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });

  const envelope = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.54, 0.12), paperMat);
  envelope.position.y = 1.05;
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 14), sealMat);
  seal.rotation.x = Math.PI / 2;
  seal.position.set(0, 1.03, 0.02);

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.76, 24), glowRingMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;

  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 18),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.025;

  group.add(envelope, seal, ring, contact);
  return group;
}

/**
 * Interactive 3D Miniature Storybook Village & Lost-Letter Foraging Game.
 * Follows all Three.js PBR, software-WebGL afterDraw pacing, composite model,
 * natural outdoor perimeter, and Game Shell guidelines.
 */
export const ThreeVillageGame: React.FC<ThreeVillageGameProps> = ({
  onExit,
  autostart = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<GamePhase>(autostart ? 'playing' : 'title');
  const [muted, setMuted] = useState(true); // Start with no sound (accessibility requirement)
  const [hudState, setHudState] = useState({
    collected: 0,
    total: 5,
    elapsed: 0,
    lastFoundLabel: '',
    readyToDeliver: false,
  });

  const phaseRef = useRef<GamePhase>(phase);
  const mutedRef = useRef<boolean>(muted);
  const simRef = useRef<VillageGameSnapshot>(createInitialGameSnapshot());
  const keysRef = useRef<Set<string>>(new Set());
  const touchDirRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const clickTargetRef = useRef<{ x: number; z: number } | null>(null);
  const squashRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
    document.body.dataset.state = phase;
    return () => {
      delete document.body.dataset.state;
    };
  }, [phase]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const playChime = useCallback((freq: number, duration = 0.16) => {
    if (mutedRef.current) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const pitchJitter = 0.96 + Math.random() * 0.08;
      osc.frequency.setValueAtTime(freq * pitchJitter, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Audio unavailable
    }
  }, []);

  const resetRun = useCallback(() => {
    const fresh = createInitialGameSnapshot();
    simRef.current = fresh;
    clickTargetRef.current = null;
    keysRef.current.clear();
    touchDirRef.current = { x: 0, z: 0 };
    squashRef.current = 0;
    setHudState({
      collected: 0,
      total: fresh.totalLetters,
      elapsed: 0,
      lastFoundLabel: '',
      readyToDeliver: false,
    });
  }, []);

  const handleStart = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    if (phaseRef.current === 'gameover') {
      resetRun();
    }
    keysRef.current.clear();
    setPhase('playing');
    playChime(523.25, 0.22);
  }, [playChime, resetRun]);

  const handleRestart = useCallback(() => {
    resetRun();
    setPhase('playing');
  }, [resetRun]);

  // Keyboard bindings (WASD, Arrows, Enter/Space to start, Esc/P to pause, R restart, M mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (phaseRef.current === 'title' && (code === 'Enter' || code === 'Space')) {
        e.preventDefault();
        handleStart();
        return;
      }
      if (code === 'Escape' || code === 'KeyP') {
        if (phaseRef.current === 'playing') {
          keysRef.current.clear();
          setPhase('paused');
        } else if (phaseRef.current === 'paused') {
          setPhase('playing');
        }
        return;
      }
      if (code === 'KeyM') {
        setMuted((prev) => !prev);
        return;
      }
      if (code === 'KeyR' && phaseRef.current !== 'title') {
        handleRestart();
        return;
      }
      if (
        code === 'KeyW' ||
        code === 'KeyA' ||
        code === 'KeyS' ||
        code === 'KeyD' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        if (phaseRef.current === 'playing') {
          e.preventDefault();
          clickTargetRef.current = null;
          keysRef.current.add(code);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const clearHeld = () => {
      keysRef.current.clear();
      touchDirRef.current = { x: 0, z: 0 };
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', clearHeld);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', clearHeld);
    };
  }, [handleRestart, handleStart]);

  // Mount Three.js WebGLRenderer and Scene ONCE in isolated container ref
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.86;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xebe5d1);
    scene.fog = new THREE.FogExp2(0xebe5d1, 0.011);

    // Studio PBR environment reflections on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      140,
    );
    camera.position.set(0, 10.5, 16.5);

    // Warm sunlit key light + balanced sky/meadow hemisphere fill
    const hemi = new THREE.HemisphereLight(0xc2d5d8, 0x7e946d, 0.52);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffebd0, 1.12);
    sun.position.set(14, 22, 12);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 65;
    const sd = 24;
    sun.shadow.camera.left = -sd;
    sun.shadow.camera.right = sd;
    sun.shadow.camera.top = sd;
    sun.shadow.camera.bottom = -sd;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(0xf3b8a6, 0.36);
    rim.position.set(-14, 10, -14);
    scene.add(rim);

    // Textures
    const { colorMap, bumpMap } = createProceduralMeadowTexture(renderer);
    const shadowTex = createContactShadowTexture();

    // Rolling extended outdoor meadow terrain (never boxed inside indoor walls)
    const terrainGeo = new THREE.PlaneGeometry(110, 110, 48, 48);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      posAttr.setY(i, groundHeightAt(vx, vz));
    }
    terrainGeo.computeVertexNormals();
    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: colorMap,
      bumpMap,
      bumpScale: 0.14,
      roughness: 0.94,
      metalness: 0.0,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    scene.add(terrain);

    // Winding cobblestone lane leading straight to the Post Office (offset Y + 0.03 to prevent Z-fighting)
    const pathCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.04, 12),
      new THREE.Vector3(-1.2, 0.04, 5.5),
      new THREE.Vector3(0.6, 0.04, -1.5),
      new THREE.Vector3(0, 0.04, -7.2),
    ]);
    const pathPoints = pathCurve.getPoints(36);
    const stoneGeo = new THREE.CylinderGeometry(0.68, 0.74, 0.08, 9);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xefe1c6, roughness: 0.9 });
    const stonesMesh = new THREE.InstancedMesh(stoneGeo, stoneMat, pathPoints.length);
    pathPoints.forEach((pt, idx) => {
      const y = groundHeightAt(pt.x, pt.z) + 0.03;
      _dummy.position.set(pt.x + (idx % 2 === 0 ? -0.18 : 0.18), y, pt.z);
      _dummy.scale.set(1.15, 1, 0.9 + (idx % 3) * 0.08);
      _dummy.rotation.set(0, idx * 0.7, 0);
      _dummy.updateMatrix();
      stonesMesh.setMatrixAt(idx, _dummy.matrix);
    });
    stonesMesh.instanceMatrix.needsUpdate = true;
    stonesMesh.computeBoundingSphere();
    scene.add(stonesMesh);

    const castShadow = !isSoftwareGl;

    // Landmark #1: Wooden Animal Post Office (framed in initial spawn vista!)
    const postOffice = buildAnimalPostOffice(shadowTex, castShadow);
    postOffice.position.set(0, groundHeightAt(0, -10.4), -10.4);
    scene.add(postOffice);

    // Glowing delivery beacon ring in front of the Post Office
    const beaconRing = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 2.25, 32),
      new THREE.MeshBasicMaterial({
        color: 0xf8c9ba,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
      }),
    );
    beaconRing.rotation.x = -Math.PI / 2;
    beaconRing.position.set(
      POST_OFFICE_DROP_ZONE.x,
      groundHeightAt(POST_OFFICE_DROP_ZONE.x, POST_OFFICE_DROP_ZONE.z) + 0.05,
      POST_OFFICE_DROP_ZONE.z,
    );
    scene.add(beaconRing);

    // Three pastel storybook cottages with deeper fairytale roofs
    const cottageSpecs: Array<[number, number, number, number, number]> = [
      [-9.8, -3.2, 0.45, 0xf7e6c4, 0xb97156],
      [9.6, -2.4, -0.5, 0xf2cfc0, 0xa35a62],
      [-8.2, 7.4, 0.95, 0xede1c7, 0x8c735a],
    ];
    for (const [cx, cz, rotY, wallHex, roofHex] of cottageSpecs) {
      const cottage = buildStorybookCottage(wallHex, roofHex, shadowTex, castShadow);
      cottage.position.set(cx, groundHeightAt(cx, cz), cz);
      cottage.rotation.y = rotY;
      scene.add(cottage);
    }

    // Giant spotted storybook mushrooms
    const mushroomSpecs: Array<[number, number, number]> = [
      [-5.4, -8.8, 1.15],
      [6.2, -8.2, 1.05],
      [8.6, 6.8, 1.25],
      [-13.5, 1.5, 0.85],
      [13.8, -6.5, 0.9],
    ];
    for (const [mx, mz, sc] of mushroomSpecs) {
      const mush = buildGiantMushroom(sc, shadowTex, castShadow);
      mush.position.set(mx, groundHeightAt(mx, mz), mz);
      scene.add(mush);
    }

    // Natural outdoor perimeter: dense InstancedMesh storybook birch/sage tree ring
    const treeCount = 54;
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 2.8, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0xd9c4ab, roughness: 0.88 });
    const canopyGeo = new THREE.DodecahedronGeometry(1.85, 1);
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
    const paletteTints = [0x899b7a, 0x768d68, 0xa2b188, 0xd89f90, 0xc4ab8b];

    for (let i = 0; i < treeCount; i++) {
      const angle = (i / treeCount) * Math.PI * 2 + (i % 2) * 0.06;
      const radius = VILLAGE_RADIUS + 2.2 + (i % 4) * 2.1;
      const tx = Math.cos(angle) * radius;
      const tz = Math.sin(angle) * radius;
      const ty = groundHeightAt(tx, tz);
      const scale = 0.88 + (i % 5) * 0.11;

      _dummy.position.set(tx, ty + 1.3 * scale, tz);
      _dummy.scale.set(scale, scale, scale);
      _dummy.rotation.set(0, angle, 0);
      _dummy.updateMatrix();
      trunks.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(tx, ty + 3.4 * scale, tz);
      _dummy.scale.set(scale * 1.1, scale * 1.25, scale * 1.1);
      _dummy.updateMatrix();
      canopies.setMatrixAt(i, _dummy.matrix);

      _color.setHex(paletteTints[i % paletteTints.length]);
      canopies.setColorAt(i, _color);
    }
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    canopies.computeBoundingSphere();
    scene.add(trunks, canopies);

    // Instanced wildflower & strawberry meadow tufts
    const flowerCount = 85;
    const bloomGeo = new THREE.SphereGeometry(0.24, 8, 8);
    const bloomMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    const meadowBlooms = new THREE.InstancedMesh(bloomGeo, bloomMat, flowerCount);
    const bloomPalette = [0xf8c9ba, 0xfff1cb, 0xc8d8d9, 0xd98084];
    for (let i = 0; i < flowerCount; i++) {
      const a = i * 2.39996;
      const r = 3.2 + Math.sqrt(i / flowerCount) * (VILLAGE_RADIUS - 3.6);
      const fx = Math.cos(a) * r;
      const fz = Math.sin(a) * r;
      const fy = groundHeightAt(fx, fz);
      const sc = 0.75 + (i % 4) * 0.2;
      _dummy.position.set(fx, fy + 0.18 * sc, fz);
      _dummy.scale.set(sc, sc * 0.7, sc);
      _dummy.rotation.set(0, a, 0);
      _dummy.updateMatrix();
      meadowBlooms.setMatrixAt(i, _dummy.matrix);
      _color.setHex(bloomPalette[i % bloomPalette.length]);
      meadowBlooms.setColorAt(i, _color);
    }
    meadowBlooms.instanceMatrix.needsUpdate = true;
    if (meadowBlooms.instanceColor) meadowBlooms.instanceColor.needsUpdate = true;
    meadowBlooms.computeBoundingSphere();
    scene.add(meadowBlooms);

    // Hero Player Character: Mallow 3D
    const mallow = buildMallow3D(shadowTex, castShadow);
    mallow.root.position.set(
      simRef.current.playerX,
      groundHeightAt(simRef.current.playerX, simRef.current.playerZ),
      simRef.current.playerZ,
    );
    scene.add(mallow.root);

    // Collectible Lost Letter Meshes
    const letterMeshes = new Map<string, THREE.Group>();
    for (const item of simRef.current.letters) {
      const mesh = buildLostEnvelope3D(shadowTex);
      mesh.position.set(item.x, groundHeightAt(item.x, item.z), item.z);
      scene.add(mesh);
      letterMeshes.set(item.id, mesh);
    }

    // Pooled pickup petal burst particles (fixed ring buffer, zero per-frame allocations)
    const PARTICLE_COUNT = 28;
    const pGeo = new THREE.OctahedronGeometry(0.11, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xfff1cb });
    const particleMesh = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_COUNT);
    particleMesh.frustumCulled = false;
    const pState = Array.from({ length: PARTICLE_COUNT }, () => ({
      x: 0,
      y: -10,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
    }));
    scene.add(particleMesh);

    const spawnBurst = (bx: number, by: number, bz: number) => {
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const ang = (i / PARTICLE_COUNT) * Math.PI * 2;
        const speed = 1.6 + (i % 5) * 0.55;
        pState[i].x = bx;
        pState[i].y = by + 0.9;
        pState[i].z = bz;
        pState[i].vx = Math.cos(ang) * speed;
        pState[i].vy = 2.4 + (i % 4) * 0.6;
        pState[i].vz = Math.sin(ang) * speed;
        pState[i].life = 0.75;
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Click-to-walk ground raycasting
    const onPointerDown = (e: PointerEvent) => {
      if (phaseRef.current !== 'playing') return;
      const rect = renderer.domElement.getBoundingClientRect();
      _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_ndc, camera);
      const hits = _raycaster.intersectObject(terrain, false);
      if (hits.length > 0) {
        clickTargetRef.current = { x: hits[0].point.x, z: hits[0].point.z };
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    // ResizeObserver for crisp layout transitions
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    // Main loop with GPU rAF vs software-WebGL afterDraw(tick) pacing
    let disposed = false;
    let frameId = 0;
    let lastNow = performance.now();
    let hudSyncAccum = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;
      const elapsedSec = now * 0.001;

      if (phaseRef.current === 'playing') {
        // Compute movement vector from keyboard, mobile D-pad, or click target
        let ix = touchDirRef.current.x;
        let iz = touchDirRef.current.z;
        const keys = keysRef.current;
        if (keys.has('KeyW') || keys.has('ArrowUp')) iz -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) iz += 1;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;

        if (ix === 0 && iz === 0 && clickTargetRef.current) {
          const dx = clickTargetRef.current.x - simRef.current.playerX;
          const dz = clickTargetRef.current.z - simRef.current.playerZ;
          if (Math.hypot(dx, dz) < 0.45) {
            clickTargetRef.current = null;
          } else {
            ix = dx;
            iz = dz;
          }
        }

        const stepRes = stepVillageSimulation(simRef.current, ix, iz, dt);
        simRef.current = stepRes.next;

        if (stepRes.pickedUpId) {
          const foundItem = stepRes.next.letters.find((l) => l.id === stepRes.pickedUpId);
          squashRef.current = 1.0;
          spawnBurst(
            stepRes.next.playerX,
            groundHeightAt(stepRes.next.playerX, stepRes.next.playerZ),
            stepRes.next.playerZ,
          );
          playChime(659.25 + stepRes.next.collectedCount * 55, 0.22);
          setHudState({
            collected: stepRes.next.collectedCount,
            total: stepRes.next.totalLetters,
            elapsed: Math.round(stepRes.next.elapsedSeconds),
            lastFoundLabel: foundItem?.label ?? 'Lost Letter',
            readyToDeliver: stepRes.next.collectedCount === stepRes.next.totalLetters,
          });
        }

        if (stepRes.justDelivered) {
          spawnBurst(POST_OFFICE_DROP_ZONE.x, 0.8, POST_OFFICE_DROP_ZONE.z);
          playChime(880, 0.38);
          setHudState({
            collected: stepRes.next.collectedCount,
            total: stepRes.next.totalLetters,
            elapsed: Math.round(stepRes.next.elapsedSeconds),
            lastFoundLabel: 'Delivered safely to Barnaby Bear!',
            readyToDeliver: false,
          });
          setPhase('gameover');
        }

        // Throttled HUD timer sync (~4 Hz)
        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.25) {
          hudSyncAccum = 0;
          setHudState((prev) => {
            const nextSec = Math.round(simRef.current.elapsedSeconds);
            if (prev.elapsed === nextSec) return prev;
            return { ...prev, elapsed: nextSec };
          });
        }
      }

      // Sync Mallow transform, travel-synced gait bob & squash-and-stretch
      const s = simRef.current;
      const groundY = groundHeightAt(s.playerX, s.playerZ);
      mallow.root.position.set(s.playerX, groundY, s.playerZ);
      mallow.root.rotation.y = s.playerYaw;

      squashRef.current = THREE.MathUtils.damp(squashRef.current, 0, 8, dt);
      const bobY = Math.abs(Math.sin(s.distanceWalked * 2.6)) * 0.14;
      mallow.bodyGroup.position.y = bobY;
      mallow.bodyGroup.scale.set(
        1 + squashRef.current * 0.18,
        1 - squashRef.current * 0.14 + bobY * 0.18,
        1 + squashRef.current * 0.18,
      );

      // Sync collectible Lost Letters visibility & gentle float
      for (const item of s.letters) {
        const mesh = letterMeshes.get(item.id);
        if (!mesh) continue;
        mesh.visible = !item.collected;
        if (!item.collected) {
          const baseY = groundHeightAt(item.x, item.z);
          mesh.position.y = baseY + Math.sin(elapsedSec * 2.4 + item.x) * 0.16;
          mesh.rotation.y = elapsedSec * 1.15 + item.z;
        }
      }

      // Pulse Post Office beacon ring brighter once all 5 letters are ready for delivery
      const ready = s.collectedCount === s.totalLetters && !s.delivered;
      const ringMat = beaconRing.material as THREE.MeshBasicMaterial;
      ringMat.opacity = ready ? 0.55 + Math.sin(elapsedSec * 4.5) * 0.22 : 0.22;
      beaconRing.scale.setScalar(ready ? 1.08 + Math.sin(elapsedSec * 3.2) * 0.08 : 1.0);

      // Update pooled particles
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = pState[i];
        if (p.life > 0) {
          p.life -= dt;
          p.vy -= 5.8 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          const sc = Math.max(0.01, p.life * 1.3);
          _dummy.position.set(p.x, p.y, p.z);
          _dummy.scale.setScalar(sc);
          _dummy.rotation.set(elapsedSec * 4, i, 0);
        } else {
          _dummy.position.set(0, -20, 0);
          _dummy.scale.setScalar(0.001);
        }
        _dummy.updateMatrix();
        particleMesh.setMatrixAt(i, _dummy.matrix);
      }
      particleMesh.instanceMatrix.needsUpdate = true;

      // Smooth damped camera: cinematic orbit on Title screen, follow-cam during Playing
      const dampAlpha = 1 - Math.exp(-5.5 * dt);
      if (phaseRef.current === 'title') {
        const orbitAngle = elapsedSec * 0.22;
        _camDesired.set(
          Math.sin(orbitAngle) * 16.5,
          9.4 + Math.sin(elapsedSec * 0.5) * 0.6,
          Math.cos(orbitAngle) * 16.5,
        );
        camera.position.lerp(_camDesired, dampAlpha);
        _camTarget.set(0, 1.8, -3.5);
        camera.lookAt(_camTarget);
      } else {
        _camDesired.set(s.playerX, groundY + 9.2, s.playerZ + 11.4);
        camera.position.lerp(_camDesired, dampAlpha);
        _camTarget.set(s.playerX, groundY + 1.15, s.playerZ - 1.2);
        camera.lookAt(_camTarget);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      colorMap.dispose();
      bumpMap.dispose();
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [playChime]);

  const setPad = (x: number, z: number) => {
    touchDirRef.current = { x, z };
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-[#FFF1CB] select-none"
      data-testid="three-village-shell"
    >
      {/* Isolated WebGL canvas mount — sibling to HUD so HUD state never recreates canvas */}
      <div
        ref={mountRef}
        data-testid="three-village-canvas"
        className="h-full w-full"
      />

      {/* TITLE SCREEN OVERLAY */}
      {phase === 'title' && (
        <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-5 sm:p-8">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onExit}
              aria-label="Return to storybook page"
              className="pointer-events-auto inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-md border border-[#592A35]/25 bg-[#FFF9EC]/95 px-4 py-2 text-xs font-semibold text-[#592A35] shadow-sm hover:bg-[#FFF1CB]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Back to Page</span>
            </button>
          </div>

          <div className="mx-auto flex max-w-lg flex-col items-center rounded-xl border border-[#592A35]/20 bg-[#FFF9EC]/94 px-6 py-7 text-center shadow-xl sm:px-8">
            {/* Custom Inline SVG Storybook Title Emblem */}
            <svg viewBox="0 0 280 76" className="h-auto w-64" role="img" aria-label="Mallow's 3D Meadow Mail Run">
              <path
                d="M 18 58 Q 140 68 262 58"
                fill="none"
                stroke="#B87579"
                strokeWidth="1.6"
                strokeDasharray="4 4"
              />
              <text
                x="140"
                y="24"
                textAnchor="middle"
                fill="#8E535C"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontSize="10"
                fontWeight="600"
                letterSpacing="2.4"
              >
                THREE.JS MINIATURE VILLAGE
              </text>
              <text
                x="140"
                y="50"
                textAnchor="middle"
                fill="#592A35"
                fontFamily="Fraunces, Georgia, serif"
                fontSize="24"
                fontWeight="700"
              >
                Mallow&apos;s Mail Run
              </text>
            </svg>

            <p className="mt-2 max-w-md text-sm leading-relaxed text-[#6B3B45]">
              Guide Mallow across the miniature meadow to gather 5 lost letters and deliver them safely to the Wooden Post Office.
            </p>

            <button
              type="button"
              data-start="true"
              onClick={handleStart}
              className="pointer-events-auto mt-5 inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-md bg-[#592A35] px-7 py-3 text-sm font-semibold text-[#FFF9EC] shadow-md transition-transform hover:scale-[1.02] hover:bg-[#6E3643]"
            >
              <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Start Foraging</span>
            </button>
          </div>

          <p className="text-center text-xs font-medium text-[#592A35]">
            WASD or Arrows Move · Click Meadow to Walk · Esc Pause · M Sound
          </p>
        </div>
      )}

      {/* ACTIVE PLAYING HUD (world-matched, zero backdrop-filter, >=85% unobstructed center) */}
      {phase === 'playing' && (
        <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-4 sm:p-5">
          {/* Top Perimeter Clusters */}
          <div className="flex items-start justify-between gap-3">
            {/* Top-Left: Letters Collected & Objective */}
            <div className="rounded-lg border border-[#592A35]/20 bg-[#FFF9EC]/94 px-4 py-2.5 shadow-md">
              <div className="flex items-baseline gap-3">
                <div>
                  <span className="block text-[10px] font-semibold tracking-[0.14em] text-[#8E535C]">
                    LOST LETTERS
                  </span>
                  <span
                    className="font-serif text-2xl font-bold tabular-nums text-[#592A35]"
                    data-testid="letters-counter"
                  >
                    {hudState.collected} / {hudState.total}
                  </span>
                </div>
                <div className="border-l border-[#592A35]/15 pl-3">
                  <span className="block text-[10px] font-semibold tracking-[0.14em] text-[#8E535C]">
                    TIME
                  </span>
                  <span className="font-serif text-xl font-semibold tabular-nums text-[#592A35]">
                    {hudState.elapsed}s
                  </span>
                </div>
              </div>
              <p className="mt-1 text-xs font-medium text-[#6B3B45]">
                {hudState.readyToDeliver
                  ? 'All letters found! Bring them to the Wooden Post Office north.'
                  : hudState.lastFoundLabel
                    ? `Found: ${hudState.lastFoundLabel}`
                    : 'Follow the warm floating envelopes across the meadow.'}
              </p>
            </div>

            {/* Top-Right: Compact Utility Icon Buttons */}
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setMuted((prev) => !prev);
                }}
                aria-label={muted ? 'Unmute meadow chimes' : 'Mute meadow chimes'}
                title="Toggle sound (M)"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-[#592A35]/20 bg-[#FFF9EC]/94 text-[#592A35] shadow-sm hover:bg-[#FFF1CB]"
              >
                {muted ? <VolumeX className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  keysRef.current.clear();
                  setPhase('paused');
                }}
                aria-label="Pause 3D village game"
                title="Pause (P)"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-[#592A35]/20 bg-[#FFF9EC]/94 text-[#592A35] shadow-sm hover:bg-[#FFF1CB]"
              >
                <Pause className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleRestart();
                }}
                aria-label="Restart foraging run"
                title="Restart (R)"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-[#592A35]/20 bg-[#FFF9EC]/94 text-[#592A35] shadow-sm hover:bg-[#FFF1CB]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onExit();
                }}
                aria-label="Exit 3D village"
                className="flex h-10 cursor-pointer items-center gap-1 rounded-md border border-[#592A35]/20 bg-[#592A35] px-3 text-xs font-semibold text-[#FFF9EC] shadow-sm hover:bg-[#6E3643]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Exit</span>
              </button>
            </div>
          </div>

          {/* Bottom Touch Controls (Mobile) & Subtle Hint (Desktop) */}
          <div className="flex items-end justify-between">
            <p className="hidden rounded-md border border-[#592A35]/15 bg-[#FFF9EC]/90 px-3 py-1.5 text-xs text-[#6B3B45] sm:block">
              WASD / Arrows or click ground to walk · Deliver all 5 letters to the Post Office
            </p>

            {/* Compact Touch D-Pad for Mobile Screens */}
            <div className="pointer-events-auto ml-auto grid grid-cols-3 gap-1.5 sm:hidden">
              <span />
              <button
                type="button"
                aria-label="Walk North"
                onPointerDown={() => setPad(0, -1)}
                onPointerUp={() => setPad(0, 0)}
                onPointerLeave={() => setPad(0, 0)}
                className="flex h-11 w-11 items-center justify-center rounded-md border border-[#592A35]/25 bg-[#FFF9EC]/95 text-[#592A35]"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <span />
              <button
                type="button"
                aria-label="Walk West"
                onPointerDown={() => setPad(-1, 0)}
                onPointerUp={() => setPad(0, 0)}
                onPointerLeave={() => setPad(0, 0)}
                className="flex h-11 w-11 items-center justify-center rounded-md border border-[#592A35]/25 bg-[#FFF9EC]/95 text-[#592A35]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Walk South"
                onPointerDown={() => setPad(0, 1)}
                onPointerUp={() => setPad(0, 0)}
                onPointerLeave={() => setPad(0, 0)}
                className="flex h-11 w-11 items-center justify-center rounded-md border border-[#592A35]/25 bg-[#FFF9EC]/95 text-[#592A35]"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Walk East"
                onPointerDown={() => setPad(1, 0)}
                onPointerUp={() => setPad(0, 0)}
                onPointerLeave={() => setPad(0, 0)}
                className="flex h-11 w-11 items-center justify-center rounded-md border border-[#592A35]/25 bg-[#FFF9EC]/95 text-[#592A35]"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAUSED MODAL */}
      {phase === 'paused' && (
        <div
          className="fixed inset-0 flex items-center justify-center bg-[#592A35]/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
        >
          <div className="w-full max-w-sm rounded-xl border border-[#592A35]/25 bg-[#FFF9EC] p-6 text-center shadow-2xl">
            <h2 id="pause-title" className="font-serif text-2xl font-semibold text-[#592A35]">
              Tea Break in the Meadow
            </h2>
            <p className="mt-2 text-sm text-[#6B3B45]">
              Letters gathered: <strong className="tabular-nums text-[#592A35]">{hudState.collected}/{hudState.total}</strong> · Time: <strong className="tabular-nums text-[#592A35]">{hudState.elapsed}s</strong>
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setPhase('playing')}
                className="min-h-[44px] cursor-pointer rounded-md bg-[#592A35] px-4 py-2.5 text-sm font-semibold text-[#FFF9EC] hover:bg-[#6E3643]"
              >
                Resume Foraging
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="min-h-[44px] cursor-pointer rounded-md border border-[#592A35]/25 bg-[#FFF1CB]/70 px-4 py-2.5 text-sm font-semibold text-[#592A35] hover:bg-[#FFF1CB]"
              >
                Restart Run
              </button>
              <button
                type="button"
                onClick={onExit}
                className="min-h-[44px] cursor-pointer rounded-md border border-[#592A35]/15 bg-[#FFF9EC] px-4 py-2.5 text-sm font-medium text-[#6B3B45] hover:text-[#592A35]"
              >
                Return to Storybook Page
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY MODAL */}
      {phase === 'gameover' && (
        <div
          className="fixed inset-0 flex items-center justify-center bg-[#592A35]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="victory-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#592A35]/25 bg-[#FFF9EC] p-6 text-center shadow-2xl sm:p-8">
            <p className="text-xs font-semibold tracking-[0.16em] text-[#8E535C]">
              POST OFFICE DELIVERY COMPLETE
            </p>
            <h2 id="victory-title" className="mt-1 font-serif text-3xl font-semibold text-[#592A35]">
              Every Lost Letter Found!
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#6B3B45]">
              Barnaby Bear tied all five envelopes with twine and poured warm strawberry tea for Mallow.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 rounded-lg border border-[#592A35]/12 bg-[#FFF1CB]/55 p-4">
              <div>
                <span className="block text-[11px] font-semibold tracking-wider text-[#8E535C]">
                  LETTERS DELIVERED
                </span>
                <span className="font-serif text-2xl font-bold tabular-nums text-[#592A35]">
                  {hudState.collected} / {hudState.total}
                </span>
              </div>
              <div>
                <span className="block text-[11px] font-semibold tracking-wider text-[#8E535C]">
                  CLEAR TIME
                </span>
                <span className="font-serif text-2xl font-bold tabular-nums text-[#592A35]">
                  {hudState.elapsed}s
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={handleRestart}
                className="min-h-[44px] cursor-pointer rounded-md bg-[#592A35] px-5 py-2.5 text-sm font-semibold text-[#FFF9EC] hover:bg-[#6E3643]"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={onExit}
                className="min-h-[44px] cursor-pointer rounded-md border border-[#592A35]/25 bg-[#FFF9EC] px-5 py-2.5 text-sm font-semibold text-[#592A35] hover:bg-[#FFF1CB]"
              >
                Back to Village
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
