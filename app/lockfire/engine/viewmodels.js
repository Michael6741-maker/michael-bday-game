import * as THREE from "three";

const PALETTES = {
  standard: { body: 0x2b313c, metal: 0x8b93a1, accent: 0x3d4656, grip: 0x1a1e26, glow: 0x000000 },
  olive: { body: 0x4a5a38, metal: 0x2a3324, accent: 0x1e2618, grip: 0x1c2218, glow: 0x000000 },
  lightfifty: { body: 0x2c333c, metal: 0x1a1f26, accent: 0x3a4450, grip: 0x171b22, glow: 0x000000 },
  voidvolver: { body: 0x140c1c, metal: 0x5a2d86, accent: 0x2a1040, grip: 0x0b0710, glow: 0xb56bff },
  medkitty: { body: 0xf4f7fb, metal: 0xffffff, accent: 0xe23b4a, grip: 0xf4f7fb, glow: 0x000000 },
  medpuppy: { body: 0xe8c39a, metal: 0xfff4e4, accent: 0x8a5a32, grip: 0xc49262, glow: 0xffd7a8 },
};

const LOOKS = {
  assault: { body: 0xe0a15a, metal: 0x3a4454, accent: 0x242b36, grip: 0xd4924e, glow: 0x000000 },
  burst: { body: 0x2c3340, metal: 0x3a4454, accent: 0x1b212b, grip: 0x232a34, glow: 0x000000 },
  pistol: { body: 0x3d4a5c, metal: 0x2a3342, accent: 0xd5dde6, grip: 0x2c3544, glow: 0x000000 },
  sniper: { body: 0x3f9a3a, metal: 0x2a3140, accent: 0x8b97a6, grip: 0x2f7a32, glow: 0x000000 },
  shotgun: { body: 0x3a424c, metal: 0x2c333c, accent: 0xc44532, grip: 0x2a3140, glow: 0x000000 },
  minigun: { body: 0x243044, metal: 0x4a5568, accent: 0xd4b15a, grip: 0x1c2430, glow: 0x000000 },
  revolver: { body: 0xd5dde6, metal: 0xeef3f8, accent: 0xb7c2ce, grip: 0x1a1e26, glow: 0x000000 },
  paintball: { body: 0x2a3344, metal: 0x3a4658, accent: 0x1c2430, grip: 0x232c3a, glow: 0x000000 },
  rpg: { body: 0x2a3140, metal: 0x3d8a3a, accent: 0xc46a32, grip: 0xc46a32, glow: 0x000000 },
  flamethrower: { body: 0x3a4454, metal: 0x4a5564, accent: 0xa33a32, grip: 0x8d2e2a, glow: 0xff6a22 },
  freeze: { body: 0x7ad7ff, metal: 0xe8f7ff, accent: 0x3aa0e0, grip: 0x5ec8f5, glow: 0x66d4ff },
  bow: { body: 0xc4844a, metal: 0xd5dde6, accent: 0x8eb4d0, grip: 0x8a5a32, glow: 0x000000 },
  crossbow: { body: 0x243044, metal: 0x8b97a8, accent: 0x1a2230, grip: 0x1a1e26, glow: 0x000000 },
  grappler: { body: 0x2a3140, metal: 0x9aa6b4, accent: 0x1c222c, grip: 0x171b22, glow: 0x000000 },
  knife: { body: 0xd5dde6, metal: 0xeef3f8, accent: 0x2a3140, grip: 0x1c222c, glow: 0x000000 },
  katana: { body: 0xe7eef6, metal: 0xf4f7fb, accent: 0x1c222c, grip: 0x1c222c, glow: 0x000000 },
  scythe: { body: 0xc4844a, metal: 0xb7c2ce, accent: 0x8b97a6, grip: 0xc4844a, glow: 0x000000 },
  chainsaw: { body: 0xe08a32, metal: 0x9aa6b4, accent: 0x2a3140, grip: 0x1a1e26, glow: 0x000000 },
  medkit: { body: 0xf2f4f7, metal: 0xffffff, accent: 0xe23b4a, grip: 0xd9dee6, glow: 0x000000 },
  grenade: { body: 0x2f7a34, metal: 0xd4b15a, accent: 0x3a4454, grip: 0x1c2218, glow: 0x000000 },
  smoke: { body: 0x8b97a6, metal: 0xd5dde6, accent: 0x3a4454, grip: 0x2a3140, glow: 0x000000 },
  flashbang: { body: 0x2f7a34, metal: 0xd4b15a, accent: 0x3a4454, grip: 0x245528, glow: 0x000000 },
  molotov: { body: 0x2f6a32, metal: 0xe8eef4, accent: 0xd9dee6, grip: 0x245528, glow: 0x000000 },
  fists: { body: 0xe0b48c, metal: 0x1c222c, accent: 0xc48a68, grip: 0x1c222c, glow: 0x000000 },
};

function mat(color, extras = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.72,
    metalness: 0.08,
    flatShading: true,
    ...extras,
  });
}

function box(w, h, d, color, extras) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extras));
}

function cyl(r, h, color, extras, radial = 8) {
  return new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, radial), mat(color, extras));
}

function cone(r, h, color, extras, radial = 8) {
  return new THREE.Mesh(new THREE.ConeGeometry(r, h, radial), mat(color, extras));
}

function sphere(r, color, extras) {
  return new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat(color, extras));
}

function addScope(group, pal, kind) {
  if (kind === "none") return null;
  const scope = new THREE.Group();
  scope.name = "scope";
  if (kind === "iron") {
    const rear = box(0.046, 0.036, 0.016, pal.metal);
    rear.position.set(0, 0.086, 0.08);
    const notch = box(0.016, 0.018, 0.018, pal.accent);
    notch.position.set(0, 0.1, 0.08);
    const front = box(0.012, 0.04, 0.012, pal.accent);
    front.position.set(0, 0.09, -0.28);
    scope.add(rear, notch, front);
  } else if (kind === "sniper") {
    const tube = cyl(0.034, 0.22, 0x1c222c, {}, 8);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.12, -0.02);
    const lens = cyl(0.036, 0.018, 0x8eb4d8, { emissive: 0x3a6a88, emissiveIntensity: 0.35 }, 8);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.12, 0.1);
    const bell = cyl(0.046, 0.055, 0x171b22, {}, 8);
    bell.rotation.x = Math.PI / 2;
    bell.position.set(0, 0.12, -0.16);
    const mountA = box(0.018, 0.07, 0.02, 0x2a3140);
    mountA.position.set(0, 0.07, 0.04);
    const mountB = box(0.018, 0.07, 0.02, 0x2a3140);
    mountB.position.set(0, 0.07, -0.08);
    scope.add(tube, lens, bell, mountA, mountB);
  } else if (kind === "holo") {
    const left = box(0.016, 0.1, 0.02, pal.metal);
    left.position.set(-0.034, 0.12, -0.02);
    const right = box(0.016, 0.1, 0.02, pal.metal);
    right.position.set(0.034, 0.12, -0.02);
    const top = box(0.084, 0.016, 0.02, pal.metal);
    top.position.set(0, 0.17, -0.02);
    const lens = box(0.05, 0.05, 0.01, 0x111820, { emissive: 0x44ffaa, emissiveIntensity: 0.55 });
    lens.position.set(0, 0.12, -0.01);
    scope.add(left, right, top, lens);
  } else {
    const body = box(0.042, 0.042, kind === "optic" ? 0.12 : 0.07, pal.accent);
    body.position.set(0, 0.095, -0.02);
    const lens = box(0.028, 0.028, 0.012, 0x111820, { emissive: 0xff3333, emissiveIntensity: 0.7 });
    lens.position.set(0, 0.095, 0.02);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff3344 }));
    dot.position.set(0, 0.095, 0.028);
    scope.add(body, lens, dot);
  }
  group.add(scope);
  return scope;
}

function lookFor(weapon, skinId) {
  if (skinId && skinId !== "standard" && PALETTES[skinId]) return PALETTES[skinId];
  return LOOKS[weapon.id] || PALETTES.standard;
}

export function createViewmodel(weapon, skinId) {
  const pal = lookFor(weapon, skinId);
  const g = new THREE.Group();
  g.name = "viewmodel";
  const parts = { mag: null, bolt: null, pump: null, barrel: null, cylinder: null, string: null };

  const add = (mesh, x, y, z, rx = 0, ry = 0, rz = 0) => {
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    g.add(mesh);
    return mesh;
  };

  const mag = (mesh, x, y, z) => {
    parts.mag = add(mesh, x, y, z);
    parts.mag.userData.restY = y;
    return parts.mag;
  };

  switch (weapon.id) {
    case "assault": {
      add(cyl(0.034, 0.46, pal.metal, {}, 8), 0, 0.04, -0.5, Math.PI / 2);
      add(cyl(0.046, 0.03, pal.accent, {}, 8), 0, 0.04, -0.74, Math.PI / 2);
      add(box(0.1, 0.09, 0.28, pal.body), 0, 0.03, -0.2);
      add(box(0.104, 0.028, 0.08, pal.accent), 0, 0.04, -0.28);
      add(box(0.104, 0.028, 0.06, pal.accent), 0, 0.04, -0.16);
      add(box(0.09, 0.08, 0.16, pal.body), 0, 0.02, 0.02);
      add(box(0.08, 0.07, 0.12, pal.accent), 0, 0.0, -0.02);
      mag(box(0.05, 0.18, 0.08, pal.accent), 0, -0.12, -0.02);
      add(box(0.048, 0.14, 0.07, pal.grip), 0, -0.1, 0.12, 0.18);
      add(box(0.07, 0.08, 0.16, pal.body), 0, 0.01, 0.22);
      add(box(0.08, 0.1, 0.035, pal.accent), 0, -0.01, 0.31);
      break;
    }
    case "burst": {
      add(cyl(0.028, 0.28, pal.metal, {}, 8), 0, 0.04, -0.4, Math.PI / 2);
      add(cyl(0.04, 0.04, pal.accent, {}, 8), 0, 0.04, -0.55, Math.PI / 2);
      add(box(0.09, 0.1, 0.26, pal.body), 0, 0.02, -0.16);
      add(box(0.07, 0.04, 0.1, pal.accent), 0.02, 0.02, -0.12);
      add(box(0.1, 0.12, 0.18, pal.body), 0, 0.01, 0.04);
      mag(box(0.046, 0.2, 0.08, pal.accent), 0, -0.13, 0.0, 0.12);
      add(box(0.05, 0.14, 0.07, pal.grip), 0, -0.1, 0.12, 0.16);
      add(box(0.07, 0.09, 0.12, pal.body), 0, 0.0, 0.22);
      break;
    }
    case "paintball": {
      add(cyl(0.028, 0.5, pal.metal, {}, 8), 0, 0.04, -0.42, Math.PI / 2);
      add(cyl(0.04, 0.05, pal.accent, {}, 8), 0, 0.04, -0.68, Math.PI / 2);
      add(box(0.08, 0.09, 0.22, pal.body), 0, 0.01, -0.02);
      add(cyl(0.055, 0.16, pal.accent, {}, 8), 0.01, 0.16, -0.04, 0, 0, Math.PI / 2);
      add(cyl(0.02, 0.08, pal.metal, {}, 6), 0.01, 0.09, -0.02);
      mag(box(0.04, 0.12, 0.06, pal.grip), 0, -0.1, 0.04);
      add(box(0.046, 0.13, 0.06, pal.grip), 0, -0.1, 0.12);
      add(cyl(0.016, 0.14, pal.metal, {}, 6), 0.05, -0.08, 0.02, 0.7);
      add(sphere(0.03, pal.metal), 0.06, -0.16, 0.08);
      break;
    }
    case "pistol": {
      add(box(0.06, 0.055, 0.24, pal.metal), 0, 0.02, -0.04);
      parts.bolt = add(box(0.064, 0.05, 0.22, pal.body), 0, 0.07, -0.05);
      parts.bolt.userData.restZ = -0.05;
      add(box(0.012, 0.036, 0.018, pal.accent), 0.028, 0.07, -0.02);
      add(box(0.012, 0.036, 0.018, pal.accent), 0.028, 0.07, 0.01);
      add(box(0.012, 0.036, 0.018, pal.accent), 0.028, 0.07, 0.04);
      add(cyl(0.02, 0.03, pal.accent, {}, 8), 0, 0.045, -0.17, Math.PI / 2);
      add(box(0.052, 0.15, 0.08, pal.grip), 0, -0.08, 0.06, 0.12);
      mag(box(0.036, 0.1, 0.05, pal.metal), 0, -0.1, 0.06);
      break;
    }
    case "sniper": {
      if (skinId === "lightfifty") {
        add(cyl(0.022, 0.72, pal.metal, {}, 8), 0, 0.04, -0.58, Math.PI / 2);
        add(box(0.07, 0.05, 0.12, pal.body), 0, 0.04, -0.98);
        add(box(0.09, 0.018, 0.05, pal.accent), 0, 0.04, -0.98);
        add(box(0.018, 0.07, 0.05, pal.accent), 0, 0.04, -0.98);
        add(box(0.07, 0.07, 0.36, pal.body), 0, 0.025, -0.28);
        for (let i = 0; i < 5; i++) add(box(0.074, 0.028, 0.028, pal.accent), 0, 0.03, -0.42 + i * 0.06);
        add(box(0.09, 0.1, 0.22, pal.body), 0, 0.0, 0.04);
        parts.bolt = add(box(0.055, 0.022, 0.03, pal.metal), 0.055, 0.05, 0.08);
        parts.bolt.userData.restZ = 0.08;
        mag(box(0.05, 0.15, 0.1, pal.accent), 0, -0.1, -0.02);
        add(box(0.05, 0.13, 0.07, pal.grip), 0, -0.1, 0.12);
        add(box(0.06, 0.08, 0.16, pal.body), 0, -0.01, 0.24);
        add(box(0.014, 0.12, 0.014, pal.metal), -0.028, -0.07, -0.34, 0.3);
        add(box(0.014, 0.12, 0.014, pal.metal), 0.028, -0.07, -0.34, 0.3);
        add(box(0.046, 0.012, 0.026, pal.accent), -0.048, -0.13, -0.37);
        add(box(0.046, 0.012, 0.026, pal.accent), 0.048, -0.13, -0.37);
      } else {
        add(cyl(0.03, 0.7, pal.metal, {}, 8), 0, 0.04, -0.55, Math.PI / 2);
        add(cyl(0.046, 0.07, pal.accent, {}, 8), 0, 0.04, -0.92, Math.PI / 2);
        add(box(0.09, 0.1, 0.36, pal.body), 0, 0.01, -0.08);
        add(box(0.05, 0.03, 0.14, pal.accent), 0.03, 0.03, -0.06);
        parts.bolt = add(box(0.06, 0.022, 0.03, pal.metal), 0.055, 0.05, 0.06);
        parts.bolt.userData.restZ = 0.06;
        mag(box(0.042, 0.11, 0.08, pal.accent), 0, -0.08, -0.02);
        add(box(0.05, 0.13, 0.08, pal.body), 0, -0.1, 0.12);
        add(box(0.07, 0.09, 0.14, pal.body), 0, -0.02, 0.22);
        add(box(0.05, 0.08, 0.04, pal.body), 0, -0.07, 0.16);
      }
      break;
    }
    case "shotgun": {
      add(cyl(0.03, 0.52, pal.metal, {}, 8), 0, 0.055, -0.4, Math.PI / 2);
      add(cyl(0.028, 0.48, pal.body, {}, 8), 0, -0.005, -0.38, Math.PI / 2);
      add(cyl(0.04, 0.03, pal.accent, {}, 8), 0, 0.055, -0.67, Math.PI / 2);
      add(box(0.08, 0.1, 0.18, pal.body), 0, 0.02, 0.02);
      parts.pump = add(box(0.07, 0.05, 0.12, pal.grip), 0, -0.02, -0.18);
      parts.pump.userData.restZ = -0.18;
      add(cyl(0.014, 0.07, 0xc44532, {}, 6), 0.055, 0.05, 0.0, Math.PI / 2);
      add(cyl(0.014, 0.07, 0xe0b15a, {}, 6), 0.055, 0.05, 0.04, Math.PI / 2);
      add(cyl(0.014, 0.07, 0xc44532, {}, 6), 0.055, 0.015, 0.02, Math.PI / 2);
      add(box(0.05, 0.13, 0.07, pal.grip), 0, -0.1, 0.12, 0.15);
      add(box(0.06, 0.08, 0.14, pal.body), 0, 0.0, 0.22);
      break;
    }
    case "minigun": {
      add(box(0.16, 0.15, 0.22, pal.body), 0, 0.0, 0.08);
      add(box(0.1, 0.03, 0.12, pal.metal), 0, 0.11, 0.1);
      add(box(0.02, 0.06, 0.02, pal.metal), -0.04, 0.14, 0.1);
      add(box(0.02, 0.06, 0.02, pal.metal), 0.04, 0.14, 0.1);
      parts.barrel = new THREE.Group();
      for (let ring = 0; ring < 3; ring++) {
        const collar = cyl(0.07, 0.025, pal.body, {}, 6);
        collar.rotation.x = Math.PI / 2;
        collar.position.z = -0.1 - ring * 0.16;
        parts.barrel.add(collar);
      }
      for (let i = 0; i < 6; i++) {
        const b = cyl(0.016, 0.5, pal.metal, {}, 6);
        b.rotation.x = Math.PI / 2;
        const a = (i / 6) * Math.PI * 2;
        b.position.set(Math.cos(a) * 0.042, Math.sin(a) * 0.042, -0.28);
        parts.barrel.add(b);
      }
      g.add(parts.barrel);
      add(box(0.05, 0.14, 0.08, pal.grip), 0, -0.12, 0.12);
      for (let i = 0; i < 8; i++) add(box(0.02, 0.014, 0.014, pal.accent), 0.09, -0.02 - i * 0.018, 0.14);
      break;
    }
    case "revolver": {
      add(cyl(0.022, 0.22, pal.metal, {}, 8), 0, 0.055, -0.24, Math.PI / 2);
      add(cyl(0.028, 0.16, pal.body, {}, 8), 0, 0.02, -0.2, Math.PI / 2);
      parts.cylinder = add(cyl(0.05, 0.08, pal.accent, pal.glow ? { emissive: pal.glow, emissiveIntensity: 0.45 } : {}, 8), 0.01, 0.03, -0.02, 0, 0, Math.PI / 2);
      add(box(0.05, 0.07, 0.12, pal.body), 0, 0.03, 0.08);
      add(box(0.018, 0.03, 0.028, pal.metal), 0, 0.08, 0.1);
      add(box(0.046, 0.16, 0.07, pal.grip), 0, -0.09, 0.1, 0.22);
      break;
    }
    case "rpg": {
      add(cyl(0.038, 0.46, pal.body, {}, 8), 0, 0.03, -0.06, Math.PI / 2);
      add(cyl(0.052, 0.08, pal.body, {}, 8), 0, 0.03, 0.2, Math.PI / 2);
      add(cyl(0.05, 0.06, pal.metal, {}, 8), 0, 0.03, -0.3, Math.PI / 2);
      const warhead = cone(0.085, 0.28, pal.metal, {}, 8);
      warhead.rotation.x = -Math.PI / 2;
      add(warhead, 0, 0.03, -0.46);
      add(box(0.02, 0.08, 0.02, pal.body), 0, 0.11, -0.12);
      add(box(0.02, 0.08, 0.02, pal.body), 0, 0.11, 0.04);
      add(box(0.04, 0.13, 0.05, pal.grip), 0, -0.1, 0.02);
      add(box(0.04, 0.11, 0.05, pal.grip), 0, -0.09, 0.12);
      break;
    }
    case "crossbow": {
      add(box(0.05, 0.06, 0.46, pal.body), 0, 0.0, -0.06);
      add(box(0.08, 0.05, 0.16, pal.accent), 0, 0.02, 0.12);
      add(box(0.42, 0.025, 0.03, pal.metal), 0, 0.04, -0.26);
      add(box(0.06, 0.1, 0.03, pal.accent), -0.2, 0.04, -0.26);
      add(box(0.06, 0.1, 0.03, pal.accent), 0.2, 0.04, -0.26);
      parts.string = add(box(0.36, 0.008, 0.008, 0xdddddd), 0, 0.04, -0.12);
      parts.string.userData.restZ = -0.12;
      add(box(0.04, 0.11, 0.08, pal.grip), 0, -0.08, 0.12);
      add(box(0.05, 0.04, 0.1, pal.body), 0, -0.02, 0.18);
      break;
    }
    case "bow": {
      add(cyl(0.022, 0.16, pal.grip, {}, 7), 0, 0, -0.1);
      add(box(0.026, 0.18, 0.026, pal.body), 0, 0.14, -0.12, -0.25);
      add(box(0.026, 0.18, 0.026, pal.body), 0, -0.14, -0.12, 0.25);
      add(box(0.022, 0.14, 0.022, pal.body), 0, 0.28, -0.16, -0.55);
      add(box(0.022, 0.14, 0.022, pal.body), 0, -0.28, -0.16, 0.55);
      add(box(0.028, 0.028, 0.028, pal.metal), 0, 0.36, -0.2);
      add(box(0.028, 0.028, 0.028, pal.metal), 0, -0.36, -0.2);
      parts.string = add(box(0.008, 0.7, 0.008, 0xeeeeee), 0, 0, -0.02);
      parts.string.userData.restZ = -0.02;
      add(cyl(0.008, 0.34, pal.body, {}, 6), 0, 0.0, -0.22, Math.PI / 2);
      const tip = cone(0.026, 0.07, pal.metal, {}, 4);
      tip.rotation.x = -Math.PI / 2;
      add(tip, 0, 0, -0.42);
      break;
    }
    case "flamethrower": {
      add(cyl(0.02, 0.46, pal.metal, {}, 7), 0, 0.055, -0.3, Math.PI / 2);
      add(cyl(0.016, 0.4, pal.metal, {}, 7), 0.035, -0.005, -0.26, Math.PI / 2);
      add(cyl(0.048, 0.1, 0xa33a32, { emissive: pal.glow, emissiveIntensity: 0.45 }, 7), 0, 0.055, -0.54, Math.PI / 2);
      add(box(0.08, 0.08, 0.14, pal.body), 0, 0.02, 0.04);
      add(cyl(0.042, 0.18, 0x8d2e2a, {}, 7), 0.03, -0.08, 0.0);
      add(box(0.04, 0.12, 0.06, pal.body), 0, -0.08, 0.12);
      break;
    }
    case "freeze": {
      add(cyl(0.05, 0.22, 0xe8f7ff, { emissive: pal.glow, emissiveIntensity: 0.2 }, 6), 0, 0.04, -0.14, Math.PI / 2);
      add(cyl(0.058, 0.03, pal.body, {}, 6), 0, 0.04, -0.08, Math.PI / 2);
      add(cyl(0.058, 0.03, pal.body, {}, 6), 0, 0.04, -0.18, Math.PI / 2);
      add(cyl(0.036, 0.07, pal.accent, {}, 6), 0, 0.04, -0.28, Math.PI / 2);
      add(box(0.08, 0.08, 0.14, pal.body), 0, 0.0, 0.04);
      add(cyl(0.02, 0.05, pal.accent, {}, 7), 0.055, 0.02, 0.06, 0, 0, Math.PI / 2);
      add(box(0.048, 0.16, 0.06, pal.grip), 0, -0.1, 0.06);
      add(box(0.028, 0.12, 0.04, 0x3aa0e0), 0.03, -0.08, 0.0);
      break;
    }
    case "grappler": {
      add(cyl(0.035, 0.22, pal.body, {}, 7), 0, 0.02, -0.04, Math.PI / 2);
      add(cyl(0.05, 0.08, pal.accent, {}, 8), 0, 0.02, 0.1, Math.PI / 2);
      add(box(0.028, 0.18, 0.02, pal.metal), -0.07, 0.06, -0.2, 0, 0, 0.7);
      add(box(0.028, 0.18, 0.02, pal.metal), 0.07, 0.06, -0.2, 0, 0, -0.7);
      add(box(0.028, 0.16, 0.02, pal.metal), 0, 0.12, -0.2, 0.55);
      add(box(0.04, 0.04, 0.04, pal.metal), -0.12, 0.14, -0.2);
      add(box(0.04, 0.04, 0.04, pal.metal), 0.12, 0.14, -0.2);
      add(box(0.04, 0.11, 0.07, pal.grip), 0, -0.08, 0.1);
      break;
    }
    case "fists": {
      add(box(0.09, 0.08, 0.1, 0xe0b48c), -0.1, -0.01, -0.16);
      add(box(0.09, 0.08, 0.1, 0xe0b48c), 0.1, -0.01, -0.16);
      add(box(0.095, 0.09, 0.09, 0x1c222c), -0.1, -0.02, -0.05);
      add(box(0.095, 0.09, 0.09, 0x1c222c), 0.1, -0.02, -0.05);
      add(box(0.07, 0.03, 0.05, 0xe0b48c), -0.1, 0.03, -0.04);
      add(box(0.07, 0.03, 0.05, 0xe0b48c), 0.1, 0.03, -0.04);
      add(box(0.08, 0.025, 0.03, 0xe0b48c), -0.1, -0.02, -0.2);
      add(box(0.08, 0.025, 0.03, 0xe0b48c), 0.1, -0.02, -0.2);
      break;
    }
    case "knife": {
      add(box(0.02, 0.09, 0.28, pal.metal), 0, 0.03, -0.18);
      add(box(0.012, 0.05, 0.1, pal.body), 0, 0.06, -0.34, 0.5);
      add(box(0.05, 0.02, 0.03, pal.accent), 0, 0.0, -0.03);
      add(box(0.032, 0.04, 0.12, pal.grip), 0, -0.005, 0.06);
      add(box(0.034, 0.012, 0.02, pal.accent), 0, 0.01, 0.02);
      add(box(0.034, 0.012, 0.02, pal.accent), 0, 0.01, 0.06);
      add(box(0.034, 0.012, 0.02, pal.accent), 0, 0.01, 0.1);
      break;
    }
    case "katana": {
      add(box(0.014, 0.04, 0.3, pal.metal), 0, 0.02, -0.18, 0.06);
      add(box(0.014, 0.036, 0.28, pal.metal), 0, 0.05, -0.44, 0.16);
      add(box(0.012, 0.024, 0.12, pal.body), 0, 0.08, -0.62, 0.38);
      add(box(0.06, 0.014, 0.06, pal.accent), 0, 0.01, 0.02);
      add(box(0.028, 0.028, 0.16, pal.grip), 0, 0.0, 0.13);
      add(box(0.03, 0.012, 0.02, 0xd5dde6), 0, 0.012, 0.08);
      add(box(0.03, 0.012, 0.02, 0xd5dde6), 0, 0.012, 0.13);
      add(box(0.03, 0.012, 0.02, 0xd5dde6), 0, 0.012, 0.18);
      break;
    }
    case "scythe": {
      add(cyl(0.018, 0.62, pal.body, {}, 7), 0.02, 0.02, -0.08, 0.35, 0, 0.15);
      add(box(0.045, 0.045, 0.05, pal.accent), 0.0, 0.28, -0.2);
      add(box(0.02, 0.08, 0.28, pal.metal), -0.08, 0.26, -0.28, 0.1, 0, 0.7);
      add(box(0.016, 0.05, 0.2, pal.metal), -0.18, 0.16, -0.34, 0.25, 0, 1.05);
      add(box(0.012, 0.03, 0.1, pal.metal), -0.24, 0.06, -0.38, 0.4, 0, 1.3);
      break;
    }
    case "chainsaw": {
      add(box(0.14, 0.12, 0.18, pal.body), 0, 0.0, 0.08);
      add(box(0.08, 0.04, 0.1, pal.accent), 0, 0.07, 0.06);
      add(box(0.12, 0.03, 0.04, pal.grip), 0, 0.1, 0.16);
      add(box(0.03, 0.08, 0.08, pal.grip), 0.08, 0.02, 0.16);
      parts.barrel = add(box(0.028, 0.1, 0.5, pal.metal), 0, 0.03, -0.26);
      for (let i = 0; i < 9; i++) {
        add(box(0.014, 0.024, 0.022, 0x6d7784), 0.02, 0.085, -0.06 - i * 0.05);
        add(box(0.014, 0.024, 0.022, 0x6d7784), -0.02, -0.025, -0.06 - i * 0.05);
      }
      add(box(0.04, 0.1, 0.06, pal.grip), 0, -0.1, 0.1);
      break;
    }
    case "grenade": {
      add(sphere(0.075, 0x2f7a34), 0, -0.02, -0.08);
      add(cyl(0.032, 0.028, 0xd4b15a, {}, 8), 0, 0.055, -0.08);
      add(box(0.055, 0.02, 0.09, 0x3a4454), 0.02, 0.085, -0.03);
      add(box(0.016, 0.09, 0.02, 0x3a4454), 0.05, 0.04, -0.01);
      break;
    }
    case "smoke": {
      add(cyl(0.042, 0.16, 0x8b97a6, {}, 8), 0, -0.02, -0.08);
      add(cyl(0.044, 0.022, 0xd5dde6, {}, 8), 0, 0.02, -0.08);
      add(cyl(0.044, 0.022, 0xd5dde6, {}, 8), 0, -0.07, -0.08);
      add(box(0.05, 0.02, 0.08, 0x3a4454), 0.02, 0.08, -0.03);
      add(box(0.016, 0.08, 0.02, 0x3a4454), 0.05, 0.04, -0.01);
      break;
    }
    case "flashbang": {
      add(cyl(0.04, 0.15, 0x2f7a34, {}, 8), 0, -0.02, -0.08);
      add(box(0.082, 0.03, 0.082, 0xd4b15a), 0, 0.0, -0.08);
      add(box(0.03, 0.03, 0.01, 0x1c3320), 0.03, 0.04, -0.04);
      add(box(0.03, 0.03, 0.01, 0x1c3320), -0.03, -0.04, -0.04);
      add(box(0.05, 0.02, 0.08, 0x3a4454), 0.02, 0.08, -0.03);
      add(box(0.016, 0.08, 0.02, 0x3a4454), 0.05, 0.04, -0.01);
      break;
    }
    case "molotov": {
      add(cyl(0.034, 0.14, 0x2f6a32, {}, 7), 0, -0.03, -0.08);
      add(cyl(0.02, 0.05, 0x245528, {}, 7), 0, 0.06, -0.08);
      add(box(0.05, 0.045, 0.012, 0xe8eef4), 0, -0.02, -0.044);
      add(box(0.018, 0.07, 0.018, 0xd9dee6), 0.015, 0.11, -0.08);
      break;
    }
    case "medkit": {
      if (skinId === "medkitty") {
        add(sphere(0.095, 0xf7f9fc), 0, 0.05, -0.08);
        add(box(0.045, 0.07, 0.03, 0xf7f9fc), -0.055, 0.15, -0.08, 0, 0, 0.35);
        add(box(0.045, 0.07, 0.03, 0xf7f9fc), 0.055, 0.15, -0.08, 0, 0, -0.35);
        add(box(0.022, 0.03, 0.016, 0x1a1e26), -0.032, 0.06, -0.005);
        add(box(0.022, 0.03, 0.016, 0x1a1e26), 0.032, 0.06, -0.005);
        add(box(0.02, 0.014, 0.016, 0x1a1e26), 0, 0.03, 0.0);
        add(box(0.13, 0.03, 0.09, 0xe23b4a), 0, -0.03, -0.08);
        add(box(0.11, 0.1, 0.08, 0xf7f9fc), 0, -0.1, -0.08);
        add(box(0.034, 0.07, 0.02, 0xe23b4a), 0.075, -0.08, -0.03);
        add(box(0.07, 0.022, 0.016, 0xffffff), 0.075, -0.08, -0.018);
        add(box(0.022, 0.07, 0.016, 0xffffff), 0.075, -0.08, -0.018);
        add(box(0.02, 0.09, 0.02, 0xf7f9fc), 0.09, -0.01, -0.12, 0.5);
      } else {
        add(box(0.2, 0.13, 0.11, 0xf4f7fb), 0, -0.02, -0.08);
        add(box(0.1, 0.13, 0.112, 0xe23b4a), 0.05, -0.02, -0.08);
        add(box(0.036, 0.085, 0.02, 0xffffff), 0.05, -0.02, -0.022);
        add(box(0.085, 0.032, 0.02, 0xffffff), 0.05, -0.02, -0.022);
        add(box(0.21, 0.028, 0.12, 0x1c2430), 0, -0.02, -0.08);
        add(box(0.028, 0.028, 0.02, 0x3a6ea8), -0.07, 0.035, -0.022);
        add(box(0.028, 0.028, 0.02, 0x3a6ea8), 0.07, 0.035, -0.022);
        if (skinId === "medpuppy") {
          add(box(0.05, 0.07, 0.025, 0xc49262), -0.09, 0.06, -0.08);
          add(box(0.05, 0.07, 0.025, 0xc49262), 0.09, 0.06, -0.08);
          add(box(0.04, 0.03, 0.03, 0x3a2418), 0, -0.05, -0.02);
        }
      }
      break;
    }
    default:
      add(box(0.08, 0.08, 0.2, pal.body), 0, 0, -0.05);
  }

  if (weapon.id !== "bow") addScope(g, pal, weapon.scope);
  g.userData.parts = parts;
  g.userData.rest = { x: 0.28, y: -0.26, z: -0.5, rx: 0.04, ry: 0.18, rz: 0.02 };
  g.scale.setScalar(1.22);
  return g;
}

export function poseViewmodel(model, state) {
  const rest = model.userData.rest;
  const parts = model.userData.parts;
  let x = rest.x;
  let y = rest.y;
  let z = rest.z;
  let rx = rest.rx;
  let ry = rest.ry;
  let rz = rest.rz;

  if (state.ads > 0.01 && state.scope !== "sniper") {
    x = THREE.MathUtils.lerp(x, 0.0, state.ads);
    y = THREE.MathUtils.lerp(y, -0.16, state.ads);
    z = THREE.MathUtils.lerp(z, -0.36, state.ads);
    ry = THREE.MathUtils.lerp(ry, 0, state.ads);
  }

  if (state.equip > 0) {
    const t = 1 - state.equip;
    const e = 1 - Math.pow(1 - t, 3);
    y -= (1 - e) * 0.45;
    rx += (1 - e) * 0.9;
    rz += (1 - e) * 0.3;
  }

  if (state.shoot > 0) {
    const k = state.shoot;
    z += k * (state.heavy ? 0.12 : 0.06);
    rx -= k * (state.heavy ? 0.22 : 0.1);
    y += k * 0.02;
  }

  if (state.melee > 0) {
    const s = Math.sin((1 - state.melee) * Math.PI);
    rx -= s * 0.8;
    ry += s * 0.6;
    x += s * 0.1;
  }

  if (state.reload > 0) {
    const t = 1 - state.reload;
    const dip = Math.sin(Math.min(1, t * 1.15) * Math.PI);
    rx += dip * 0.55;
    rz += dip * 0.45;
    y -= dip * 0.12;
    x += dip * 0.06;
    if (parts.mag) {
      const restY = parts.mag.userData.restY ?? -0.1;
      parts.mag.position.y = restY - (t < 0.45 ? t * 0.5 : (1 - t) * 0.4);
      parts.mag.visible = t < 0.35 || t > 0.55;
    }
    if (parts.bolt) {
      const restZ = parts.bolt.userData.restZ ?? parts.bolt.position.z;
      parts.bolt.position.z = restZ + (t > 0.7 ? (t - 0.7) * 0.2 : 0);
    }
    if (parts.pump) {
      const restZ = parts.pump.userData.restZ ?? -0.2;
      parts.pump.position.z = restZ + Math.sin(t * Math.PI) * 0.08;
    }
    if (parts.cylinder) parts.cylinder.rotation.z = t * Math.PI * 2;
  } else if (parts.mag) {
    parts.mag.visible = true;
    parts.mag.position.y = parts.mag.userData.restY ?? -0.1;
  }

  if (state.charge > 0 && parts.string) {
    const restZ = parts.string.userData.restZ ?? parts.string.position.z;
    parts.string.position.z = restZ + state.charge * 0.08;
  }

  if (parts.barrel && state.spin) {
    parts.barrel.rotation.z += state.spin;
  }

  model.position.set(x, y, z);
  model.rotation.set(rx, ry, rz);
  model.visible = !(state.ads > 0.55 && state.scope !== "none");
}
