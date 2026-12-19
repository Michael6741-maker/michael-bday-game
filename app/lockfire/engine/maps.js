import * as THREE from "three";
import { aabbFromBox } from "./collision.js";

const mat = (color, extras = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.08, ...extras });

export function buildMap(id, scene) {
  const root = new THREE.Group();
  const colliders = [];
  const hazards = [];
  const ctx = {
    root,
    colliders,
    hazards,
    addBox(x, y, z, w, h, d, color, extras) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extras));
      mesh.position.set(x, y + h / 2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);
      colliders.push(aabbFromBox(x, y, z, w, h, d));
      return mesh;
    },
    addDecor(mesh) {
      root.add(mesh);
      return mesh;
    },
    addCyl(x, y, z, r, h, color, collide = true) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), mat(color));
      mesh.position.set(x, y + h / 2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);
      if (collide) colliders.push(aabbFromBox(x, y, z, r * 1.6, h, r * 1.6));
      return mesh;
    },
  };

  const spec = MAP_BUILDERS[id] || MAP_BUILDERS.arena;
  const info = spec(ctx);
  scene.add(root);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(info.groundSize || 180, info.groundSize || 180),
    mat(info.ground, { roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  if (info.water) {
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(260, 260),
      new THREE.MeshStandardMaterial({ color: info.water, roughness: 0.2, metalness: 0.4, transparent: true, opacity: 0.85 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = info.waterY ?? -1.4;
    root.add(water);
  }

  return {
    root,
    colliders,
    hazards,
    spawn: info.spawn || new THREE.Vector3(0, 0, 18),
    enemySpawns: info.enemySpawns || defaultSpawns(),
    sky: info.sky,
    fog: info.fog,
    fogNear: info.fogNear ?? 30,
    fogFar: info.fogFar ?? 140,
    sun: info.sun ?? 0xfff1d0,
    ambient: info.ambient ?? 0x8899bb,
    hemiSky: info.hemiSky ?? info.sky,
    hemiGround: info.hemiGround ?? info.ground,
  };
}

function defaultSpawns() {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * 22, 0, Math.sin(a) * 22));
  }
  return pts;
}

function tree(ctx, x, z, trunk = 0x5a3a22, leaf = 0x2f7a32, h = 4.2) {
  ctx.addCyl(x, 0, z, 0.28, h, trunk);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), mat(leaf));
  crown.position.set(x, h + 0.6, z);
  ctx.addDecor(crown);
}

function cloud(ctx, x, y, z, s = 3) {
  const g = new THREE.Group();
  for (const [ox, oy, oz, r] of [[0, 0, 0, 1.4], [1.2, 0.2, 0.2, 1.1], [-1.1, 0.1, -0.3, 1]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r * s * 0.45, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }));
    m.position.set(ox * s * 0.4, oy, oz * s * 0.4);
    g.add(m);
  }
  g.position.set(x, y, z);
  ctx.addDecor(g);
}

const MAP_BUILDERS = {
  arena(ctx) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.addBox(Math.cos(a) * 28, 0, Math.sin(a) * 28, 6, 4.5, 2.2, 0xb08958);
    }
    for (const [x, z] of [[-10, -8], [10, -8], [-10, 8], [10, 8], [0, 0]]) {
      ctx.addCyl(x, 0, z, 1.1, 5.5, 0xc2a06a);
    }
    ctx.addBox(0, 0, -16, 8, 1.2, 4, 0x8d6a3e);
    ctx.addBox(-18, 0, 0, 3, 2.2, 10, 0x9a7544);
    ctx.addBox(18, 0, 0, 3, 2.2, 10, 0x9a7544);
    return { ground: 0xc2a36b, sky: 0x87b7e8, fog: 0xc9d7ea, sun: 0xffe2b0, spawn: new THREE.Vector3(0, 0, 16) };
  },

  city(ctx) {
    const colors = [0x6d7688, 0x8a909c, 0x4f5968, 0x9aa3b0, 0x5c6573];
    let n = 0;
    for (let x = -36; x <= 36; x += 12) {
      for (let z = -36; z <= 36; z += 12) {
        if (Math.abs(x) < 8 && Math.abs(z) < 8) continue;
        const h = 6 + ((n * 7) % 14);
        ctx.addBox(x, 0, z, 8, h, 8, colors[n % colors.length]);
        n++;
      }
    }
    ctx.addBox(0, 0, 0, 4, 1.1, 4, 0x3d4450);
    for (let i = -3; i <= 3; i++) {
      ctx.addBox(i * 6, 0, 4, 1.6, 0.7, 3.2, 0x22262e);
    }
    return { ground: 0x3a3f48, sky: 0x8aa0b8, fog: 0x9aabbd, fogFar: 120, spawn: new THREE.Vector3(0, 0, 6) };
  },

  heaven(ctx) {
    const islands = [[0, 0, 16, 1.4], [-18, 2, -8, 10], [16, 3, -12, 11], [8, 1.5, 16, 9], [-14, 4, 14, 8], [0, 6, -22, 12]];
    for (const [x, y, z, s] of islands) {
      ctx.addBox(x, y, z, s, 1.4, s, 0xf4efe2);
      ctx.addCyl(x, y + 1.4, z, 0.35, 4.5, 0xf0d48a, false);
    }
    ctx.addBox(0, 1.4, 0, 3, 0.4, 10, 0xfff6d8);
    ctx.addBox(-9, 2.2, -4, 8, 0.35, 2.2, 0xfff6d8);
    ctx.addBox(8, 3.2, -6, 8, 0.35, 2.2, 0xfff6d8);
    for (let i = 0; i < 10; i++) cloud(ctx, (i - 5) * 8, 10 + (i % 3), -20 + (i % 4) * 8, 4);
    return {
      ground: 0xdfe9ff,
      groundSize: 40,
      sky: 0xb9dcff,
      fog: 0xe8f3ff,
      fogNear: 40,
      fogFar: 180,
      sun: 0xfff4cc,
      ambient: 0xdde7ff,
      spawn: new THREE.Vector3(0, 1.4, 4),
      enemySpawns: [
        new THREE.Vector3(-18, 3.4, -8),
        new THREE.Vector3(16, 4.4, -12),
        new THREE.Vector3(8, 2.9, 16),
        new THREE.Vector3(-14, 5.4, 14),
        new THREE.Vector3(0, 7.4, -22),
      ],
    };
  },

  horizon(ctx) {
    ctx.addBox(0, 0, 0, 36, 1.2, 18, 0x8b9098);
    ctx.addBox(0, 1.2, -6, 10, 2.4, 4, 0x6d7380);
    ctx.addBox(-14, 1.2, 4, 4, 1.6, 4, 0x5c6370);
    ctx.addBox(14, 1.2, 4, 4, 1.6, 4, 0x5c6370);
    const sun = new THREE.Mesh(new THREE.SphereGeometry(8, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffb15a }));
    sun.position.set(0, 10, -70);
    ctx.addDecor(sun);
    return {
      ground: 0x2a4d6e,
      water: 0x1d5f8a,
      waterY: -0.4,
      sky: 0xff8a4a,
      fog: 0xffb07a,
      fogFar: 160,
      sun: 0xffc48a,
      hemiGround: 0x1d4a6e,
      spawn: new THREE.Vector3(0, 1.2, 6),
      enemySpawns: [new THREE.Vector3(-12, 1.2, 0), new THREE.Vector3(12, 1.2, 0), new THREE.Vector3(0, 1.2, -6), new THREE.Vector3(-8, 1.2, 6), new THREE.Vector3(8, 1.2, 6)],
    };
  },

  japan(ctx) {
    ctx.addBox(0, 0, -16, 14, 5, 8, 0x8b2e2e);
    ctx.addBox(0, 5, -16, 16, 0.6, 10, 0x3a2418);
    for (const x of [-6, 6]) {
      ctx.addBox(x, 0, 2, 0.5, 5.5, 0.5, 0xb42323);
    }
    ctx.addBox(0, 5.2, 2, 13, 0.45, 0.7, 0xb42323);
    ctx.addBox(0, 4.4, 2, 11, 0.35, 0.55, 0xb42323);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      tree(ctx, Math.cos(a) * 18, Math.sin(a) * 18, 0x5a3324, 0xf4a6c8, 3.4);
    }
    ctx.addBox(-12, 0, -4, 6, 3, 6, 0xd9c7a2);
    ctx.addBox(12, 0, -4, 6, 3, 6, 0xd9c7a2);
    return { ground: 0x6f8a4e, sky: 0xf2c9d8, fog: 0xf0d5de, sun: 0xffe0ea, spawn: new THREE.Vector3(0, 0, 16) };
  },

  jungle(ctx) {
    for (let i = 0; i < 28; i++) {
      const x = ((i * 17) % 60) - 30;
      const z = ((i * 29) % 60) - 30;
      if (Math.hypot(x, z) < 6) continue;
      tree(ctx, x, z, 0x4a321c, i % 2 ? 0x1f6b2a : 0x2f8a38, 5 + (i % 3));
    }
    ctx.addBox(0, 0, -10, 10, 3.5, 8, 0x6d6a55);
    ctx.addBox(-8, 0, 6, 4, 2.2, 4, 0x5d5a48);
    ctx.addBox(9, 0, 4, 5, 1.6, 3, 0x5d5a48);
    return { ground: 0x2f5a28, sky: 0x7eae78, fog: 0x6f9468, fogNear: 12, fogFar: 70, sun: 0xdde8a8, spawn: new THREE.Vector3(0, 0, 14) };
  },

  tundra(ctx) {
    ctx.addBox(-16, 0, -10, 8, 3, 8, 0xdfeaf2);
    ctx.addBox(14, 0, -12, 10, 2.4, 6, 0xc9dbe8);
    ctx.addBox(0, 0, -20, 7, 4.2, 6, 0x8b5a3a);
    ctx.addBox(0, 4.2, -20, 8, 0.5, 7, 0xe8eef4);
    for (let i = 0; i < 10; i++) ctx.addCyl(-24 + i * 5, 0, 18, 0.7, 1.4 + (i % 3), 0xeaf3fa);
    return { ground: 0xe8f1f7, sky: 0xc5d8ea, fog: 0xdce8f2, fogFar: 110, sun: 0xf2f7ff, ambient: 0xc5d4e6, spawn: new THREE.Vector3(0, 0, 12) };
  },

  desert(ctx) {
    for (let i = 0; i < 8; i++) {
      ctx.addBox(-28 + i * 8, 0, -22, 7, 1.2 + (i % 3), 6, 0xd2b07a);
    }
    ctx.addBox(-12, 0, 4, 8, 4, 3, 0xc49a62);
    ctx.addBox(12, 0, 2, 3, 4, 8, 0xc49a62);
    ctx.addBox(0, 0, -8, 6, 2.5, 6, 0xb88850);
    const oasis = new THREE.Mesh(new THREE.CircleGeometry(4.5, 20), new THREE.MeshStandardMaterial({ color: 0x2f8f9a, roughness: 0.25 }));
    oasis.rotation.x = -Math.PI / 2;
    oasis.position.set(16, 0.05, 16);
    ctx.addDecor(oasis);
    tree(ctx, 14, 14, 0x6a4a28, 0x3d7a32, 3.2);
    tree(ctx, 18, 17, 0x6a4a28, 0x3d7a32, 3.6);
    return { ground: 0xd8b57a, sky: 0x8ec4ea, fog: 0xe6d0a4, sun: 0xffe0a0, spawn: new THREE.Vector3(0, 0, 16) };
  },

  trainstation(ctx) {
    ctx.addBox(0, 0, -22, 70, 8, 2, 0x6d7380);
    ctx.addBox(0, 0, 22, 70, 8, 2, 0x6d7380);
    ctx.addBox(-34, 0, 0, 2, 8, 46, 0x6d7380);
    ctx.addBox(34, 0, 0, 2, 8, 46, 0x6d7380);
    ctx.addBox(0, 7.6, 0, 70, 0.5, 46, 0x4d5562);
    ctx.addBox(0, 0, -8, 60, 1.1, 8, 0x8b9098);
    ctx.addBox(0, 0, 8, 60, 1.1, 8, 0x8b9098);
    ctx.addBox(-10, 0, 0, 18, 3.2, 3.2, 0x2f6f9a);
    ctx.addBox(14, 0, 0, 18, 3.2, 3.2, 0x9a3a2f);
    for (let x = -24; x <= 24; x += 12) ctx.addCyl(x, 0, -16, 0.4, 7.4, 0xcfd5de);
    for (let x = -24; x <= 24; x += 12) ctx.addCyl(x, 0, 16, 0.4, 7.4, 0xcfd5de);
    return {
      ground: 0x4a5160,
      sky: 0x1a1e28,
      fog: 0x2a3140,
      fogNear: 10,
      fogFar: 70,
      sun: 0xdde6ff,
      ambient: 0x667088,
      spawn: new THREE.Vector3(0, 1.1, -8),
      enemySpawns: [new THREE.Vector3(-20, 1.1, -8), new THREE.Vector3(20, 1.1, 8), new THREE.Vector3(0, 0, 0), new THREE.Vector3(-16, 1.1, 8), new THREE.Vector3(18, 0, 0)],
    };
  },

  rooftops(ctx) {
    const roofs = [[-16, 6, -10, 12], [0, 8, -12, 10], [16, 5, -8, 12], [-12, 7, 10, 11], [10, 9, 12, 10], [0, 4, 0, 8]];
    for (const [x, h, z, s] of roofs) {
      ctx.addBox(x, 0, z, s, h, s, 0x4a5362);
      ctx.addBox(x, h, z, s + 0.4, 0.3, s + 0.4, 0x2c333e);
    }
    ctx.addBox(-8, 6.3, 0, 8, 0.3, 2, 0x6a7382);
    ctx.addBox(8, 7.3, 0, 8, 0.3, 2, 0x6a7382);
    return {
      ground: 0x1a1e28,
      sky: 0x0b1020,
      fog: 0x141a2c,
      fogFar: 120,
      sun: 0x9bb6ff,
      ambient: 0x44506a,
      spawn: new THREE.Vector3(0, 4.3, 0),
      enemySpawns: [new THREE.Vector3(-16, 6.3, -10), new THREE.Vector3(0, 8.3, -12), new THREE.Vector3(16, 5.3, -8), new THREE.Vector3(-12, 7.3, 10), new THREE.Vector3(10, 9.3, 12)],
    };
  },

  volcano(ctx) {
    ctx.addBox(0, 0, 0, 10, 1.2, 10, 0x3a2a28);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.addBox(Math.cos(a) * 20, 0, Math.sin(a) * 20, 6, 3 + (i % 3), 5, 0x2a2220);
    }
    const lava = new THREE.Mesh(new THREE.CircleGeometry(8, 24), new THREE.MeshStandardMaterial({ color: 0xff4a12, emissive: 0xff3300, emissiveIntensity: 1.4 }));
    lava.rotation.x = -Math.PI / 2;
    lava.position.y = 0.06;
    ctx.addDecor(lava);
    ctx.hazards.push({ x: 0, z: 0, r: 8, dps: 18 });
    return { ground: 0x2a2220, sky: 0x3a1810, fog: 0x4a2018, fogFar: 90, sun: 0xff7a3a, ambient: 0x884433, spawn: new THREE.Vector3(0, 1.2, 0) };
  },

  canyon(ctx) {
    ctx.addBox(-18, 0, 0, 8, 12, 50, 0xa35332);
    ctx.addBox(18, 0, 0, 8, 12, 50, 0x8d4328);
    ctx.addBox(-8, 0, -16, 6, 3, 6, 0xb5643c);
    ctx.addBox(7, 0, 10, 5, 2.4, 8, 0xb5643c);
    ctx.addBox(0, 0, 0, 4, 1.4, 4, 0x9a4c2c);
    return { ground: 0xc4784a, sky: 0x7eb0d8, fog: 0xd8a07a, spawn: new THREE.Vector3(0, 0, 18) };
  },

  station(ctx) {
    ctx.addBox(0, 0, -16, 28, 6, 2, 0x8a93a3);
    ctx.addBox(0, 0, 16, 28, 6, 2, 0x8a93a3);
    ctx.addBox(-14, 0, 0, 2, 6, 34, 0x8a93a3);
    ctx.addBox(14, 0, 0, 2, 6, 34, 0x8a93a3);
    ctx.addBox(0, 5.6, 0, 28, 0.4, 34, 0x6d7688);
    ctx.addBox(-6, 0, 0, 3, 2.2, 8, 0x3d7cff);
    ctx.addBox(6, 0, 0, 3, 2.2, 8, 0x3d7cff);
    for (let i = 0; i < 40; i++) {
      const star = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      star.position.set((Math.random() - 0.5) * 80, 12 + Math.random() * 20, (Math.random() - 0.5) * 80);
      ctx.addDecor(star);
    }
    return { ground: 0x2a3140, sky: 0x05060c, fog: 0x0c1220, fogFar: 80, sun: 0xaaccff, ambient: 0x556688, spawn: new THREE.Vector3(0, 0, 10) };
  },

  warehouse(ctx) {
    ctx.addBox(0, 0, -20, 40, 8, 1.5, 0x6a6258);
    ctx.addBox(0, 0, 20, 40, 8, 1.5, 0x6a6258);
    ctx.addBox(-20, 0, 0, 1.5, 8, 40, 0x6a6258);
    ctx.addBox(20, 0, 0, 1.5, 8, 40, 0x6a6258);
    for (let x = -12; x <= 12; x += 6) {
      for (let z = -12; z <= 12; z += 6) {
        if (Math.abs(x) < 3 && Math.abs(z) < 3) continue;
        ctx.addBox(x, 0, z, 2.2, 2.2, 2.2, 0xb08948);
        if ((x + z) % 12 === 0) ctx.addBox(x, 2.2, z, 2.2, 2.2, 2.2, 0x8a6a38);
      }
    }
    ctx.addBox(0, 4.5, 0, 16, 0.3, 3, 0x777066);
    return { ground: 0x5a554c, sky: 0x8a9098, fog: 0x9aa0a6, fogFar: 80, spawn: new THREE.Vector3(0, 0, 16) };
  },
};
