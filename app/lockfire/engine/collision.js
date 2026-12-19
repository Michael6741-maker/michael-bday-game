export function aabbFromBox(x, y, z, w, h, d) {
  return {
    minX: x - w / 2,
    maxX: x + w / 2,
    minY: y,
    maxY: y + h,
    minZ: z - d / 2,
    maxZ: z + d / 2,
  };
}

export function resolvePlayer(pos, vel, radius, height, colliders, dt) {
  pos.x += vel.x * dt;
  collideAxis(pos, vel, radius, height, colliders, "x");
  pos.z += vel.z * dt;
  collideAxis(pos, vel, radius, height, colliders, "z");
  pos.y += vel.y * dt;

  let grounded = false;
  if (pos.y <= 0) {
    pos.y = 0;
    vel.y = 0;
    grounded = true;
  }

  for (const c of colliders) {
    if (!overlapsXZ(pos, radius, c)) continue;
    const feet = pos.y;
    const head = pos.y + height;
    if (vel.y <= 0 && feet <= c.maxY && feet >= c.maxY - 0.55 && head > c.maxY) {
      pos.y = c.maxY;
      vel.y = 0;
      grounded = true;
    } else if (head >= c.minY && feet < c.minY && vel.y > 0) {
      pos.y = c.minY - height;
      vel.y = 0;
    } else if (feet < c.maxY && head > c.minY && feet >= c.maxY - 0.55) {
      pos.y = c.maxY;
      vel.y = Math.min(vel.y, 0);
      grounded = true;
    }
  }

  return grounded;
}

function collideAxis(pos, vel, radius, height, colliders, axis) {
  for (const c of colliders) {
    if (pos.y + height <= c.minY + 0.05 || pos.y >= c.maxY - 0.05) continue;
    if (axis === "x") {
      if (pos.z + radius <= c.minZ || pos.z - radius >= c.maxZ) continue;
      if (pos.x + radius > c.minX && pos.x - radius < c.maxX) {
        if (vel.x > 0) pos.x = c.minX - radius;
        else if (vel.x < 0) pos.x = c.maxX + radius;
        else pos.x = pos.x < (c.minX + c.maxX) / 2 ? c.minX - radius : c.maxX + radius;
        vel.x = 0;
      }
    } else {
      if (pos.x + radius <= c.minX || pos.x - radius >= c.maxX) continue;
      if (pos.z + radius > c.minZ && pos.z - radius < c.maxZ) {
        if (vel.z > 0) pos.z = c.minZ - radius;
        else if (vel.z < 0) pos.z = c.maxZ + radius;
        else pos.z = pos.z < (c.minZ + c.maxZ) / 2 ? c.minZ - radius : c.maxZ + radius;
        vel.z = 0;
      }
    }
  }
}

function overlapsXZ(pos, radius, c) {
  return pos.x + radius > c.minX && pos.x - radius < c.maxX && pos.z + radius > c.minZ && pos.z - radius < c.maxZ;
}

export function rayHitsAabb(origin, dir, maxDist, colliders) {
  let best = maxDist;
  for (const c of colliders) {
    const t = slab(origin, dir, c);
    if (t !== null && t < best && t > 0.05) best = t;
  }
  return best;
}

function slab(origin, dir, c) {
  let tmin = 0;
  let tmax = Infinity;
  const axes = [
    ["x", c.minX, c.maxX],
    ["y", c.minY, c.maxY],
    ["z", c.minZ, c.maxZ],
  ];
  for (const [axis, min, max] of axes) {
    const o = origin[axis];
    const d = dir[axis];
    if (Math.abs(d) < 1e-8) {
      if (o < min || o > max) return null;
    } else {
      let t1 = (min - o) / d;
      let t2 = (max - o) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }
  return tmin;
}
