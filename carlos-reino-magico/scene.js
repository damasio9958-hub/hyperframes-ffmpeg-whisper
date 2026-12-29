import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

// Seeded PRNG (mulberry32) - deterministic across out-of-order frame seeks
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

// Setup WebGLRenderer
const canvas = document.getElementById("stage");
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: "high-performance",
});
renderer.setSize(1280, 720, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
const skyColor = new THREE.Color("#73b4f5");
scene.background = skyColor.clone();
const fog = new THREE.FogExp2("#73b4f5", 0.0085);
scene.fog = fog;

const camera = new THREE.PerspectiveCamera(46, 1920 / 1080, 0.1, 400);

// Lights
const hemiLight = new THREE.HemisphereLight("#cfe8ff", "#4a5d4e", 0.85);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight("#fff1d6", 2.4);
sunLight.position.set(28, 42, 24);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 130;
const d = 36;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight("#5cc8ff", 1.1);
rimLight.position.set(-25, 18, -28);
scene.add(rimLight);

const altarLight = new THREE.PointLight("#7ce8ff", 0, 28, 1.5);
altarLight.position.set(0, 4.5, -13);
scene.add(altarLight);

const carlosPowerLight = new THREE.PointLight("#ffd86b", 0, 45, 1.2);
scene.add(carlosPowerLight);

const threatLight = new THREE.PointLight("#ff2244", 0, 45, 1.3);
scene.add(threatLight);

// Helper: Soft procedural stud/plastic texture for Roblox-inspired look
function createStudTexture(baseHex, accentHex) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 124, 124);
  ctx.fillStyle = accentHex;
  for (let x = 32; x <= 96; x += 64) {
    for (let y = 32; y <= 96; y += 64) {
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const stoneTex = createStudTexture("#9aa4b2", "#8892a0");
stoneTex.repeat.set(16, 16);
const grassTex = createStudTexture("#4ea854", "#44964a");
grassTex.repeat.set(6, 6);

// Ground / Kingdom Plaza & Training Arena
const groundGroup = new THREE.Group();
scene.add(groundGroup);

const outerGrass = new THREE.Mesh(
  new THREE.CylinderGeometry(75, 78, 4, 48),
  new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.75, metalness: 0.05 })
);
outerGrass.position.y = -2.1;
outerGrass.receiveShadow = true;
groundGroup.add(outerGrass);

const arenaBase = new THREE.Mesh(
  new THREE.CylinderGeometry(24, 25.5, 0.8, 48),
  new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.55, metalness: 0.08 })
);
arenaBase.position.y = -0.4;
arenaBase.receiveShadow = true;
groundGroup.add(arenaBase);

// Concentric glowing/stone arena rings
const ringMat = new THREE.MeshStandardMaterial({
  color: "#d4dce6",
  roughness: 0.45,
  metalness: 0.15,
});
const innerRing = new THREE.Mesh(new THREE.RingGeometry(6.5, 7.1, 48), ringMat);
innerRing.rotation.x = -Math.PI / 2;
innerRing.position.y = 0.02;
innerRing.receiveShadow = true;
groundGroup.add(innerRing);

const outerRing = new THREE.Mesh(new THREE.RingGeometry(15.5, 16.3, 64), ringMat);
outerRing.rotation.x = -Math.PI / 2;
outerRing.position.y = 0.02;
outerRing.receiveShadow = true;
groundGroup.add(outerRing);

// Perimeter Pillars with Braziers
const pillarMat = new THREE.MeshStandardMaterial({ color: "#b6c0cc", roughness: 0.48 });
const brazierMat = new THREE.MeshStandardMaterial({
  color: "#ffaa33",
  emissive: "#ff6600",
  emissiveIntensity: 1.5,
  roughness: 0.3,
});
for (let i = 0; i < 12; i++) {
  const ang = (i / 12) * Math.PI * 2;
  const px = Math.cos(ang) * 21.5;
  const pz = Math.sin(ang) * 21.5;
  const pGroup = new THREE.Group();
  pGroup.position.set(px, 0, pz);

  const col = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.2, 1.4), pillarMat);
  col.position.y = 2.6;
  col.castShadow = true;
  col.receiveShadow = true;
  pGroup.add(col);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.5, 1.9), pillarMat);
  cap.position.y = 5.3;
  cap.castShadow = true;
  pGroup.add(cap);

  const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), brazierMat);
  flame.position.y = 6.0;
  pGroup.add(flame);

  groundGroup.add(pGroup);
}

// Royal Altar (north end, z = -13)
const altarGroup = new THREE.Group();
altarGroup.position.set(0, 0, -13);
scene.add(altarGroup);

const altarStep1 = new THREE.Mesh(
  new THREE.BoxGeometry(8, 0.5, 5),
  new THREE.MeshStandardMaterial({ color: "#c8d2de", roughness: 0.45 })
);
altarStep1.position.y = 0.25;
altarStep1.receiveShadow = true;
altarStep1.castShadow = true;
altarGroup.add(altarStep1);

const altarStep2 = new THREE.Mesh(
  new THREE.BoxGeometry(5.5, 0.5, 3.4),
  new THREE.MeshStandardMaterial({ color: "#dce4ee", roughness: 0.4 })
);
altarStep2.position.y = 0.75;
altarStep2.receiveShadow = true;
altarStep2.castShadow = true;
altarGroup.add(altarStep2);

const altarPedestal = new THREE.Mesh(
  new THREE.CylinderGeometry(0.85, 1.1, 1.6, 8),
  new THREE.MeshStandardMaterial({ color: "#eef4fc", roughness: 0.35, metalness: 0.2 })
);
altarPedestal.position.y = 1.8;
altarPedestal.castShadow = true;
altarGroup.add(altarPedestal);

const altarCrystal = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.95, 0),
  new THREE.MeshStandardMaterial({
    color: "#8ef2ff",
    emissive: "#22b8ff",
    emissiveIntensity: 2.2,
    roughness: 0.15,
    metalness: 0.3,
  })
);
altarCrystal.position.y = 3.6;
altarGroup.add(altarCrystal);

// Floating Castles in the Sky
const floatingCastles = [];
function createFloatingCastle(x, y, z, scale, seed) {
  const rng = mulberry32(seed);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  // Floating island base
  const islandTop = new THREE.Mesh(
    new THREE.CylinderGeometry(8, 7.2, 1.8, 10),
    new THREE.MeshStandardMaterial({ color: "#4da653", roughness: 0.7 })
  );
  islandTop.receiveShadow = true;
  g.add(islandTop);

  const islandRock = new THREE.Mesh(
    new THREE.ConeGeometry(7.2, 9, 9),
    new THREE.MeshStandardMaterial({ color: "#68707c", roughness: 0.85 })
  );
  islandRock.rotation.x = Math.PI;
  islandRock.position.y = -5.4;
  g.add(islandRock);

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.4, 0),
    new THREE.MeshStandardMaterial({
      color: "#6be5ff",
      emissive: "#1ba8ff",
      emissiveIntensity: 1.6,
      roughness: 0.2,
    })
  );
  crystal.position.y = -10.5;
  g.add(crystal);

  // Castle keep + towers
  const wallMat = new THREE.MeshStandardMaterial({ color: "#dce3ec", roughness: 0.5 });
  const roofMat = new THREE.MeshStandardMaterial({
    color: rng() > 0.5 ? "#3867d6" : "#8854d0",
    roughness: 0.45,
  });

  const keep = new THREE.Mesh(new THREE.BoxGeometry(6, 5.5, 5), wallMat);
  keep.position.y = 3.6;
  g.add(keep);

  const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 3.2, 4), roofMat);
  keepRoof.position.y = 7.9;
  keepRoof.rotation.y = Math.PI / 4;
  g.add(keepRoof);

  const towerOffsets = [
    [-3.6, -2.5],
    [3.6, -2.5],
    [-3.6, 2.5],
    [3.6, 2.5],
  ];
  for (const [tx, tz] of towerOffsets) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 7, 8), wallMat);
    t.position.set(tx, 4.2, tz);
    g.add(t);
    const tr = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.4, 8), roofMat);
    tr.position.set(tx, 8.8, tz);
    g.add(tr);
  }

  scene.add(g);
  floatingCastles.push({ group: g, baseY: y, phase: rng() * Math.PI * 2 });
}

createFloatingCastle(-48, 22, -55, 1.35, 101);
createFloatingCastle(46, 26, -62, 1.5, 202);
createFloatingCastle(-22, 32, -85, 1.8, 303);
createFloatingCastle(25, 19, -45, 0.95, 404);
createFloatingCastle(0, 38, -105, 2.1, 505);

// Stylized Roblox-Inspired Character Builder
function createRobloxCharacter({
  skinColor = "#f4c8a4",
  torsoColor = "#3b82f6",
  legColor = "#334155",
  hairColor = "#3b2718",
  scale = 1,
  emissive = "#000000",
  emissiveIntensity = 0,
}) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.42,
    metalness: 0.05,
  });
  const torsoMat = new THREE.MeshStandardMaterial({
    color: torsoColor,
    roughness: 0.48,
    metalness: 0.08,
    emissive,
    emissiveIntensity,
  });
  const legMat = new THREE.MeshStandardMaterial({
    color: legColor,
    roughness: 0.55,
    metalness: 0.05,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.5,
  });

  // Legs (pivot at hip y = 1.1)
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.32, 1.1, 0);
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.1, 0.56), legMat);
  leftLeg.position.y = -0.55;
  leftLeg.castShadow = true;
  leftLeg.receiveShadow = true;
  leftLegPivot.add(leftLeg);
  root.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.32, 1.1, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.1, 0.56), legMat);
  rightLeg.position.y = -0.55;
  rightLeg.castShadow = true;
  rightLeg.receiveShadow = true;
  rightLegPivot.add(rightLeg);
  root.add(rightLegPivot);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.25, 0.68), torsoMat);
  torso.position.y = 1.725;
  torso.castShadow = true;
  torso.receiveShadow = true;
  root.add(torso);

  // Arms (pivot at shoulder y = 2.25)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.92, 2.25, 0);
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.18, 0.52), torsoMat);
  leftArm.position.y = -0.45;
  leftArm.castShadow = true;
  leftArmPivot.add(leftArm);
  const leftHand = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.25, 0.48), skinMat);
  leftHand.position.y = -1.08;
  leftHand.castShadow = true;
  leftArmPivot.add(leftHand);
  root.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.92, 2.25, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.18, 0.52), torsoMat);
  rightArm.position.y = -0.45;
  rightArm.castShadow = true;
  rightArmPivot.add(rightArm);
  const rightHand = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.25, 0.48), skinMat);
  rightHand.position.y = -1.08;
  rightHand.castShadow = true;
  rightArmPivot.add(rightHand);
  root.add(rightArmPivot);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.y = 2.82;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.92, 0.92), skinMat);
  head.castShadow = true;
  head.receiveShadow = true;
  headGroup.add(head);

  // Hair cap
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.28, 1.0), hairMat);
  hairTop.position.y = 0.42;
  hairTop.castShadow = true;
  headGroup.add(hairTop);
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.55, 0.22), hairMat);
  hairBack.position.set(0, 0.14, -0.42);
  headGroup.add(hairBack);

  // Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: "#111827", roughness: 0.2 });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.06), eyeMat);
  eyeL.position.set(-0.2, 0.05, 0.46);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.2;
  headGroup.add(eyeL, eyeR);

  // Brows
  const browMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.6 });
  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.07), browMat);
  browL.position.set(-0.2, 0.2, 0.47);
  browL.rotation.z = -0.12;
  const browR = browL.clone();
  browR.position.x = 0.2;
  browR.rotation.z = 0.12;
  headGroup.add(browL, browR);

  root.add(headGroup);

  return {
    root,
    torso,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    browL,
    browR,
  };
}

// Create Hero Carlos (simple clothes, determined look)
const carlos = createRobloxCharacter({
  skinColor: "#f0c29c",
  torsoColor: "#d6cbb8",
  legColor: "#475569",
  hairColor: "#2c1d12",
  scale: 1.0,
});
scene.add(carlos.root);

// Create 4 Elemental Heroes (Fire, Lightning, Ice, Gravity)
const fireHero = createRobloxCharacter({
  torsoColor: "#e63946",
  legColor: "#2b2d42",
  hairColor: "#ff9f1c",
  emissive: "#ff4500",
  emissiveIntensity: 0.25,
});
const lightningHero = createRobloxCharacter({
  torsoColor: "#00b4d8",
  legColor: "#1d3557",
  hairColor: "#ffd166",
  emissive: "#00e5ff",
  emissiveIntensity: 0.25,
});
const iceHero = createRobloxCharacter({
  torsoColor: "#90e0ef",
  legColor: "#1e3a5f",
  hairColor: "#e0fbfc",
  emissive: "#48cae4",
  emissiveIntensity: 0.25,
});
const gravityHero = createRobloxCharacter({
  torsoColor: "#7209b7",
  legColor: "#1f1235",
  hairColor: "#b5179e",
  emissive: "#9d4edd",
  emissiveIntensity: 0.25,
});

const elementalHeroes = [fireHero, lightningHero, iceHero, gravityHero];
elementalHeroes.forEach((h) => scene.add(h.root));

// Elemental Aura / Projectiles
const fireBall = new THREE.Mesh(
  new THREE.SphereGeometry(0.65, 16, 16),
  new THREE.MeshStandardMaterial({
    color: "#ffbe0b",
    emissive: "#ff5400",
    emissiveIntensity: 3.0,
    roughness: 0.2,
  })
);
scene.add(fireBall);

const iceShard = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.6, 0),
  new THREE.MeshStandardMaterial({
    color: "#caf0f8",
    emissive: "#00b4d8",
    emissiveIntensity: 2.2,
    roughness: 0.15,
  })
);
scene.add(iceShard);

const lightningBolt = new THREE.Mesh(
  new THREE.CylinderGeometry(0.12, 0.12, 3.2, 6),
  new THREE.MeshStandardMaterial({
    color: "#ffffff",
    emissive: "#00f5d4",
    emissiveIntensity: 3.5,
  })
);
scene.add(lightningBolt);

const gravityRing = new THREE.Mesh(
  new THREE.TorusGeometry(1.1, 0.1, 8, 24),
  new THREE.MeshStandardMaterial({
    color: "#e0aaff",
    emissive: "#9d4edd",
    emissiveIntensity: 2.5,
  })
);
scene.add(gravityRing);

// Crowd / Spectators (12 characters)
const crowd = [];
const crowdRng = mulberry32(777);
const crowdColors = ["#457b9d", "#2a9d8f", "#e9c46a", "#f4a261", "#6d597a", "#52b788"];
for (let i = 0; i < 12; i++) {
  const c = createRobloxCharacter({
    torsoColor: crowdColors[i % crowdColors.length],
    legColor: "#2b2d42",
    hairColor: i % 2 === 0 ? "#3d2b1f" : "#6c4f3d",
    scale: 0.94 + crowdRng() * 0.12,
  });
  scene.add(c.root);
  const angle = -Math.PI * 0.85 + (i / 11) * Math.PI * 1.7;
  crowd.push({
    char: c,
    angle,
    radius: 11.5 + (i % 2) * 2.2,
    phase: crowdRng() * Math.PI * 2,
  });
}

// Dark Shadow Titan (Act 3 Threat)
const darkTitan = createRobloxCharacter({
  skinColor: "#1b1426",
  torsoColor: "#110b1a",
  legColor: "#0a0612",
  hairColor: "#2d0c1e",
  scale: 3.2,
  emissive: "#6b0f2b",
  emissiveIntensity: 0.9,
});
scene.add(darkTitan.root);

const voidSphere = new THREE.Mesh(
  new THREE.SphereGeometry(1.8, 24, 24),
  new THREE.MeshStandardMaterial({
    color: "#220011",
    emissive: "#ff003c",
    emissiveIntensity: 3.2,
    roughness: 0.2,
  })
);
scene.add(voidSphere);

// Carlos Particle Swarm (2,400 deterministic particles)
const PARTICLE_COUNT = 2400;
const pPositions = new Float32Array(PARTICLE_COUNT * 3);
const pColors = new Float32Array(PARTICLE_COUNT * 3);
const pSeed = [];
const pRng = mulberry32(9991);

const colorGold = new THREE.Color("#ffd166");
const colorCyan = new THREE.Color("#48f0ff");
const colorWhite = new THREE.Color("#ffffff");

for (let i = 0; i < PARTICLE_COUNT; i++) {
  const angle = pRng() * Math.PI * 2;
  const radius = 0.4 + Math.pow(pRng(), 0.7) * 18;
  const height = (pRng() - 0.15) * 12;
  const speed = 0.8 + pRng() * 2.6;
  const mix = pRng();
  const col = mix < 0.45 ? colorGold : mix < 0.85 ? colorCyan : colorWhite;
  pColors[i * 3] = col.r;
  pColors[i * 3 + 1] = col.g;
  pColors[i * 3 + 2] = col.b;
  pSeed.push({ angle, radius, height, speed, phase: pRng() * Math.PI * 2, layer: pRng() });
}

const particleGeo = new THREE.BufferGeometry();
particleGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
particleGeo.setAttribute("color", new THREE.BufferAttribute(pColors, 3));

const particleMat = new THREE.PointsMaterial({
  size: 0.24,
  vertexColors: true,
  transparent: true,
  opacity: 0.95,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const particleSystem = new THREE.Points(particleGeo, particleMat);
scene.add(particleSystem);

// Act 4: Expanding Energy Shockwave Rings
const waveRings = [];
for (let i = 0; i < 4; i++) {
  const w = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.09, 10, 64),
    new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? "#ffd166" : "#48f0ff",
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    })
  );
  w.rotation.x = Math.PI / 2;
  scene.add(w);
  waveRings.push(w);
}

// Act 4: Countless Glowing Cores (InstancedMesh)
const CORE_COUNT = 140;
const coreGeo = new THREE.OctahedronGeometry(0.28, 0);
const coreMat = new THREE.MeshBasicMaterial({
  color: "#ffffff",
  transparent: true,
  opacity: 0.92,
  blending: THREE.AdditiveBlending,
});
const coreInstanced = new THREE.InstancedMesh(coreGeo, coreMat, CORE_COUNT);
const coreData = [];
const cRng = mulberry32(4242);
const dummy = new THREE.Object3D();
for (let i = 0; i < CORE_COUNT; i++) {
  const c = cRng() > 0.5 ? new THREE.Color("#ffd166") : new THREE.Color("#56f0ff");
  coreInstanced.setColorAt(i, c);
  coreData.push({
    angle: cRng() * Math.PI * 2,
    radius: 2.5 + cRng() * 20,
    yBase: 0.6 + cRng() * 11,
    speed: 0.4 + cRng() * 1.1,
    scale: 0.5 + cRng() * 1.5,
  });
}
coreInstanced.instanceColor.needsUpdate = true;
scene.add(coreInstanced);

// Helper to pose a character deterministically
function poseIdle(ch, t, phase = 0) {
  ch.leftArmPivot.rotation.set(Math.sin(t * 2 + phase) * 0.08, 0, 0.12);
  ch.rightArmPivot.rotation.set(-Math.sin(t * 2 + phase) * 0.08, 0, -0.12);
  ch.leftLegPivot.rotation.set(0, 0, 0);
  ch.rightLegPivot.rotation.set(0, 0, 0);
  ch.headGroup.rotation.set(Math.sin(t * 1.3 + phase) * 0.04, 0, 0);
}

function poseLaughing(ch, t, phase = 0) {
  ch.headGroup.rotation.set(-0.2 + Math.sin(t * 12 + phase) * 0.15, 0, 0);
  ch.leftArmPivot.rotation.set(-0.6, 0, 0.35 + Math.sin(t * 10 + phase) * 0.15);
  ch.rightArmPivot.rotation.set(-0.8, 0, -0.2);
}

function poseChanneling(ch, t, raise = 1.0) {
  ch.leftArmPivot.rotation.set(-1.35 * raise + Math.sin(t * 4) * 0.06, 0, 0.35);
  ch.rightArmPivot.rotation.set(-1.35 * raise - Math.sin(t * 4) * 0.06, 0, -0.35);
  ch.leftLegPivot.rotation.set(0.12, 0, 0.06);
  ch.rightLegPivot.rotation.set(-0.12, 0, -0.06);
}

// ============================================================================
// MAIN DETERMINISTIC FRAME RENDERER (0 to 80 seconds)
// ============================================================================
function renderAt(t) {
  // Floating castles bob gently
  for (const fc of floatingCastles) {
    fc.group.position.y = fc.baseY + Math.sin(t * 0.45 + fc.phase) * 0.9;
  }

  // Altar crystal rotation
  altarCrystal.rotation.y = t * 1.1;
  altarCrystal.position.y = 3.6 + Math.sin(t * 2.2) * 0.18;

  // Atmosphere & lighting transitions across the 4 acts
  const darkPhase = smoothstep(34.5, 38.0, t) * (1 - smoothstep(48.0, 56.0, t));
  const epicPhase = smoothstep(54.0, 58.0, t);

  const daySky = new THREE.Color("#73b4f5");
  const stormSky = new THREE.Color("#130d24");
  const epicSky = new THREE.Color("#1b254b");

  const currentSky = daySky.clone().lerp(stormSky, darkPhase).lerp(epicSky, epicPhase);
  scene.background.copy(currentSky);
  fog.color.copy(currentSky);
  fog.density = lerp(0.0075, 0.014, darkPhase) * (1 - epicPhase * 0.35);

  sunLight.intensity = lerp(2.4, 0.55, darkPhase) + epicPhase * 0.9;
  sunLight.color.set("#fff1d6").lerp(new THREE.Color("#ffdca8"), epicPhase);
  hemiLight.intensity = lerp(0.85, 0.35, darkPhase) + epicPhase * 0.35;

  // Default visibility resets
  altarGroup.visible = t < 16.5;
  altarLight.intensity = t < 16.5 ? 4.5 + Math.sin(t * 5) * 0.8 : 0;

  // ---- ACT 1 (0 - 15s): A Cerimônia do Poder ----
  if (t < 15) {
    darkTitan.root.visible = false;
    voidSphere.visible = false;
    threatLight.intensity = 0;

    // Carlos stands near altar center-front, receives faint glow
    carlos.root.position.set(0, 0, -5.5);
    carlos.root.rotation.set(0, 0, 0);
    poseChanneling(carlos, t, smoothstep(5.5, 8.0, t) * 0.75);

    // Other elemental heroes around the altar displaying flashy powers
    fireHero.root.position.set(-4.5, 0, -8.5);
    fireHero.root.rotation.set(0, 0.35, 0);
    poseChanneling(fireHero, t, 0.9);

    lightningHero.root.position.set(4.5, 0, -8.5);
    lightningHero.root.rotation.set(0, -0.35, 0);
    poseChanneling(lightningHero, t + 1, 0.9);

    iceHero.root.position.set(-7.2, 0, -6.2);
    iceHero.root.rotation.set(0, 0.6, 0);
    poseIdle(iceHero, t, 1.2);

    gravityHero.root.position.set(7.2, 0, -6.2);
    gravityHero.root.rotation.set(0, -0.6, 0);
    poseIdle(gravityHero, t, 2.4);

    // Flashy elemental props
    fireBall.visible = true;
    fireBall.position.set(-4.5, 3.3 + Math.sin(t * 4) * 0.2, -7.8);
    fireBall.scale.setScalar(0.85);

    lightningBolt.visible = true;
    lightningBolt.position.set(4.5, 3.2, -7.8);
    lightningBolt.rotation.z = Math.sin(t * 14) * 0.3;

    iceShard.visible = true;
    iceShard.position.set(-7.2, 3.2 + Math.sin(t * 3) * 0.25, -5.5);
    iceShard.rotation.y = t * 2;

    gravityRing.visible = true;
    gravityRing.position.set(7.2, 2.1, -6.2);
    gravityRing.rotation.set(Math.PI / 2 + Math.sin(t * 2) * 0.25, t * 2, 0);

    // Crowd in plaza
    crowd.forEach((c) => {
      c.char.root.position.set(Math.cos(c.angle) * c.radius, 0, Math.sin(c.angle) * c.radius);
      c.char.root.lookAt(0, 0, -8);
      if (t > 9.5) {
        poseLaughing(c.char, t, c.phase);
      } else {
        poseIdle(c.char, t, c.phase);
      }
    });

    // Camera: Wide establishing shot sweeping down to focus on Carlos's weak glow
    const camMix = smoothstep(3.5, 11.5, t);
    camera.position.set(
      lerp(-10, 2.6, camMix),
      lerp(11, 2.5, camMix),
      lerp(18, 0.8, camMix)
    );
    camera.lookAt(lerp(0, 0, camMix), lerp(3.0, 2.1, camMix), lerp(-10, -5.5, camMix));
    carlosPowerLight.position.set(0, 2.0, -5.0);
    carlosPowerLight.intensity = smoothstep(6.0, 9.0, t) * 0.6;
  }

  // ---- ACT 2 (15 - 35s): A Ridicularização ----
  else if (t < 35) {
    darkTitan.root.visible = false;
    voidSphere.visible = false;
    threatLight.intensity = 0;

    // Carlos in center of training arena trying his small dust/air currents
    carlos.root.position.set(0, 0, 0);
    carlos.root.rotation.set(0, 0, 0);
    poseChanneling(carlos, t, 0.85);

    // Classmates showing off flashy attacks around the arena
    fireHero.root.position.set(-7.5, 0, -3.5);
    fireHero.root.lookAt(0, 0, 0);
    poseChanneling(fireHero, t, 1.0);

    lightningHero.root.position.set(7.5, 0, -3.5);
    lightningHero.root.lookAt(0, 0, 0);
    poseChanneling(lightningHero, t, 1.0);

    iceHero.root.position.set(-6.0, 0, 5.5);
    iceHero.root.lookAt(0, 0, 0);
    poseChanneling(iceHero, t, 0.9);

    gravityHero.root.position.set(6.0, 0, 5.5);
    gravityHero.root.lookAt(0, 0, 0);
    poseChanneling(gravityHero, t, 0.9);

    // Flashy training projectiles arcing across the arena
    const cyc = (t - 15) % 4;
    fireBall.visible = true;
    fireBall.position.set(lerp(-7, 2, cyc / 4), 2.5 + Math.sin((cyc / 4) * Math.PI) * 2.5, -3.2);
    fireBall.scale.setScalar(1.1);

    lightningBolt.visible = true;
    lightningBolt.position.set(lerp(7, -1, cyc / 4), 2.8, -3.0);
    lightningBolt.rotation.z = Math.PI / 2 + Math.sin(t * 20) * 0.2;

    iceShard.visible = true;
    iceShard.position.set(lerp(-5.5, 1.5, cyc / 4), 2.2, 5.0);
    iceShard.rotation.set(t * 4, t * 3, 0);

    gravityRing.visible = true;
    gravityRing.position.set(6.0, 2.2, 5.5);
    gravityRing.rotation.set(t * 2.5, t * 1.8, 0);

    // Spectators mocking Carlos on the sidelines
    crowd.forEach((c) => {
      c.char.root.position.set(Math.cos(c.angle) * (c.radius + 1.5), 0, Math.sin(c.angle) * (c.radius + 1.5));
      c.char.root.lookAt(0, 0, 0);
      poseLaughing(c.char, t, c.phase);
    });

    // Camera: Orbiting arena action, then pushing into tight dramatic close-up on Carlos's serious face
    if (t < 27) {
      const a = (t - 15) * 0.18;
      camera.position.set(Math.sin(a) * 14, 5.5, Math.cos(a) * 14);
      camera.lookAt(0, 1.8, 0);
    } else {
      const closeT = smoothstep(27, 34, t);
      camera.position.set(lerp(4.5, 0.7, closeT), lerp(3.4, 2.85, closeT), lerp(7.0, 2.6, closeT));
      camera.lookAt(0, lerp(2.1, 2.75, closeT), 0);
    }
    carlosPowerLight.position.set(0, 2.2, 0.8);
    carlosPowerLight.intensity = 0.85;
  }

  // ---- ACT 3 (35 - 55s): A Ameaça e a Virada ----
  else if (t < 55) {
    // Dark Titan arrives from z = -22 toward z = -9
    darkTitan.root.visible = true;
    const approach = smoothstep(35, 41, t);
    const pushBack = smoothstep(49, 54.5, t);
    const titanZ = lerp(-24, -10.5, approach) - pushBack * 8;
    darkTitan.root.position.set(0, 0, titanZ);
    darkTitan.root.rotation.set(0, 0, 0);
    poseChanneling(darkTitan, t, 1.1);

    // Void Sphere attack flying toward heroes then crushed by Carlos
    voidSphere.visible = t < 53.5;
    const attackProg = smoothstep(38, 45.5, t);
    const sphereZ = lerp(titanZ + 2.5, -2.2, attackProg);
    const shrink = 1 - smoothstep(48.5, 53.5, t);
    voidSphere.position.set(0, 3.8 - attackProg * 1.2, sphereZ);
    voidSphere.scale.setScalar(Math.max(0.01, (0.9 + Math.sin(t * 14) * 0.08) * shrink));
    threatLight.position.copy(voidSphere.position);
    threatLight.intensity = 6.5 * shrink;

    // Other heroes get knocked down at t = 40..42
    const knocked = smoothstep(39.5, 42.0, t);
    fireHero.root.position.set(-5.2 - knocked * 2.5, knocked * 0.35, -3.5 + knocked * 3);
    fireHero.root.rotation.set(-knocked * 1.35, 0, 0);

    lightningHero.root.position.set(5.2 + knocked * 2.5, knocked * 0.35, -3.5 + knocked * 3);
    lightningHero.root.rotation.set(-knocked * 1.35, 0, 0);

    iceHero.root.position.set(-8.5 - knocked * 1.5, knocked * 0.35, -1.5 + knocked * 2);
    iceHero.root.rotation.set(-knocked * 1.35, 0, 0);

    gravityHero.root.position.set(8.5 + knocked * 1.5, knocked * 0.35, -1.5 + knocked * 2);
    gravityHero.root.rotation.set(-knocked * 1.35, 0, 0);

    fireBall.visible = t < 40.5;
    iceShard.visible = t < 40.5;
    lightningBolt.visible = t < 40.5;
    gravityRing.visible = t < 40.5;

    // Carlos steps forward alone to the front line (42 - 46s) and unleashes swarm (46 - 55s)
    const stepFwd = smoothstep(41.5, 45.0, t);
    carlos.root.position.set(0, 0, lerp(3.5, -0.5, stepFwd));
    carlos.root.rotation.set(0, Math.PI, 0); // Facing the Titan at -Z
    const unleash = smoothstep(45.5, 47.5, t);
    poseChanneling(carlos, t, 0.7 + unleash * 0.6);

    carlosPowerLight.position.set(0, 2.8, carlos.root.position.z - 1.5);
    carlosPowerLight.intensity = 1.0 + unleash * 9.5;

    // Spectators stunned
    crowd.forEach((c) => {
      c.char.root.position.set(Math.cos(c.angle) * (c.radius + 2.5), 0, Math.sin(c.angle) * (c.radius + 2.5));
      c.char.root.lookAt(0, 0, -5);
      poseIdle(c.char, t * 0.3, c.phase);
    });

    // Dramatic low-angle dynamic camera
    if (t < 42) {
      camera.position.set(lerp(8, -7, smoothstep(35, 42, t)), 4.2, lerp(6, 8, smoothstep(35, 42, t)));
      camera.lookAt(0, 3.2, -8);
    } else {
      const burstCam = smoothstep(45.5, 54, t);
      camera.position.set(lerp(-4.5, 6.5, burstCam), lerp(2.2, 4.8, burstCam), lerp(3.8, 7.5, burstCam));
      camera.lookAt(0, 2.5, -3.5);
    }
  }

  // ---- ACT 4 (55 - 80s): A Revelação do Poder Supremo ----
  else {
    darkTitan.root.visible = false;
    voidSphere.visible = false;
    threatLight.intensity = 0;
    fireBall.visible = false;
    iceShard.visible = false;
    lightningBolt.visible = false;
    gravityRing.visible = false;

    // Slow-motion epic time scale
    const slowT = 55 + (t - 55) * 0.35;

    // Carlos standing tall at center
    carlos.root.position.set(0, 0, 0);
    carlos.root.rotation.set(0, 0, 0);
    poseChanneling(carlos, slowT, 0.9);
    carlosPowerLight.position.set(0, 3.5, 0);
    carlosPowerLight.intensity = 10 + Math.sin(t * 2) * 1.5;

    // Other heroes recovering & watching in awe
    fireHero.root.position.set(-7.5, 0, -4.5);
    fireHero.root.rotation.set(0, 0, 0);
    fireHero.root.lookAt(0, 0, 0);
    poseIdle(fireHero, slowT, 0);

    lightningHero.root.position.set(7.5, 0, -4.5);
    lightningHero.root.rotation.set(0, 0, 0);
    lightningHero.root.lookAt(0, 0, 0);
    poseIdle(lightningHero, slowT, 1);

    iceHero.root.position.set(-9.5, 0, 3.5);
    iceHero.root.rotation.set(0, 0, 0);
    iceHero.root.lookAt(0, 0, 0);
    poseIdle(iceHero, slowT, 2);

    gravityHero.root.position.set(9.5, 0, 3.5);
    gravityHero.root.rotation.set(0, 0, 0);
    gravityHero.root.lookAt(0, 0, 0);
    poseIdle(gravityHero, slowT, 3);

    // Former mockers standing frozen in silence & awe
    crowd.forEach((c) => {
      c.char.root.position.set(Math.cos(c.angle) * (c.radius + 2.5), 0, Math.sin(c.angle) * (c.radius + 2.5));
      c.char.root.lookAt(0, 0, 0);
      poseIdle(c.char, slowT * 0.4, c.phase);
    });

    // Epic 360-degree slow cinematic orbit around Carlos
    const orbit = (t - 55) * 0.14;
    const dist = lerp(9.5, 16.5, smoothstep(58, 76, t));
    const height = lerp(2.8, 6.2, smoothstep(58, 76, t));
    camera.position.set(Math.sin(orbit) * dist, height, Math.cos(orbit) * dist);
    camera.lookAt(0, 2.3, 0);
  }

  // ---- UPDATE PARTICLE SWARM DETERMINISTICALLY ----
  let activeParticles = 22;
  let swarmRadiusScale = 0.08;
  let swarmCenterZ = carlos.root.position.z;
  let swarmSpreadY = 0.12;

  if (t >= 15 && t < 35) {
    activeParticles = 75;
    swarmRadiusScale = 0.14;
    swarmSpreadY = 0.25;
  } else if (t >= 35 && t < 46) {
    activeParticles = 120;
    swarmRadiusScale = 0.18;
    swarmSpreadY = 0.3;
  } else if (t >= 46 && t < 55) {
    const burst = smoothstep(46, 51, t);
    activeParticles = Math.floor(lerp(150, PARTICLE_COUNT, burst));
    swarmRadiusScale = lerp(0.2, 0.95, burst);
    swarmSpreadY = lerp(0.3, 1.0, burst);
    swarmCenterZ = lerp(carlos.root.position.z, -4.0, burst * 0.6);
  } else if (t >= 55) {
    activeParticles = PARTICLE_COUNT;
    swarmRadiusScale = 1.25;
    swarmSpreadY = 1.3;
    swarmCenterZ = 0;
  }

  const timeScale = t >= 55 ? 55 + (t - 55) * 0.35 : t;
  const posAttr = particleGeo.attributes.position;
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    if (i >= activeParticles) {
      posAttr.setXYZ(i, 0, -500, 0);
      continue;
    }
    const p = pSeed[i];
    const ang = p.angle + timeScale * p.speed * 0.7;
    const rad = p.radius * swarmRadiusScale;
    const px = Math.cos(ang) * rad;
    const pz = swarmCenterZ + Math.sin(ang) * rad;
    const py = 2.0 + p.height * swarmSpreadY + Math.sin(timeScale * 2.2 + p.phase) * 0.45;
    posAttr.setXYZ(i, px, Math.max(0.15, py), pz);
  }
  posAttr.needsUpdate = true;

  // ---- UPDATE ACT 4 EXPANDING ENERGY WAVES & GLOWING CORES ----
  const waveVis = smoothstep(55, 57, t);
  waveRings.forEach((w, idx) => {
    if (waveVis <= 0.01) {
      w.visible = false;
      return;
    }
    w.visible = true;
    const loop = ((t - 55 + idx * 1.4) % 5.6) / 5.6;
    const s = 1.2 + loop * 26;
    w.scale.set(s, s, 1);
    w.position.set(0, 0.3 + loop * 1.5, 0);
    w.material.opacity = (1 - loop) * 0.85 * waveVis;
  });

  if (waveVis <= 0.01) {
    coreInstanced.visible = false;
  } else {
    coreInstanced.visible = true;
    const slowT = 55 + (t - 55) * 0.35;
    for (let i = 0; i < CORE_COUNT; i++) {
      const cd = coreData[i];
      const ang = cd.angle + slowT * cd.speed * 0.5;
      const r = cd.radius * waveVis;
      dummy.position.set(
        Math.cos(ang) * r,
        cd.yBase + Math.sin(slowT * 1.5 + i) * 0.6,
        Math.sin(ang) * r
      );
      dummy.rotation.set(slowT + i, slowT * 0.8, 0);
      dummy.scale.setScalar(cd.scale * waveVis);
      dummy.updateMatrix();
      coreInstanced.setMatrixAt(i, dummy.matrix);
    }
    coreInstanced.instanceMatrix.needsUpdate = true;
  }

  renderer.render(scene, camera);
}

// HyperFrames seek listener
window.addEventListener("hf-seek", (e) => {
  renderAt(e.detail.time);
});

// Render initial frame synchronously
renderAt(0);
