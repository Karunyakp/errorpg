import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Flower2,
  Home,
  Mail,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import {
  STORY_VILLAGE_RADIUS,
  STORY_ZONES,
  createInitialStorySnapshot,
  stepStoryWorld,
  storyGroundHeightAt,
  type InteractableZoneId,
  type StoryBeat,
  type StoryWorldSnapshot,
} from '../game/story404WorldLogic';
import {
  buildAnimatedButterflies,
  buildPastelSkyDome,
  buildStorybookClouds,
  buildWelcomingDoll3D,
  type AnimatedWelcomingDoll,
  type WelcomingDollVariant,
} from '../game/story404Meshes';
import { extractLostSeedSegment, type LostParcelMetadata } from '../utils/routing';
import type { VisitGreeting } from '../utils/visitMemory';
import {
  isGardenSoundscapeActive,
  playGardenChime,
  startGardenSoundscape,
  stopGardenSoundscape,
} from '../utils/gardenAudio';

interface ThreeStory404WorldProps {
  requestedPath: string;
  parcel: LostParcelMetadata;
  isLiveHttp404: boolean;
  visitGreeting: VisitGreeting;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenGuestbook: () => void;
  onOpenSeedModal: () => void;
  onBloomCompleted: () => void;
  onSecretDiscovered: () => void;
}

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function createProceduralMeadowTextures(renderer: THREE.WebGLRenderer): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  ctx.fillStyle = '#809872';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 480; i++) {
    const x = (i * 173.3) % size;
    const y = (i * 257.1) % size;
    const r = 10 + (i % 26);
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(138, 160, 118, 0.42)'
        : i % 3 === 1
          ? 'rgba(222, 208, 160, 0.24)'
          : 'rgba(92, 116, 82, 0.30)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 160; i++) {
    const x = (i * 97.7) % size;
    const y = (i * 193.9) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 249, 236, 0.72)' : 'rgba(248, 201, 186, 0.68)';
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
  for (let i = 0; i < 460; i++) {
    const x = (i * 61.3) % 256;
    const y = (i * 109.7) % 256;
    const shade = 106 + (i % 48);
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
  grad.addColorStop(0, 'rgba(89, 42, 53, 0.44)');
  grad.addColorStop(0.65, 'rgba(89, 42, 53, 0.16)');
  grad.addColorStop(1, 'rgba(89, 42, 53, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSignboardTexture(
  renderer: THREE.WebGLRenderer,
  title: string,
  subtitle: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFF9EC';
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = '#592A35';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 124);
  ctx.strokeStyle = '#B87579';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(20, 20, 472, 104);
  ctx.setLineDash([]);

  ctx.fillStyle = '#592A35';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 62);

  ctx.fillStyle = '#8E535C';
  ctx.font = '600 22px sans-serif';
  ctx.fillText(subtitle, 256, 106);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createEnvelopeLabelTexture(
  renderer: THREE.WebGLRenderer,
  token: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFF9EC';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = '#592A35';
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, 244, 148);

  // Envelope flap lines
  ctx.beginPath();
  ctx.moveTo(8, 12);
  ctx.lineTo(128, 76);
  ctx.lineTo(248, 12);
  ctx.strokeStyle = '#B87579';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Wax seal dot
  ctx.beginPath();
  ctx.arc(128, 76, 16, 0, Math.PI * 2);
  ctx.fillStyle = '#C96B70';
  ctx.fill();

  // Handwritten missing URL segment
  ctx.fillStyle = '#592A35';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = token.length > 15 ? `${token.slice(0, 14)}…` : token;
  ctx.fillText(label, 128, 126);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

/**
 * Composite 8-part storybook cottage pivoted at bottom-center.
 */
function buildStorybookCottage(
  wallHex: number,
  roofHex: number,
  shadowTex: THREE.CanvasTexture,
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();

  const plasterMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.92 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8c5845, roughness: 0.65, metalness: 0.06 });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xfff1cb,
    emissive: 0xffd584,
    emissiveIntensity: 0.78,
    roughness: 0.2,
  });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb8, roughness: 0.95 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.2, 0.42, 12), stoneMat);
  base.position.y = 0.21;
  base.receiveShadow = true;
  group.add(base);

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.1, 2.6), plasterMat);
  body.position.y = 1.45;
  body.castShadow = castShadow;
  body.receiveShadow = true;
  group.add(body);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.75, 2.05, 4), roofMat);
  roof.position.y = 3.45;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = castShadow;
  group.add(roof);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.35, 0.52), stoneMat);
  chimney.position.set(0.9, 3.65, -0.5);
  chimney.castShadow = castShadow;
  group.add(chimney);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.28, 0.16), woodMat);
  door.position.set(0, 1.04, 1.32);
  group.add(door);

  const winGeo = new THREE.BoxGeometry(0.56, 0.56, 0.14);
  const winL = new THREE.Mesh(winGeo, windowMat);
  winL.position.set(-0.88, 1.55, 1.3);
  const winR = new THREE.Mesh(winGeo, windowMat);
  winR.position.set(0.88, 1.55, 1.3);
  group.add(winL, winR);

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
 * Hero 10-part Wooden Animal Post Office 404 landmark.
 */
function buildAnimalPostOffice404(
  renderer: THREE.WebGLRenderer,
  shadowTex: THREE.CanvasTexture,
  castShadow: boolean,
): { group: THREE.Group; signTex: THREE.CanvasTexture } {
  const group = new THREE.Group();

  const timberMat = new THREE.MeshStandardMaterial({ color: 0xb68462, roughness: 0.78 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x6f4338, roughness: 0.62, metalness: 0.08 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0xd7b382, roughness: 0.94 });
  const warmWindowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3cf,
    emissive: 0xffc96b,
    emissiveIntensity: 0.92,
    roughness: 0.2,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd6a95d, roughness: 0.26, metalness: 0.78 });
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xb87579, roughness: 0.55 });

  const porch = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.36, 4.6), darkWoodMat);
  porch.position.set(0, 0.18, 0.5);
  porch.receiveShadow = true;
  group.add(porch);

  const hall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 3.2), timberMat);
  hall.position.set(0, 1.66, -0.1);
  hall.castShadow = castShadow;
  hall.receiveShadow = true;
  group.add(hall);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.75, 2.6, 4), thatchMat);
  roof.position.set(0, 4.2, -0.1);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.08, 1.0, 0.95);
  roof.castShadow = castShadow;
  group.add(roof);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.22, 1.5), berryMat);
  awning.position.set(0, 2.55, 2.08);
  awning.rotation.x = 0.22;
  awning.castShadow = castShadow;
  group.add(awning);

  const pillarGeo = new THREE.CylinderGeometry(0.11, 0.13, 2.15, 8);
  const pLeft = new THREE.Mesh(pillarGeo, darkWoodMat);
  pLeft.position.set(-1.98, 1.4, 2.5);
  const pRight = new THREE.Mesh(pillarGeo, darkWoodMat);
  pRight.position.set(1.98, 1.4, 2.5);
  group.add(pLeft, pRight);

  const signTex = createSignboardTexture(renderer, 'POST OFFICE 404', 'LOST & FOUND PARCELS');
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.78, 0.18),
    [
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 }),
      darkWoodMat,
    ],
  );
  sign.position.set(0, 3.12, 1.76);
  group.add(sign);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.65, 0.16), darkWoodMat);
  door.position.set(0, 1.2, 1.54);
  const wL = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.74, 0.16), warmWindowMat);
  wL.position.set(-1.28, 1.65, 1.53);
  const wR = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.74, 0.16), warmWindowMat);
  wR.position.set(1.28, 1.65, 1.53);
  group.add(door, wL, wR);

  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), brassMat);
  lantern.position.set(1.5, 2.05, 2.48);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), warmWindowMat);
  bulb.position.set(1.5, 2.02, 2.48);
  group.add(lantern, bulb);

  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(3.6, 28),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.025;
  group.add(contact);

  return { group, signTex };
}

/**
 * Composite 8-part Barnaby Bear Postmaster waving gently on the Post Office steps.
 */
function buildBarnabyBear3D(shadowTex: THREE.CanvasTexture, castShadow: boolean): {
  root: THREE.Group;
  waveArm: THREE.Mesh;
} {
  const root = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: 0x8c5a44, roughness: 0.86 });
  const snoutMat = new THREE.MeshStandardMaterial({ color: 0xdec0a4, roughness: 0.78 });
  const apronMat = new THREE.MeshStandardMaterial({ color: 0xfff1cb, roughness: 0.72 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x592a35, roughness: 0.55 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd6a95d, roughness: 0.28, metalness: 0.75 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x2e171d, roughness: 0.2 });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.66, 16, 14), furMat);
  torso.position.y = 0.78;
  torso.scale.set(1.0, 1.18, 0.92);
  torso.castShadow = castShadow;
  root.add(torso);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.88, 0.24), apronMat);
  apron.position.set(0, 0.74, 0.52);
  root.add(apron);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), furMat);
  head.position.set(0, 1.62, 0.05);
  head.castShadow = castShadow;
  root.add(head);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), furMat);
    ear.position.set(side * 0.34, 1.98, 0.0);
    root.add(ear);
  }

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), snoutMat);
  snout.position.set(0, 1.54, 0.42);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), eyeMat);
  nose.position.set(0, 1.6, 0.59);
  root.add(snout, nose);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), eyeMat);
  eyeL.position.set(-0.16, 1.72, 0.43);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), eyeMat);
  eyeR.position.set(0.16, 1.72, 0.43);
  root.add(eyeL, eyeR);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.22, 14), capMat);
  cap.position.set(0, 2.04, 0.06);
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), brassMat);
  badge.position.set(0, 2.04, 0.41);
  root.add(cap, badge);

  const waveArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.42, 6, 10), furMat);
  waveArm.position.set(0.72, 1.15, 0.14);
  waveArm.rotation.z = -0.65;
  root.add(waveArm);

  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 20),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.025;
  root.add(contact);

  return { root, waveArm };
}

/**
 * Composite 6-part spotted fairytale mushroom.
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
 * Composite 10-part Mallow the Mouse character pivoted at bottom-center.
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

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), vestMat);
  torso.position.y = 0.52;
  torso.scale.set(0.95, 1.15, 0.9);
  torso.castShadow = castShadow;
  bodyGroup.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), furMat);
  head.position.set(0, 1.1, 0.04);
  head.castShadow = castShadow;
  bodyGroup.add(head);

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

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), furMat);
  snout.position.set(0, 1.04, 0.34);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), hatMat);
  nose.position.set(0, 1.08, 0.46);
  bodyGroup.add(snout, nose);

  const eyeGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const eyeL = new THREE.Mesh(eyeGeo, inkMat);
  eyeL.position.set(-0.15, 1.16, 0.34);
  const eyeR = new THREE.Mesh(eyeGeo, inkMat);
  eyeR.position.set(0.15, 1.16, 0.34);
  bodyGroup.add(eyeL, eyeR);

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

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.3, -0.38),
    new THREE.Vector3(0.22, 0.34, -0.68),
    new THREE.Vector3(0.32, 0.62, -0.82),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.045, 8, false), innerEarMat);
  bodyGroup.add(tail);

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
 * Floating 3D Lost Story Letter carrying the visitor's actual missing URL token.
 */
function buildStoryLetter3D(
  renderer: THREE.WebGLRenderer,
  token: string,
  shadowTex: THREE.CanvasTexture,
): { group: THREE.Group; tex: THREE.CanvasTexture } {
  const group = new THREE.Group();
  const tex = createEnvelopeLabelTexture(renderer, token);

  const sideMat = new THREE.MeshStandardMaterial({ color: 0xf4e4c8, roughness: 0.75 });
  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: 0xfff1cb,
    emissiveIntensity: 0.22,
    roughness: 0.45,
  });

  const envelope = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.66, 0.12), [
    sideMat,
    sideMat,
    sideMat,
    sideMat,
    faceMat,
    faceMat,
  ]);
  envelope.position.y = 1.2;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 0.85, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfff1cb,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;

  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(0.7, 18),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.025;

  group.add(envelope, ring, contact);
  return { group, tex };
}

/**
 * Composite 5-part 3D Wooden Guestbook Lectern standing beside Post Office 404.
 */
function buildGuestbookLectern3D(shadowTex: THREE.CanvasTexture, castShadow: boolean): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7b4c3b, roughness: 0.7 });
  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xfff9ec,
    emissive: 0xfff1cb,
    emissiveIntensity: 0.35,
    roughness: 0.6,
  });
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xb87579, roughness: 0.5 });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.16, 12), woodMat);
  plinth.position.y = 0.08;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 1.15, 10), woodMat);
  post.position.y = 0.68;
  post.castShadow = castShadow;

  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 0.68), woodMat);
  desk.position.set(0, 1.28, 0);
  desk.rotation.x = 0.32;

  const book = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.09, 0.5), paperMat);
  book.position.set(0, 1.36, 0.02);
  book.rotation.x = 0.32;

  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.62), berryMat);
  ribbon.position.set(0.04, 1.38, 0.08);
  ribbon.rotation.x = 0.32;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.88, 1.08, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfff1cb,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;

  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(0.85, 18),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.025;

  group.add(plinth, post, desk, book, ribbon, ring, contact);
  return group;
}

/**
 * Composite 5-part Hidden Toadstool Mailbox whose berry flag pops up when discovered.
 */
function buildSecretMailbox3D(shadowTex: THREE.CanvasTexture, castShadow: boolean): {
  group: THREE.Group;
  flagPivot: THREE.Group;
} {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a4e3e, roughness: 0.78 });
  const boxMat = new THREE.MeshStandardMaterial({ color: 0xc8d8d9, roughness: 0.45, metalness: 0.25 });
  const flagMat = new THREE.MeshStandardMaterial({ color: 0xc96b70, roughness: 0.4 });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.1, 8), woodMat);
  post.position.y = 0.55;
  post.castShadow = castShadow;

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.84), boxMat);
  box.position.set(0, 1.24, 0);
  box.castShadow = castShadow;

  const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.84, 12), boxMat);
  arch.rotation.x = Math.PI / 2;
  arch.position.set(0, 1.44, 0);

  const flagPivot = new THREE.Group();
  flagPivot.position.set(0.35, 1.28, 0.14);
  const flagStem = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.05), flagMat);
  flagStem.position.y = 0.18;
  const flagTip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.18), flagMat);
  flagTip.position.set(0, 0.32, 0.08);
  flagPivot.add(flagStem, flagTip);
  flagPivot.rotation.x = Math.PI / 2; // Starts down until discovered

  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(0.65, 16),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.025;

  group.add(post, box, arch, flagPivot, contact);
  return { group, flagPivot };
}

/**
 * Composite 12-part Sunlit Garden Soil Bed + Animated Growing 3D Fairytale Flower
 * + Shimmering Golden Home Archway Portal that blooms directly in 3D space!
 */
function buildGardenBloomSite3D(
  petalHexString: string,
  petalCount: number,
  shadowTex: THREE.CanvasTexture,
  castShadow: boolean,
): {
  group: THREE.Group;
  beaconRing: THREE.Mesh;
  stemGroup: THREE.Group;
  leafL: THREE.Mesh;
  leafR: THREE.Mesh;
  flowerHead: THREE.Group;
  portalGroup: THREE.Group;
  portalGlow: THREE.Mesh;
} {
  const group = new THREE.Group();

  const soilMat = new THREE.MeshStandardMaterial({ color: 0x7b5446, roughness: 0.96 });
  const pegMat = new THREE.MeshStandardMaterial({ color: 0x9f6c54, roughness: 0.8 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x5c7d4c, roughness: 0.65 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x8ea77a, roughness: 0.62 });
  const petalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(petalHexString),
    emissive: new THREE.Color(petalHexString),
    emissiveIntensity: 0.25,
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
  });
  const centerMat = new THREE.MeshStandardMaterial({
    color: 0xfff1cb,
    emissive: 0xffd578,
    emissiveIntensity: 0.55,
    roughness: 0.35,
  });
  const goldWoodMat = new THREE.MeshStandardMaterial({
    color: 0xd6a95d,
    roughness: 0.36,
    metalness: 0.45,
  });

  // Rich rounded soil mound framed by garden stones
  const mound = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
    soilMat,
  );
  mound.scale.set(1, 0.42, 1);
  mound.receiveShadow = true;
  group.add(mound);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.46, 8), pegMat);
    peg.position.set(Math.cos(a) * 1.52, 0.22, Math.sin(a) * 1.52);
    group.add(peg);
  }

  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(1.72, 2.08, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfff1cb,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
    }),
  );
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.position.y = 0.05;
  group.add(beaconRing);

  // Animated Growing Stem + Leaves + Blossom Head
  const stemGroup = new THREE.Group();
  stemGroup.position.y = 0.35;
  stemGroup.scale.set(0.01, 0.01, 0.01);

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.18, 1.1, 0.06),
    new THREE.Vector3(-0.1, 2.25, -0.05),
    new THREE.Vector3(0, 3.1, 0),
  ]);
  const stemMesh = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 18, 0.14, 10, false), stemMat);
  stemMesh.castShadow = castShadow;
  stemGroup.add(stemMesh);

  const leafGeo = new THREE.SphereGeometry(0.62, 12, 10);
  const leafL = new THREE.Mesh(leafGeo, leafMat);
  leafL.position.set(-0.68, 1.35, 0.12);
  leafL.scale.set(1.3, 0.24, 0.65);
  leafL.rotation.z = 0.35;
  const leafR = new THREE.Mesh(leafGeo, leafMat);
  leafR.position.set(0.7, 1.75, -0.08);
  leafR.scale.set(1.25, 0.24, 0.62);
  leafR.rotation.z = -0.32;
  stemGroup.add(leafL, leafR);

  const flowerHead = new THREE.Group();
  flowerHead.position.set(0, 3.15, 0);
  flowerHead.scale.setScalar(0.01);

  const count = Math.max(5, Math.min(8, petalCount));
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const petalPivot = new THREE.Group();
    petalPivot.rotation.y = angle;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.54, 12, 10), petalMat);
    petal.scale.set(0.72, 0.28, 1.25);
    petal.position.set(0, 0.12, 0.72);
    petal.rotation.x = -0.28;
    petalPivot.add(petal);
    flowerHead.add(petalPivot);
  }

  const blossomCore = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), centerMat);
  blossomCore.scale.set(1, 0.62, 1);
  flowerHead.add(blossomCore);
  stemGroup.add(flowerHead);
  group.add(stemGroup);

  // Shimmering Golden Home Archway Portal rising behind the flower once bloomed
  const portalGroup = new THREE.Group();
  portalGroup.position.set(0, 0, -2.6);
  portalGroup.scale.set(0.01, 0.01, 0.01);
  portalGroup.visible = false;

  const archTorus = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.16, 12, 28, Math.PI),
    goldWoodMat,
  );
  archTorus.position.y = 1.6;
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.65, 10), goldWoodMat);
  postL.position.set(-1.55, 0.82, 0);
  const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.65, 10), goldWoodMat);
  postR.position.set(1.55, 0.82, 0);

  const portalGlow = new THREE.Mesh(
    new THREE.CircleGeometry(1.42, 28),
    new THREE.MeshBasicMaterial({
      color: 0xfff1cb,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
    }),
  );
  portalGlow.position.set(0, 1.55, 0);
  portalGroup.add(archTorus, postL, postR, portalGlow);
  group.add(portalGroup);

  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(1.9, 20),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.025;
  group.add(contact);

  return {
    group,
    beaconRing,
    stemGroup,
    leafL,
    leafR,
    flowerHead,
    portalGroup,
    portalGlow,
  };
}

/**
 * Full-viewport, playable 3D Storybook 404 Adventure World.
 * Visitors walk Mallow directly through a sunlit 3D meadow to rescue scattered URL letters,
 * grow a giant 3D wildflower from their lost seed, sign Barnaby's 3D Guestbook Lectern,
 * and step through the bloomed Home Archway — with zero step tabs and zero viewport clutter.
 */
export const ThreeStory404World: React.FC<ThreeStory404WorldProps> = ({
  requestedPath,
  parcel,
  isLiveHttp404,
  visitGreeting,
  soundEnabled,
  onToggleSound,
  onOpenGuestbook,
  onOpenSeedModal,
  onBloomCompleted,
  onSecretDiscovered,
}) => {
  const seedInfo = useMemo(() => extractLostSeedSegment(requestedPath), [requestedPath]);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [webglFailed, setWebglFailed] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [ambienceOn, setAmbienceOn] = useState(false);
  const [hud, setHud] = useState<{
    beat: StoryBeat;
    collected: number;
    total: number;
    nearbyZone: InteractableZoneId | null;
    secretFound: boolean;
    storyLine: string;
    speaker: string;
  }>(() => ({
    beat: 'explore',
    collected: 0,
    total: 3,
    nearbyZone: null,
    secretFound: false,
    speaker: 'Pippa & the Welcoming Dolls',
    storyLine: `“Welcome to Garden 404!” Pippa, Clover, and Rosalie are waving along the lane—walk Mallow (WASD, Arrows, or tap the grass) to rescue the 3 letters from ${parcel.displayPath}.`,
  }));

  const simRef = useRef<StoryWorldSnapshot>(createInitialStorySnapshot(requestedPath));
  const keysRef = useRef<Set<string>>(new Set());
  const touchDirRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const clickTargetRef = useRef<{ x: number; z: number } | null>(null);
  const squashRef = useRef<number>(0);
  const arrivalGlideRef = useRef<number>(2.4);
  const greetedDollsRef = useRef<Set<WelcomingDollVariant>>(new Set());
  const dollBounceRef = useRef<Record<WelcomingDollVariant, number>>({
    pippa: 0,
    clover: 0,
    rosalie: 0,
  });
  const soundEnabledRef = useRef(soundEnabled);
  const spawnBurstRef = useRef<((x: number, y: number, z: number) => void) | null>(null);

  const callbacksRef = useRef({
    onOpenGuestbook,
    onOpenSeedModal,
    onBloomCompleted,
    onSecretDiscovered,
  });

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    callbacksRef.current = {
      onOpenGuestbook,
      onOpenSeedModal,
      onBloomCompleted,
      onSecretDiscovered,
    };
  }, [onBloomCompleted, onOpenGuestbook, onOpenSeedModal, onSecretDiscovered]);

  useEffect(() => {
    setAmbienceOn(isGardenSoundscapeActive());
    return () => {
      stopGardenSoundscape();
    };
  }, []);

  const toggleAmbience = useCallback(() => {
    if (ambienceOn) {
      stopGardenSoundscape();
      setAmbienceOn(false);
    } else {
      const ok = startGardenSoundscape();
      setAmbienceOn(ok);
    }
  }, [ambienceOn]);

  const triggerPlantIn3D = useCallback(() => {
    const snap = simRef.current;
    if (snap.beat === 'blooming' || snap.beat === 'portal_open' || snap.beat === 'home_reached') {
      return;
    }
    arrivalGlideRef.current = 0;
    simRef.current = {
      ...snap,
      beat: 'blooming',
      bloomProgress: 0.02,
    };
    clickTargetRef.current = null;
    playGardenChime('plant', soundEnabledRef.current);
    spawnBurstRef.current?.(STORY_ZONES.soil_bed.x, 0.5, STORY_ZONES.soil_bed.z);
    setHud((prev) => ({
      ...prev,
      beat: 'blooming',
      speaker: 'Mallow the Mouse',
      storyLine: `You tucked /${seedInfo.displaySegment} into the warm earth—watch the ${parcel.seedVariety} bloom right out of the meadow!`,
    }));
  }, [parcel.seedVariety, seedInfo.displaySegment]);

  const resetStoryWorld = useCallback(() => {
    const fresh = createInitialStorySnapshot(requestedPath);
    simRef.current = fresh;
    clickTargetRef.current = null;
    keysRef.current.clear();
    touchDirRef.current = { x: 0, z: 0 };
    arrivalGlideRef.current = 1.8;
    greetedDollsRef.current.clear();
    playGardenChime('toggle', soundEnabledRef.current);
    setHud({
      beat: 'explore',
      collected: 0,
      total: fresh.totalLetters,
      nearbyZone: null,
      secretFound: false,
      speaker: 'Pippa & the Welcoming Dolls',
      storyLine: `Fresh dew on the clover! Pippa, Clover, and Rosalie are waving along the lane—walk Mallow across the meadow to gather the 3 glowing letters from ${parcel.displayPath}.`,
    });
  }, [parcel.displayPath, requestedPath]);

  const interactWithNearbyZone = useCallback(
    (explicitZone?: InteractableZoneId) => {
      const zone = explicitZone ?? simRef.current.nearbyZone;
      if (!zone) return;

      if (zone === 'doll_pippa') {
        greetedDollsRef.current.add('pippa');
        dollBounceRef.current.pippa = 1.0;
        playGardenChime('bell', soundEnabledRef.current);
        spawnBurstRef.current?.(STORY_ZONES.doll_pippa.x, 1.4, STORY_ZONES.doll_pippa.z);
        setHud((prev) => ({
          ...prev,
          speaker: 'Pippa the Ribbon Doll',
          storyLine: `“Welcome to Garden 404, little traveller! ${parcel.displayPath} slipped off the map, so we lit the meadow lanterns and saved your spot on the clover path!”`,
        }));
      } else if (zone === 'doll_clover') {
        greetedDollsRef.current.add('clover');
        dollBounceRef.current.clover = 1.0;
        playGardenChime('bell', soundEnabledRef.current);
        spawnBurstRef.current?.(STORY_ZONES.doll_clover.x, 1.4, STORY_ZONES.doll_clover.z);
        const remaining = simRef.current.totalLetters - simRef.current.collectedCount;
        setHud((prev) => ({
          ...prev,
          speaker: 'Clover the Lantern Doll',
          storyLine:
            remaining > 0
              ? `“My brass lantern spots ${remaining} glowing ${remaining === 1 ? 'letter' : 'letters'} drifting nearby! Gather them or step up to the sunlit soil bed to plant your seed!”`
              : `“You found every missing letter! Step right up to the glowing soil bed beside me to watch your ${parcel.seedVariety} bloom!”`,
        }));
      } else if (zone === 'doll_rosalie') {
        greetedDollsRef.current.add('rosalie');
        dollBounceRef.current.rosalie = 1.0;
        playGardenChime('envelope', soundEnabledRef.current);
        spawnBurstRef.current?.(STORY_ZONES.doll_rosalie.x, 1.4, STORY_ZONES.doll_rosalie.z);
        setHud((prev) => ({
          ...prev,
          speaker: 'Rosalie the Blossom Doll',
          storyLine: `“Hello from Post Office 404! Barnaby’s wooden Guestbook Lectern is right beside me if you’d like to leave a wish for the next lost traveller.”`,
        }));
      } else if (zone === 'barnaby') {
        simRef.current = { ...simRef.current, talkedToBarnaby: true };
        playGardenChime('bell', soundEnabledRef.current);
        const remaining = simRef.current.totalLetters - simRef.current.collectedCount;
        setHud((prev) => ({
          ...prev,
          speaker: 'Barnaby Bear',
          storyLine:
            remaining > 0
              ? `“Ding-dong! ${remaining} stray ${remaining === 1 ? 'letter' : 'letters'} from ${parcel.displayPath} are still floating in the meadow. Or tap the glowing soil bed anytime to plant your seed!”`
              : `“Splendid work, little traveller! Step over to the sunlit garden bed—or sign our wooden Guestbook Lectern right beside my porch!”`,
        }));
      } else if (zone === 'soil_bed') {
        triggerPlantIn3D();
      } else if (zone === 'guestbook_lectern') {
        playGardenChime('envelope', soundEnabledRef.current);
        callbacksRef.current.onOpenGuestbook();
      } else if (zone === 'secret_mailbox') {
        simRef.current = { ...simRef.current, secretFound: true };
        playGardenChime('secret', soundEnabledRef.current);
        spawnBurstRef.current?.(STORY_ZONES.secret_mailbox.x, 1.3, STORY_ZONES.secret_mailbox.z);
        callbacksRef.current.onSecretDiscovered();
        setHud((prev) => ({
          ...prev,
          secretFound: true,
          speaker: 'Secret Toadstool Postmark',
          storyLine: `You flipped up the hidden mushroom mailbox flag! Inside sits a tiny clover note: "${visitGreeting.whisper}"`,
        }));
      } else if (zone === 'home_portal') {
        window.location.assign('/home');
      }
    },
    [parcel.displayPath, parcel.seedVariety, triggerPlantIn3D, visitGreeting.whisper],
  );

  // Keyboard bindings (WASD, Arrows, E/Space interact, H collapse HUD, G guestbook)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const code = e.code;
      if (code === 'KeyH') {
        setHudCollapsed((prev) => !prev);
        return;
      }
      if (code === 'KeyG') {
        e.preventDefault();
        callbacksRef.current.onOpenGuestbook();
        return;
      }
      if (code === 'KeyE' || code === 'Space') {
        if (simRef.current.nearbyZone) {
          e.preventDefault();
          interactWithNearbyZone();
        }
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
        e.preventDefault();
        arrivalGlideRef.current = 0;
        clickTargetRef.current = null;
        keysRef.current.add(code);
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
  }, [interactWithNearbyZone]);

  // Mount Three.js 3D Storybook Scene ONCE in isolated ref
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(renderer.domElement);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglFailed(true);
    };
    const onContextRestored = () => {
      setWebglFailed(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xebe5d1);
    scene.fog = new THREE.FogExp2(0xebe5d1, 0.0105);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    // High-craft painted pastel watercolor sky dome & gently drifting cotton clouds
    const skyDome = buildPastelSkyDome();
    scene.add(skyDome.mesh);
    const clouds = buildStorybookClouds();
    for (const cloud of clouds) {
      scene.add(cloud);
    }

    const camera = new THREE.PerspectiveCamera(
      45,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      140,
    );
    camera.position.set(0, 11.8, 17.8);

    // Balanced warm sunlit key + cool sky/meadow hemisphere fill + blush rim light
    const hemi = new THREE.HemisphereLight(0xc2d5d8, 0x7e946d, 0.56);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffebd0, 1.15);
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

    const { colorMap, bumpMap } = createProceduralMeadowTextures(renderer);
    const shadowTex = createContactShadowTexture();
    const castShadow = !isSoftwareGl;

    // Extended rolling outdoor meadow terrain
    const terrainGeo = new THREE.PlaneGeometry(116, 116, 48, 48);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      posAttr.setY(i, storyGroundHeightAt(posAttr.getX(i), posAttr.getZ(i)));
    }
    terrainGeo.computeVertexNormals();
    const terrain = new THREE.Mesh(
      terrainGeo,
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: colorMap,
        bumpMap,
        bumpScale: 0.14,
        roughness: 0.94,
      }),
    );
    terrain.receiveShadow = true;
    scene.add(terrain);

    // Winding cobblestone lane
    const pathCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.04, 12.2),
      new THREE.Vector3(-1.3, 0.04, 5.8),
      new THREE.Vector3(0.5, 0.04, -1.5),
      new THREE.Vector3(0, 0.04, -7.2),
    ]);
    const pathPts = pathCurve.getPoints(36);
    const stonesMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.68, 0.74, 0.08, 9),
      new THREE.MeshStandardMaterial({ color: 0xefe1c6, roughness: 0.9 }),
      pathPts.length,
    );
    pathPts.forEach((pt, idx) => {
      const y = storyGroundHeightAt(pt.x, pt.z) + 0.03;
      _dummy.position.set(pt.x + (idx % 2 === 0 ? -0.18 : 0.18), y, pt.z);
      _dummy.scale.set(1.15, 1, 0.9 + (idx % 3) * 0.08);
      _dummy.rotation.set(0, idx * 0.7, 0);
      _dummy.updateMatrix();
      stonesMesh.setMatrixAt(idx, _dummy.matrix);
    });
    stonesMesh.instanceMatrix.needsUpdate = true;
    stonesMesh.computeBoundingSphere();
    scene.add(stonesMesh);

    // Landmark 1: Wooden Animal Post Office 404 + Warm Brass Lantern PointLight
    const { group: postOffice, signTex } = buildAnimalPostOffice404(renderer, shadowTex, castShadow);
    const postOfficeY = storyGroundHeightAt(0, -10.8);
    postOffice.position.set(0, postOfficeY, -10.8);
    scene.add(postOffice);

    const lanternLight = new THREE.PointLight(0xffcf77, 2.2, 12, 2);
    lanternLight.position.set(1.5, postOfficeY + 2.15, -10.8 + 2.55);
    scene.add(lanternLight);

    // Landmark 2: Barnaby Bear waving outside Post Office 404
    const barnaby = buildBarnabyBear3D(shadowTex, castShadow);
    barnaby.root.position.set(
      STORY_ZONES.barnaby.x - 1.35,
      storyGroundHeightAt(STORY_ZONES.barnaby.x - 1.35, STORY_ZONES.barnaby.z - 0.6),
      STORY_ZONES.barnaby.z - 0.6,
    );
    barnaby.root.rotation.y = 0.28;
    scene.add(barnaby.root);

    // Landmark 3: Guestbook of the Lost 3D Wooden Lectern
    const lectern = buildGuestbookLectern3D(shadowTex, castShadow);
    lectern.position.set(
      STORY_ZONES.guestbook_lectern.x,
      storyGroundHeightAt(STORY_ZONES.guestbook_lectern.x, STORY_ZONES.guestbook_lectern.z),
      STORY_ZONES.guestbook_lectern.z,
    );
    lectern.rotation.y = -0.5;
    scene.add(lectern);

    // Landmark 4: Secret Toadstool Mailbox
    const secretMailbox = buildSecretMailbox3D(shadowTex, castShadow);
    secretMailbox.group.position.set(
      STORY_ZONES.secret_mailbox.x,
      storyGroundHeightAt(STORY_ZONES.secret_mailbox.x, STORY_ZONES.secret_mailbox.z),
      STORY_ZONES.secret_mailbox.z,
    );
    secretMailbox.group.rotation.y = 0.45;
    scene.add(secretMailbox.group);

    // Landmark 5: Center Sunlit Garden Soil Bed + Real-Time 3D Growing Flower & Dynamic Warm Glow
    const gardenSite = buildGardenBloomSite3D(
      parcel.flowerColorHex,
      parcel.petalCount,
      shadowTex,
      castShadow,
    );
    const gardenY = storyGroundHeightAt(STORY_ZONES.soil_bed.x, STORY_ZONES.soil_bed.z);
    gardenSite.group.position.set(STORY_ZONES.soil_bed.x, gardenY, STORY_ZONES.soil_bed.z);
    scene.add(gardenSite.group);

    const gardenLight = new THREE.PointLight(0xffe3a8, 0.9, 11, 2);
    gardenLight.position.set(STORY_ZONES.soil_bed.x, gardenY + 1.8, STORY_ZONES.soil_bed.z);
    scene.add(gardenLight);

    // Three Animated Porcelain & Velvet Welcoming Storybook Dolls along the lane & plaza
    const welcomingDolls: AnimatedWelcomingDoll[] = [
      buildWelcomingDoll3D('pippa', renderer, shadowTex, castShadow, 0.62),
      buildWelcomingDoll3D('clover', renderer, shadowTex, castShadow, -0.72),
      buildWelcomingDoll3D('rosalie', renderer, shadowTex, castShadow, -0.48),
    ];
    const dollZoneCoords: Record<WelcomingDollVariant, { x: number; z: number }> = {
      pippa: STORY_ZONES.doll_pippa,
      clover: STORY_ZONES.doll_clover,
      rosalie: STORY_ZONES.doll_rosalie,
    };
    for (const doll of welcomingDolls) {
      const pos = dollZoneCoords[doll.variant];
      doll.root.position.set(pos.x, storyGroundHeightAt(pos.x, pos.z), pos.z);
      scene.add(doll.root);
      if (doll.variant === 'clover') {
        const miniLanternLight = new THREE.PointLight(0xffd27a, 1.35, 6.5, 2);
        miniLanternLight.position.set(-0.18, -0.26, 0.26);
        doll.propPivot.add(miniLanternLight);
      }
    }

    // Six Animated 3D Flapping Pastel Butterflies orbiting above the meadow & welcoming dolls
    const butterflies = buildAnimatedButterflies();
    for (const butterfly of butterflies) {
      scene.add(butterfly.root);
    }

    // Three pastel storybook cottages
    const cottageSpecs: Array<[number, number, number, number, number]> = [
      [-10.2, -3.0, 0.45, 0xf7e6c4, 0xb97156],
      [10.2, -2.2, -0.5, 0xf2cfc0, 0xa35a62],
      [-8.6, 7.8, 0.95, 0xede1c7, 0x8c735a],
    ];
    for (const [cx, cz, rotY, wallHex, roofHex] of cottageSpecs) {
      const cottage = buildStorybookCottage(wallHex, roofHex, shadowTex, castShadow);
      cottage.position.set(cx, storyGroundHeightAt(cx, cz), cz);
      cottage.rotation.y = rotY;
      scene.add(cottage);
    }

    // Giant spotted fairytale mushrooms
    const mushroomSpecs: Array<[number, number, number]> = [
      [-5.6, -8.8, 1.15],
      [6.4, -8.4, 1.05],
      [8.8, 7.0, 1.25],
      [-13.5, 1.5, 0.85],
      [13.8, -6.5, 0.9],
    ];
    for (const [mx, mz, sc] of mushroomSpecs) {
      const mush = buildGiantMushroom(sc, shadowTex, castShadow);
      mush.position.set(mx, storyGroundHeightAt(mx, mz), mz);
      scene.add(mush);
    }

    // Natural outdoor perimeter: Instanced birch & blossom tree grove
    const treeCount = 56;
    const trunks = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.22, 0.34, 2.8, 8),
      new THREE.MeshStandardMaterial({ color: 0xd9c4ab, roughness: 0.88 }),
      treeCount,
    );
    const canopies = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1.85, 1),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }),
      treeCount,
    );
    const paletteTints = [0x899b7a, 0x768d68, 0xa2b188, 0xd89f90, 0xc4ab8b];
    for (let i = 0; i < treeCount; i++) {
      const angle = (i / treeCount) * Math.PI * 2 + (i % 2) * 0.06;
      const radius = STORY_VILLAGE_RADIUS + 2.2 + (i % 4) * 2.1;
      const tx = Math.cos(angle) * radius;
      const tz = Math.sin(angle) * radius;
      const ty = storyGroundHeightAt(tx, tz);
      const scale = 0.88 + (i % 5) * 0.11;

      _dummy.position.set(tx, ty + 1.3 * scale, tz);
      _dummy.scale.setScalar(scale);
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

    // Instanced wildflowers
    const flowerCount = 90;
    const meadowBlooms = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.24, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }),
      flowerCount,
    );
    const bloomPalette = [0xf8c9ba, 0xfff1cb, 0xc8d8d9, 0xd98084];
    for (let i = 0; i < flowerCount; i++) {
      const a = i * 2.39996;
      const r = 3.5 + Math.sqrt(i / flowerCount) * (STORY_VILLAGE_RADIUS - 3.9);
      const fx = Math.cos(a) * r;
      const fz = Math.sin(a) * r;
      const fy = storyGroundHeightAt(fx, fz);
      const sc = 0.72 + (i % 4) * 0.2;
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

    // Floating golden firefly orbs drifting gently through the 3D meadow
    const FIREFLY_COUNT = 34;
    const fireflyMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.08, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xfff3c4 }),
      FIREFLY_COUNT,
    );
    fireflyMesh.frustumCulled = false;
    scene.add(fireflyMesh);

    // Soft rising chimney smoke puffs drifting from the 3 cottages
    const chimneyOrigins: Array<[number, number, number]> = [
      [-10.2 + 0.65, storyGroundHeightAt(-10.2, -3.0) + 4.45, -3.0 - 0.65],
      [10.2 + 0.65, storyGroundHeightAt(10.2, -2.2) + 4.45, -2.2 - 0.55],
      [-8.6 + 0.5, storyGroundHeightAt(-8.6, 7.8) + 4.45, 7.8 - 0.7],
    ];
    const SMOKE_COUNT = 18;
    const smokeMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.26, 8, 6),
      new THREE.MeshStandardMaterial({
        color: 0xfff9ec,
        transparent: true,
        opacity: 0.45,
        roughness: 0.95,
      }),
      SMOKE_COUNT,
    );
    smokeMesh.frustumCulled = false;
    scene.add(smokeMesh);

    // Click-to-walk target ring on ground
    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.48, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfff9ec,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
      }),
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.visible = false;
    scene.add(targetRing);

    // Hero Player Character: Mallow 3D
    const mallow = buildMallow3D(shadowTex, castShadow);
    mallow.root.position.set(
      simRef.current.playerX,
      storyGroundHeightAt(simRef.current.playerX, simRef.current.playerZ),
      simRef.current.playerZ,
    );
    scene.add(mallow.root);

    // 3 Collectible Personalized 3D Story Letters
    const letterMeshes = new Map<string, THREE.Group>();
    const letterTextures: THREE.CanvasTexture[] = [];
    for (const item of simRef.current.letters) {
      const { group, tex } = buildStoryLetter3D(renderer, item.token, shadowTex);
      group.position.set(item.x, storyGroundHeightAt(item.x, item.z), item.z);
      scene.add(group);
      letterMeshes.set(item.id, group);
      letterTextures.push(tex);
    }

    // Pooled petal burst particles
    const PARTICLE_COUNT = 32;
    const particleMesh = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.12, 0),
      new THREE.MeshBasicMaterial({ color: 0xfff1cb }),
      PARTICLE_COUNT,
    );
    particleMesh.frustumCulled = false;
    const pState = Array.from({ length: PARTICLE_COUNT }, () => ({
      x: 0,
      y: -20,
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
        pState[i].vy = 2.6 + (i % 4) * 0.65;
        pState[i].vz = Math.sin(ang) * speed;
        pState[i].life = 0.85;
      }
    };
    spawnBurstRef.current = spawnBurst;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Click / Tap anywhere on the 3D meadow to walk Mallow there immediately
    const onPointerDown = (e: PointerEvent) => {
      arrivalGlideRef.current = 0;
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

    let disposed = false;
    let frameId = 0;
    let lastNow = performance.now();
    let lastNearbyZone: InteractableZoneId | null = null;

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

      const stepRes = stepStoryWorld(simRef.current, ix, iz, dt);
      simRef.current = stepRes.next;

      if (stepRes.pickedUpLetter) {
        squashRef.current = 1.0;
        spawnBurst(
          stepRes.next.playerX,
          storyGroundHeightAt(stepRes.next.playerX, stepRes.next.playerZ),
          stepRes.next.playerZ,
        );
        playGardenChime('catch', soundEnabledRef.current);
        setHud((prev) => ({
          ...prev,
          beat: stepRes.next.beat,
          collected: stepRes.next.collectedCount,
          nearbyZone: stepRes.next.nearbyZone,
          speaker: stepRes.pickedUpLetter!.label,
          storyLine: stepRes.pickedUpLetter!.storyLine,
        }));
      }

      if (stepRes.justFinishedBloom) {
        spawnBurst(STORY_ZONES.soil_bed.x, 3.1, STORY_ZONES.soil_bed.z);
        playGardenChime('bloom', soundEnabledRef.current);
        callbacksRef.current.onBloomCompleted();
        setHud((prev) => ({
          ...prev,
          beat: 'portal_open',
          nearbyZone: stepRes.next.nearbyZone,
          speaker: 'The Meadow Has Bloomed!',
          storyLine: `A giant ${parcel.seedVariety} opened the Golden Home Archway! Walk Mallow right through the glowing arch, or sign Barnaby’s Guestbook Lectern.`,
        }));
      }

      if (stepRes.enteredPortal) {
        spawnBurst(STORY_ZONES.home_portal.x, 1.5, STORY_ZONES.home_portal.z);
        playGardenChime('bloom', soundEnabledRef.current);
        setHud((prev) => ({
          ...prev,
          beat: 'home_reached',
          speaker: 'Path Home Restored',
          storyLine: `Even lost pages lead to lovely places! Step safely back into Village Home or open your pressed keepsake postcard.`,
        }));
      }

      if (stepRes.next.nearbyZone !== lastNearbyZone) {
        lastNearbyZone = stepRes.next.nearbyZone;
        // First-approach warm greeting when Mallow walks up to one of the welcoming dolls
        if (
          lastNearbyZone === 'doll_pippa' &&
          !greetedDollsRef.current.has('pippa')
        ) {
          greetedDollsRef.current.add('pippa');
          dollBounceRef.current.pippa = 0.85;
          setHud((prev) => ({
            ...prev,
            nearbyZone: lastNearbyZone,
            speaker: 'Pippa the Ribbon Doll',
            storyLine: `“Hi there! Welcome to Garden 404—your missing letters are glowing just ahead in the clover!”`,
          }));
        } else if (
          lastNearbyZone === 'doll_clover' &&
          !greetedDollsRef.current.has('clover')
        ) {
          greetedDollsRef.current.add('clover');
          dollBounceRef.current.clover = 0.85;
          setHud((prev) => ({
            ...prev,
            nearbyZone: lastNearbyZone,
            speaker: 'Clover the Lantern Doll',
            storyLine: `“Hello, friend! Follow my lantern’s glow to the sunlit soil bed whenever you’re ready to bloom your lost seed!”`,
          }));
        } else if (
          lastNearbyZone === 'doll_rosalie' &&
          !greetedDollsRef.current.has('rosalie')
        ) {
          greetedDollsRef.current.add('rosalie');
          dollBounceRef.current.rosalie = 0.85;
          setHud((prev) => ({
            ...prev,
            nearbyZone: lastNearbyZone,
            speaker: 'Rosalie the Blossom Doll',
            storyLine: `“Warmest welcomes! Post Office 404 and the Guestbook Lectern are open just behind me!”`,
          }));
        } else {
          setHud((prev) => ({ ...prev, nearbyZone: lastNearbyZone }));
        }
      }

      const s = simRef.current;
      const groundY = storyGroundHeightAt(s.playerX, s.playerZ);

      // Sync Mallow walking gait + joyful squash/stretch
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

      // Gentle Barnaby Bear welcoming wave & warm lantern shimmer
      barnaby.waveArm.rotation.z = -0.65 + Math.sin(elapsedSec * 2.8) * 0.24;
      lanternLight.intensity = 2.1 + Math.sin(elapsedSec * 3.8) * 0.24;

      // Animate the 3 Welcoming Dolls: waving, nodding, prop swaying, joyful hops & turning toward Mallow!
      for (const doll of welcomingDolls) {
        const dx = s.playerX - doll.root.position.x;
        const dz = s.playerZ - doll.root.position.z;
        const dist = Math.hypot(dx, dz);
        const greetFactor = THREE.MathUtils.clamp(1 - (dist - 1.5) / 3.6, 0, 1);

        const bounce = dollBounceRef.current[doll.variant];
        dollBounceRef.current[doll.variant] = THREE.MathUtils.damp(bounce, 0, 5.5, dt);

        // Smoothly turn to greet Mallow when nearby, returning to baseYaw otherwise
        const lookAtYaw = Math.atan2(dx, dz);
        const desiredYaw = greetFactor > 0.05 ? lookAtYaw : doll.baseYaw;
        let deltaYaw = ((desiredYaw - doll.root.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
        doll.root.rotation.y += deltaYaw * (1 - Math.exp(-5.0 * dt));

        // Enthusiastic waving arm + friendly head tilt + joyful curtsy/hop
        const waveSpeed = 3.6 + greetFactor * 3.4 + bounce * 4.0;
        const waveAmp = 0.28 + greetFactor * 0.26 + bounce * 0.22;
        doll.waveArmPivot.rotation.z = 0.15 + Math.sin(elapsedSec * waveSpeed + doll.phaseOffset) * waveAmp;
        doll.headGroup.rotation.z = Math.sin(elapsedSec * 1.9 + doll.phaseOffset) * (0.09 + greetFactor * 0.06);
        doll.headGroup.rotation.x = Math.sin(elapsedSec * 2.6 + doll.phaseOffset) * 0.055;
        doll.propPivot.rotation.z = Math.sin(elapsedSec * 2.1 + doll.phaseOffset) * 0.09;

        const idleHop = Math.abs(Math.sin(elapsedSec * (2.4 + greetFactor * 1.8) + doll.phaseOffset)) * (0.045 + greetFactor * 0.075);
        doll.bodyGroup.position.y = idleHop + bounce * 0.22;
      }

      // Animate 6 Flapping 3D Butterflies along airy meadow figure-8 paths
      for (const b of butterflies) {
        const t = elapsedSec * b.speed + b.phase;
        const nextX = b.centerX + Math.sin(t) * b.radiusX;
        const nextZ = b.centerZ + Math.sin(t * 2) * b.radiusZ * 0.55;
        const nextY = b.baseY + Math.sin(t * 2.7) * 0.35;
        const velX = Math.cos(t) * b.radiusX * b.speed;
        const velZ = Math.cos(t * 2) * b.radiusZ * 1.1 * b.speed;
        b.root.position.set(nextX, nextY, nextZ);
        b.root.rotation.y = Math.atan2(velX, velZ);
        const flap = Math.sin(elapsedSec * 14.5 + b.phase * 2.0) * 0.85;
        b.leftWing.rotation.z = flap;
        b.rightWing.rotation.z = -flap;
      }

      // Gently drift storybook cotton clouds overhead
      for (let i = 0; i < clouds.length; i++) {
        const c = clouds[i];
        c.position.x += (0.28 + (i % 3) * 0.1) * dt;
        if (c.position.x > 46) c.position.x = -46;
      }

      // Gentle chimney smoke puffs rising from the village cottages
      for (let i = 0; i < SMOKE_COUNT; i++) {
        const origin = chimneyOrigins[i % chimneyOrigins.length];
        const cycle = (elapsedSec * 0.34 + i * 0.21) % 1;
        const sx = origin[0] + Math.sin(elapsedSec * 0.9 + i) * 0.22 + cycle * 0.95;
        const sy = origin[1] + cycle * 3.4;
        const sz = origin[2] + Math.cos(elapsedSec * 0.7 + i) * 0.16;
        const sc = 0.45 + Math.sin(cycle * Math.PI) * 1.2;
        _dummy.position.set(sx, sy, sz);
        _dummy.scale.setScalar(Math.max(0.05, sc));
        _dummy.rotation.set(0, elapsedSec * 0.4 + i, 0);
        _dummy.updateMatrix();
        smokeMesh.setMatrixAt(i, _dummy.matrix);
      }
      smokeMesh.instanceMatrix.needsUpdate = true;

      // Secret mushroom mailbox flag flips upright once discovered
      const targetFlagAngle = s.secretFound ? 0 : Math.PI / 2;
      secretMailbox.flagPivot.rotation.x = THREE.MathUtils.damp(
        secretMailbox.flagPivot.rotation.x,
        targetFlagAngle,
        7,
        dt,
      );

      // Floating 3D Story Letters
      for (const item of s.letters) {
        const mesh = letterMeshes.get(item.id);
        if (!mesh) continue;
        mesh.visible = !item.collected;
        if (!item.collected) {
          const baseY = storyGroundHeightAt(item.x, item.z);
          mesh.position.y = baseY + Math.sin(elapsedSec * 2.4 + item.x) * 0.18;
          mesh.rotation.y = elapsedSec * 1.05 + item.z;
        }
      }

      // Animate 3D Garden Soil Bed, Growing Wildflower, Dynamic Bloom Light, and Golden Home Archway
      const soilRingMat = gardenSite.beaconRing.material as THREE.MeshBasicMaterial;
      soilRingMat.opacity =
        s.beat === 'ready_to_plant'
          ? 0.55 + Math.sin(elapsedSec * 4.5) * 0.25
          : s.beat === 'explore'
            ? 0.36
            : 0.15;

      const bp = s.bloomProgress;
      gardenLight.intensity = 0.85 + bp * 2.8 + Math.sin(elapsedSec * 3.0) * 0.18;
      if (bp > 0.01) {
        const stemT = THREE.MathUtils.smoothstep(bp, 0.05, 0.65);
        gardenSite.stemGroup.scale.set(
          Math.max(0.01, stemT),
          Math.max(0.01, stemT),
          Math.max(0.01, stemT),
        );
        const leafT = THREE.MathUtils.smoothstep(bp, 0.3, 0.72);
        gardenSite.leafL.scale.set(1.3 * leafT, 0.24 * leafT, 0.65 * leafT);
        gardenSite.leafR.scale.set(1.25 * leafT, 0.24 * leafT, 0.62 * leafT);

        const headT = THREE.MathUtils.smoothstep(bp, 0.58, 1.0);
        gardenSite.flowerHead.scale.setScalar(Math.max(0.01, headT));
        gardenSite.flowerHead.rotation.y = elapsedSec * 0.45;
        gardenSite.stemGroup.rotation.z = Math.sin(elapsedSec * 1.4) * 0.04 * headT;

        const portalT = THREE.MathUtils.smoothstep(bp, 0.7, 1.0);
        gardenSite.portalGroup.visible = portalT > 0.02;
        gardenSite.portalGroup.scale.setScalar(Math.max(0.01, portalT));
        const pGlowMat = gardenSite.portalGlow.material as THREE.MeshBasicMaterial;
        pGlowMat.opacity = 0.42 + Math.sin(elapsedSec * 3.4) * 0.16;
      }

      // Click-to-walk target marker
      if (clickTargetRef.current) {
        targetRing.visible = true;
        targetRing.position.set(
          clickTargetRef.current.x,
          storyGroundHeightAt(clickTargetRef.current.x, clickTargetRef.current.z) + 0.05,
          clickTargetRef.current.z,
        );
        targetRing.scale.setScalar(0.95 + Math.sin(elapsedSec * 5) * 0.12);
      } else {
        targetRing.visible = false;
      }

      // Drifting warm meadow fireflies
      for (let i = 0; i < FIREFLY_COUNT; i++) {
        const a = i * 1.7 + elapsedSec * 0.22;
        const r = 3.2 + (i % 7) * 2.1;
        const fx = Math.cos(a) * r;
        const fz = Math.sin(a * 0.85) * r;
        const fy = storyGroundHeightAt(fx, fz) + 1.2 + Math.sin(elapsedSec * 1.8 + i) * 0.65;
        _dummy.position.set(fx, fy, fz);
        _dummy.scale.setScalar(0.7 + Math.sin(elapsedSec * 3.2 + i) * 0.35);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        fireflyMesh.setMatrixAt(i, _dummy.matrix);
      }
      fireflyMesh.instanceMatrix.needsUpdate = true;

      // Pooled celebration burst petals
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = pState[i];
        if (p.life > 0) {
          p.life -= dt;
          p.vy -= 5.8 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          const sc = Math.max(0.01, p.life * 1.35);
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

      // Smooth automatic arrival glide straight behind Mallow + blooming flower swoop
      const dampAlpha = 1 - Math.exp(-5.0 * dt);
      if (arrivalGlideRef.current > 0) {
        arrivalGlideRef.current = Math.max(0, arrivalGlideRef.current - dt);
        const glideT = arrivalGlideRef.current / 2.4;
        const smooth = glideT * glideT * (3 - 2 * glideT);
        _camDesired.set(
          s.playerX + Math.sin(smooth * 1.4) * 3.2,
          groundY + 8.6 + smooth * 3.2,
          s.playerZ + 10.6 + smooth * 5.2,
        );
        camera.position.lerp(_camDesired, dampAlpha);
        _camTarget.set(s.playerX, groundY + 1.35, s.playerZ - 2.0);
        camera.lookAt(_camTarget);
      } else if (s.beat === 'blooming') {
        const swoopAngle = elapsedSec * 0.9;
        _camDesired.set(
          STORY_ZONES.soil_bed.x + Math.sin(swoopAngle) * 7.2,
          4.8,
          STORY_ZONES.soil_bed.z + Math.cos(swoopAngle) * 7.2,
        );
        camera.position.lerp(_camDesired, dampAlpha);
        _camTarget.set(STORY_ZONES.soil_bed.x, 2.0, STORY_ZONES.soil_bed.z - 0.6);
        camera.lookAt(_camTarget);
      } else {
        _camDesired.set(s.playerX, groundY + 8.6, s.playerZ + 10.6);
        camera.position.lerp(_camDesired, dampAlpha);
        _camTarget.set(s.playerX, groundY + 1.3, s.playerZ - 1.5);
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
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      colorMap.dispose();
      bumpMap.dispose();
      shadowTex.dispose();
      signTex.dispose();
      skyDome.texture.dispose();
      envRT.dispose();
      letterTextures.forEach((t) => t.dispose());
      welcomingDolls.forEach((d) => d.textures.forEach((t) => t.dispose()));
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [parcel.flowerColorHex, parcel.petalCount, parcel.seedVariety]);

  const setPad = (x: number, z: number) => {
    if (x !== 0 || z !== 0) {
      arrivalGlideRef.current = 0;
    }
    touchDirRef.current = { x, z };
  };

  const activeZoneMeta = hud.nearbyZone ? STORY_ZONES[hud.nearbyZone] : null;

  return (
    <section
      aria-label="Mallow's 3D Missing Garden 404 Adventure"
      className="relative h-[calc(100vh-118px)] min-h-[540px] w-full overflow-hidden bg-[#EBE5D1] select-none"
    >
      {/* Isolated WebGL Canvas Container */}
      {!webglFailed ? (
        <div
          ref={mountRef}
          data-testid="story-3d-canvas"
          className="h-full w-full cursor-pointer"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#FFF9EC] p-6 text-center">
          <h1 className="font-serif text-3xl font-semibold text-[#592A35]">
            404 · {parcel.displayPath} Wandered Into the Meadow
          </h1>
          <p className="mt-2 max-w-md text-sm text-[#6B3B45]">
            Your browser paused 3D graphics, so Mallow opened the cozy parchment trails directly for you.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onOpenSeedModal}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-[#592A35] px-5 py-2.5 text-sm font-semibold text-[#FFF9EC]"
            >
              <Flower2 className="h-4 w-4" aria-hidden="true" />
              <span>Plant Lost Seed</span>
            </button>
            <button
              type="button"
              onClick={onOpenGuestbook}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md border border-[#592A35]/25 bg-[#FFF1CB] px-4 py-2.5 text-sm font-semibold text-[#592A35]"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Guestbook</span>
            </button>
            <a
              href="/home"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#592A35]/25 bg-[#FFF9EC] px-4 py-2.5 text-sm font-semibold text-[#592A35]"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>Village Home</span>
            </a>
          </div>
        </div>
      )}

      {/* Quiet Top-Left 404 Spec Readout (clean, zero viewport occlusion) */}
      <div className="pointer-events-none absolute top-3 left-4 z-20 hidden rounded-lg border border-[#592A35]/15 bg-[#FFF9EC]/92 px-3.5 py-2 shadow-sm sm:block">
        <p className="text-xs font-medium text-[#7C4B55]">
          <span className="font-semibold text-[#592A35]">
            {isLiveHttp404 ? 'HTTP 404' : '404 Storybook'}
          </span>
          <span aria-hidden="true"> · </span>
          <span className="font-mono text-[#592A35]">{parcel.displayPath}</span>
          <span aria-hidden="true"> · </span>
          <span className="tabular-nums">
            Letters {hud.collected}/{hud.total}
          </span>
        </p>
      </div>

      {/* VICTORY / PORTAL REACHED OVERLAY */}
      {hud.beat === 'home_reached' && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center p-4">
          <div className="pointer-events-auto animate-storybook-reveal storybook-plate max-w-md rounded-xl border-2 border-[#5B724E] bg-[#FFF9EC]/96 p-6 text-center shadow-2xl sm:p-7">
            <p className="text-xs font-semibold tracking-[0.12em] text-[#425335]">
              Story Complete · Golden Archway Unlocked
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#592A35] sm:text-3xl">
              You Found Your Way Home!
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#6B3B45]">
              Your lost seed <span className="font-mono text-[#592A35]">/{seedInfo.displaySegment}</span>{' '}
              bloomed into a <strong>{parcel.seedVariety}</strong> and lit the road back to the
              village hearth.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <a
                href="/home"
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-md bg-[#592A35] px-5 py-2.5 text-sm font-semibold text-[#FFF9EC] hover:bg-[#6E3643]"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Step into Village Home</span>
              </a>
              <button
                type="button"
                onClick={onOpenGuestbook}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-[#592A35]/25 bg-[#FFF1CB] px-4 py-2.5 text-xs font-semibold text-[#592A35] hover:bg-[#FFF9EC]"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>Sign Guestbook</span>
              </button>
              <button
                type="button"
                onClick={onOpenSeedModal}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-[#592A35]/25 bg-[#FFF9EC] px-4 py-2.5 text-xs font-semibold text-[#592A35] hover:bg-[#FFF1CB]"
              >
                <Flower2 className="h-4 w-4" aria-hidden="true" />
                <span>View Postcard</span>
              </button>
              <button
                type="button"
                onClick={resetStoryWorld}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#592A35]/20 bg-[#FFF9EC] px-3.5 py-2.5 text-xs font-semibold text-[#592A35] hover:bg-[#FFF1CB]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Explore Again</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING PROXIMITY ACTION PROMPT (when Mallow walks near a welcoming doll or 3D landmark) */}
      {hud.beat !== 'home_reached' && activeZoneMeta && (
        <div className="pointer-events-none absolute right-0 bottom-36 left-0 z-20 flex justify-center px-4 sm:bottom-32">
          <button
            type="button"
            onClick={() => interactWithNearbyZone(hud.nearbyZone ?? undefined)}
            className="pointer-events-auto animate-story-pop inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border-2 border-[#592A35] bg-[#FFF1CB] px-4 py-2 text-sm font-semibold text-[#592A35] shadow-lg transition-transform hover:-translate-y-0.5"
          >
            <Sparkles className="h-4 w-4 text-[#B87579]" aria-hidden="true" />
            <span>{activeZoneMeta.actionLabel}</span>
            <kbd className="rounded border border-[#592A35]/30 bg-[#FFF9EC] px-1.5 py-0.5 font-mono text-[11px] text-[#592A35]">
              E
            </kbd>
          </button>
        </div>
      )}

      {/* COMPACT MOBILE TOUCH D-PAD (bottom-left on small screens) */}
      {hud.beat !== 'home_reached' && !hudCollapsed && (
        <div
          aria-label="Touch movement controls"
          className="absolute bottom-36 left-3 z-20 grid grid-cols-3 gap-1 sm:hidden"
        >
          <div />
          <button
            type="button"
            aria-label="Walk North"
            onPointerDown={() => setPad(0, -1)}
            onPointerUp={() => setPad(0, 0)}
            onPointerLeave={() => setPad(0, 0)}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#592A35]/30 bg-[#FFF9EC]/92 text-[#592A35] active:bg-[#FFF1CB]"
          >
            <ArrowUp className="h-5 w-5" aria-hidden="true" />
          </button>
          <div />
          <button
            type="button"
            aria-label="Walk West"
            onPointerDown={() => setPad(-1, 0)}
            onPointerUp={() => setPad(0, 0)}
            onPointerLeave={() => setPad(0, 0)}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#592A35]/30 bg-[#FFF9EC]/92 text-[#592A35] active:bg-[#FFF1CB]"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Walk South"
            onPointerDown={() => setPad(0, 1)}
            onPointerUp={() => setPad(0, 0)}
            onPointerLeave={() => setPad(0, 0)}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#592A35]/30 bg-[#FFF9EC]/92 text-[#592A35] active:bg-[#FFF1CB]"
          >
            <ArrowDown className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Walk East"
            onPointerDown={() => setPad(1, 0)}
            onPointerUp={() => setPad(0, 0)}
            onPointerLeave={() => setPad(0, 0)}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#592A35]/30 bg-[#FFF9EC]/92 text-[#592A35] active:bg-[#FFF1CB]"
          >
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* UNIFIED COLLAPSIBLE BOTTOM STORY DOCK (Zero side clutter, zero backdrop-blur) */}
      <div className="pointer-events-none absolute right-0 bottom-3 left-0 z-20 flex flex-col items-center px-3 sm:bottom-4">
        <button
          type="button"
          onClick={() => setHudCollapsed((prev) => !prev)}
          className="pointer-events-auto mb-1 inline-flex cursor-pointer items-center gap-1 rounded-t-md border border-b-0 border-[#592A35]/20 bg-[#FFF9EC]/95 px-3 py-1 text-[11px] font-semibold text-[#592A35] hover:bg-[#FFF1CB]"
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Show Story Dock</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide HUD</span>
            </>
          )}
        </button>

          {!hudCollapsed && (
            <div className="pointer-events-auto w-full max-w-[920px] rounded-xl border border-[#592A35]/22 bg-[#FFF9EC]/95 px-4 py-3 shadow-lg">
              {/* Live Storybook Dialogue Line */}
              <div className="flex flex-col justify-between gap-2 border-b border-[#592A35]/12 pb-2.5 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold text-[#8E535C]">
                    {hud.speaker}
                  </span>
                  <p className="text-xs leading-snug font-medium text-[#592A35] sm:text-sm">
                    {hud.storyLine}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2 text-xs font-semibold text-[#592A35]">
                  <Mail className="h-3.5 w-3.5 text-[#B87579]" aria-hidden="true" />
                  <span className="tabular-nums">
                    {hud.collected}/{hud.total} Letters
                  </span>
                </div>
              </div>

              {/* Single-Line Dock Controls */}
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {hud.beat !== 'blooming' &&
                    hud.beat !== 'portal_open' &&
                    hud.beat !== 'home_reached' && (
                      <button
                        type="button"
                        onClick={triggerPlantIn3D}
                        className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-[#592A35] px-3.5 py-1.5 text-xs font-semibold text-[#FFF9EC] transition-colors hover:bg-[#6E3643]"
                      >
                        <Flower2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Plant Lost Seed</span>
                      </button>
                    )}

                  <button
                    type="button"
                    onClick={onOpenSeedModal}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#592A35]/20 bg-[#FFF1CB]/70 px-3 py-1.5 text-xs font-semibold text-[#592A35] hover:bg-[#FFF1CB]"
                  >
                    <Flower2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Seed Drawer</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenGuestbook}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#592A35]/20 bg-[#FFF1CB]/70 px-3 py-1.5 text-xs font-semibold text-[#592A35] hover:bg-[#FFF1CB]"
                  >
                    <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Guestbook</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={ambienceOn}
                    onClick={toggleAmbience}
                    className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      ambienceOn
                        ? 'border-[#592A35] bg-[#592A35] text-[#FFF9EC]'
                        : 'border-[#592A35]/20 bg-[#FFF9EC] text-[#592A35] hover:bg-[#FFF1CB]'
                    }`}
                  >
                    <Wind className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{ambienceOn ? 'Soundscape On' : 'Garden Soundscape'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleSound}
                    aria-label={soundEnabled ? 'Mute chimes' : 'Enable chimes'}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#592A35]/20 bg-[#FFF9EC] px-2.5 py-1.5 text-xs font-semibold text-[#592A35] hover:bg-[#FFF1CB]"
                  >
                    {soundEnabled ? (
                      <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <VolumeX className="h-3.5 w-3.5 shrink-0 text-[#7C4B55]" aria-hidden="true" />
                    )}
                    <span className="hidden md:inline">{soundEnabled ? 'Chimes On' : 'Chimes Off'}</span>
                  </button>

                  <a
                    href="/home"
                    className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-md border border-[#592A35]/25 bg-[#FFF1CB] px-3 py-1.5 text-xs font-semibold text-[#592A35] hover:bg-[#FFF9EC]"
                  >
                    <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Home</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
  );
};
