import * as THREE from 'three';

export type WelcomingDollVariant = 'pippa' | 'clover' | 'rosalie';

export interface AnimatedWelcomingDoll {
  variant: WelcomingDollVariant;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  waveArmPivot: THREE.Group;
  propPivot: THREE.Group;
  baseYaw: number;
  phaseOffset: number;
  textures: THREE.CanvasTexture[];
}

export interface AnimatedButterfly {
  root: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  baseY: number;
  speed: number;
  phase: number;
}

/**
 * Painted pastel watercolor sky dome (misty sky-blue zenith -> butter-cream -> warm apricot horizon).
 */
export function buildPastelSkyDome(): { mesh: THREE.Mesh; texture: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#A9C8D3');
  grad.addColorStop(0.28, '#C8DDE1');
  grad.addColorStop(0.50, '#F5ECD2');
  grad.addColorStop(0.62, '#F9D8C7');
  grad.addColorStop(0.75, '#EBE5D1');
  grad.addColorStop(1.0, '#D8D6BE');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(95, 24, 18),
    new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  return { mesh, texture };
}

/**
 * Soft drifting 3D storybook cotton clouds orbiting calmly overhead.
 */
export function buildStorybookClouds(): THREE.Group[] {
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xfffaf0,
    emissive: 0xfff2d6,
    emissiveIntensity: 0.25,
    roughness: 0.96,
    metalness: 0.0,
  });

  const clouds: THREE.Group[] = [];
  const specs: Array<[number, number, number, number]> = [
    [-26, 17, -28, 1.35],
    [18, 19, -32, 1.5],
    [34, 16, -8, 1.2],
    [-32, 18, 10, 1.3],
    [8, 21, 24, 1.4],
    [-14, 20, -40, 1.6],
  ];

  for (const [cx, cy, cz, sc] of specs) {
    const g = new THREE.Group();
    const puffs: Array<[number, number, number, number]> = [
      [0, 0, 0, 2.2],
      [-1.8, -0.3, 0.2, 1.6],
      [1.85, -0.25, -0.15, 1.7],
      [0.65, 0.65, 0.35, 1.45],
      [-0.75, 0.45, -0.3, 1.35],
    ];
    for (const [px, py, pz, r] of puffs) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cloudMat);
      puff.position.set(px, py, pz);
      puff.scale.set(1.25, 0.72, 0.95);
      g.add(puff);
    }
    g.position.set(cx, cy, cz);
    g.scale.setScalar(sc);
    clouds.push(g);
  }
  return clouds;
}

function createWelcomeSignTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFF9EC';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#592A35';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 112);

  ctx.fillStyle = '#592A35';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WELCOME!', 128, 52);

  ctx.fillStyle = '#B87579';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('GARDEN 404', 128, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

/**
 * Builds a high-craft 12-part animated porcelain & velvet welcoming storybook doll
 * pivoted at bottom-center with articulated waving arm, head tilt, and prop swing.
 */
export function buildWelcomingDoll3D(
  variant: WelcomingDollVariant,
  renderer: THREE.WebGLRenderer,
  shadowTex: THREE.CanvasTexture,
  castShadow: boolean,
  baseYaw: number,
): AnimatedWelcomingDoll {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);
  const textures: THREE.CanvasTexture[] = [];

  const dressColors: Record<WelcomingDollVariant, { dress: number; trim: number; hair: number; accent: number }> = {
    pippa: { dress: 0xf7d88b, trim: 0xfff9ec, hair: 0x7b4c39, accent: 0xf09d8d },
    clover: { dress: 0x8ea67c, trim: 0xfff4d6, hair: 0x9b6b49, accent: 0xd6a95d },
    rosalie: { dress: 0xd68b90, trim: 0xfff9ec, hair: 0x5c372d, accent: 0xf7e1a0 },
  };
  const palette = dressColors[variant];

  const porcelainMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff0e2,
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.42,
    clearcoatRoughness: 0.28,
  });
  const blushMat = new THREE.MeshStandardMaterial({ color: 0xf2a59b, roughness: 0.6 });
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x2c141a,
    roughness: 0.08,
    clearcoat: 1.0,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const dressMat = new THREE.MeshPhysicalMaterial({
    color: palette.dress,
    roughness: 0.62,
    clearcoat: 0.16,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: palette.trim, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: palette.hair, roughness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({ color: palette.accent, roughness: 0.42 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x592a35, roughness: 0.35, metalness: 0.1 });

  // 1. Tiny Mary-Jane shoes sitting flush at y = 0
  for (const side of [-1, 1]) {
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), shoeMat);
    shoe.position.set(side * 0.14, 0.07, 0.06);
    shoe.scale.set(0.85, 0.65, 1.35);
    bodyGroup.add(shoe);
  }

  // 2. Sculpted LatheGeometry bell skirt + pleated lace petticoat hem
  const skirtPts = [
    new THREE.Vector2(0.46, 0.12),
    new THREE.Vector2(0.44, 0.28),
    new THREE.Vector2(0.32, 0.56),
    new THREE.Vector2(0.22, 0.86),
    new THREE.Vector2(0.24, 1.04),
    new THREE.Vector2(0.14, 1.12),
  ];
  const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 20), dressMat);
  skirt.castShadow = castShadow;
  skirt.receiveShadow = true;
  bodyGroup.add(skirt);

  const laceHem = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.055, 8, 22), trimMat);
  laceHem.rotation.x = Math.PI / 2;
  laceHem.position.y = 0.14;
  bodyGroup.add(laceHem);

  // 3. Apron sash & bow collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.048, 8, 16), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.08;
  const bow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.09), accentMat);
  bow.position.set(0, 0.94, 0.24);
  bodyGroup.add(collar, bow);

  // 4. Expressive Head Group (nods & tilts gently)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.38, 0);
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 16), porcelainMat);
  head.castShadow = castShadow;
  headGroup.add(head);

  // Glossy doll eyes + sparkle catchlights + painted rosy blush cheeks
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), eyeMat);
    eye.position.set(side * 0.115, 0.03, 0.275);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), catchlightMat);
    glint.position.set(side * 0.115 + 0.018, 0.05, 0.315);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), blushMat);
    cheek.position.set(side * 0.185, -0.055, 0.24);
    cheek.scale.set(1.1, 0.72, 0.4);
    headGroup.add(eye, glint, cheek);
  }

  // Tiny button nose & sweet berry smile
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), blushMat);
  nose.position.set(0, -0.02, 0.315);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.013, 6, 12, Math.PI), shoeMat);
  smile.position.set(0, -0.085, 0.292);
  smile.rotation.z = Math.PI;
  headGroup.add(nose, smile);

  // Hair cap + bangs
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.345, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  hairCap.position.set(0, 0.03, -0.02);
  hairCap.rotation.x = -0.22;
  headGroup.add(hairCap);

  // Variant-specific Hairstyles & Hats
  if (variant === 'pippa') {
    for (const side of [-1, 1]) {
      const pigtail = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), hairMat);
      pigtail.position.set(side * 0.34, 0.08, -0.04);
      pigtail.scale.set(0.95, 1.35, 0.95);
      const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.03, 8, 14), accentMat);
      ribbon.position.set(side * 0.29, 0.2, -0.02);
      ribbon.rotation.y = side * 0.6;
      headGroup.add(pigtail, ribbon);
    }
  } else if (variant === 'clover') {
    // Cozy woodland bonnet with lace halo
    const bonnet = new THREE.Mesh(
      new THREE.SphereGeometry(0.37, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65),
      dressMat,
    );
    bonnet.rotation.x = -0.4;
    bonnet.position.set(0, 0.04, -0.04);
    const bonnetFrill = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.05, 8, 20), trimMat);
    bonnetFrill.position.set(0, 0.04, 0.14);
    bonnetFrill.rotation.x = 0.25;
    headGroup.add(bonnet, bonnetFrill);
  } else {
    // Rosalie's woven straw sunhat with daisy blossom
    const hatBrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.52, 0.045, 20),
      accentMat,
    );
    hatBrim.position.set(0, 0.28, -0.02);
    hatBrim.rotation.x = -0.14;
    const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.18, 16), accentMat);
    hatCrown.position.set(0, 0.38, -0.03);
    hatCrown.rotation.x = -0.14;
    const daisy = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), trimMat);
    daisy.position.set(0.22, 0.36, 0.16);
    headGroup.add(hatBrim, hatCrown, daisy);
  }

  // 5. Articulated Right Waving Arm (pivots smoothly at shoulder!)
  const waveArmPivot = new THREE.Group();
  waveArmPivot.position.set(0.24, 0.98, 0.04);
  const sleeveR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), dressMat);
  const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.24, 6, 8), porcelainMat);
  armR.position.set(0.12, 0.14, 0.06);
  armR.rotation.z = -0.58;
  waveArmPivot.add(sleeveR, armR);
  bodyGroup.add(waveArmPivot);

  // 6. Articulated Left Prop Arm holding unique welcoming charm
  const propPivot = new THREE.Group();
  propPivot.position.set(-0.26, 0.96, 0.06);
  const sleeveL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), dressMat);
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 8), porcelainMat);
  armL.position.set(-0.1, -0.08, 0.12);
  armL.rotation.z = 0.55;
  armL.rotation.x = 0.45;
  propPivot.add(sleeveL, armL);

  if (variant === 'pippa') {
    const signTex = createWelcomeSignTexture(renderer);
    textures.push(signTex);
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8),
      new THREE.MeshStandardMaterial({ color: 0x7b4c3b, roughness: 0.75 }),
    );
    stick.position.set(-0.18, 0.08, 0.24);
    const boardMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 });
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0x7b4c3b, roughness: 0.75 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.38, 0.06), [
      edgeMat,
      edgeMat,
      edgeMat,
      edgeMat,
      boardMat,
      boardMat,
    ]);
    board.position.set(-0.18, 0.44, 0.24);
    propPivot.add(stick, board);
  } else if (variant === 'clover') {
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd6a95d, roughness: 0.25, metalness: 0.8 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffcc66,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    const lanternFrame = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), brassMat);
    lanternFrame.position.set(-0.18, -0.26, 0.26);
    const lanternCore = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), glowMat);
    lanternCore.position.set(-0.18, -0.26, 0.26);
    propPivot.add(lanternFrame, lanternCore);
  } else {
    const env = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.22, 0.045),
      new THREE.MeshStandardMaterial({ color: 0xfff9ec, roughness: 0.6 }),
    );
    env.position.set(-0.18, -0.14, 0.26);
    env.rotation.z = 0.2;
    const wax = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.06, 10),
      new THREE.MeshStandardMaterial({ color: 0xc96b70, roughness: 0.35 }),
    );
    wax.rotation.x = Math.PI / 2;
    wax.position.set(-0.18, -0.14, 0.27);
    propPivot.add(env, wax);
  }
  bodyGroup.add(propPivot);

  // Soft pastel welcome halo beneath each doll + ground contact shadow
  const haloRing = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.68, 22),
    new THREE.MeshBasicMaterial({
      color: palette.dress,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    }),
  );
  haloRing.rotation.x = -Math.PI / 2;
  haloRing.position.y = 0.035;
  root.add(haloRing);

  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(0.66, 18),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.025;
  root.add(contact);

  root.rotation.y = baseYaw;

  return {
    variant,
    root,
    bodyGroup,
    headGroup,
    waveArmPivot,
    propPivot,
    baseYaw,
    phaseOffset: variant === 'pippa' ? 0 : variant === 'clover' ? 2.1 : 4.2,
    textures,
  };
}

/**
 * Articulated 4-part fluttering pastel 3D butterfly with real wing flapping.
 */
export function buildAnimatedButterflies(): AnimatedButterfly[] {
  const configs: Array<{ x: number; z: number; rx: number; rz: number; y: number; color: number; speed: number }> = [
    { x: -2.2, z: 3.4, rx: 2.2, rz: 1.8, y: 2.3, color: 0xf8c9ba, speed: 0.9 },
    { x: 2.8, z: 0.8, rx: 2.6, rz: 2.1, y: 2.7, color: 0xfff1cb, speed: 0.78 },
    { x: -1.5, z: -4.2, rx: 3.1, rz: 2.0, y: 3.0, color: 0xc8d8d9, speed: 0.85 },
    { x: 4.5, z: -5.4, rx: 2.0, rz: 1.7, y: 2.5, color: 0xe7b0b2, speed: 1.05 },
    { x: -6.4, z: 1.2, rx: 2.5, rz: 2.4, y: 2.8, color: 0xf8d99a, speed: 0.72 },
    { x: 6.2, z: 3.8, rx: 2.4, rz: 2.2, y: 2.6, color: 0xd8e8c8, speed: 0.92 },
  ];

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x592a35, roughness: 0.4 });
  const wingGeo = new THREE.CircleGeometry(0.18, 10);

  return configs.map((cfg, idx) => {
    const root = new THREE.Group();
    const wingMat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      emissive: cfg.color,
      emissiveIntensity: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.4,
    });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.14, 4, 6), bodyMat);
    torso.rotation.x = Math.PI / 2;
    root.add(torso);

    const leftWing = new THREE.Group();
    const lUpper = new THREE.Mesh(wingGeo, wingMat);
    lUpper.position.set(-0.14, 0, 0.04);
    lUpper.rotation.x = -Math.PI / 2;
    lUpper.scale.set(1.15, 0.85, 1);
    leftWing.add(lUpper);

    const rightWing = new THREE.Group();
    const rUpper = new THREE.Mesh(wingGeo, wingMat);
    rUpper.position.set(0.14, 0, 0.04);
    rUpper.rotation.x = -Math.PI / 2;
    rUpper.scale.set(1.15, 0.85, 1);
    rightWing.add(rUpper);

    root.add(leftWing, rightWing);
    return {
      root,
      leftWing,
      rightWing,
      centerX: cfg.x,
      centerZ: cfg.z,
      radiusX: cfg.rx,
      radiusZ: cfg.rz,
      baseY: cfg.y,
      speed: cfg.speed,
      phase: idx * 1.15,
    };
  });
}
