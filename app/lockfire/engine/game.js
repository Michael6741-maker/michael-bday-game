import * as THREE from "three";
import { WEAPONS, SKINS, MAPS, weaponById } from "./data.js";
import { AudioBus } from "./audio.js";
import { resolvePlayer, rayHitsAabb } from "./collision.js";
import { buildMap } from "./maps.js";
import { createViewmodel, poseViewmodel } from "./viewmodels.js";

const MAX_HEALTH = 100;
const EYE = 1.62;
const RADIUS = 0.38;

export function startApp(net) {
  const canvas = document.getElementById("game");
  if (!(canvas instanceof HTMLCanvasElement)) return () => {};
  const ac = new AbortController();
  const { signal } = ac;
  let raf = 0;
  let disposed = false;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, 400);
  camera.rotation.order = "YXZ";
  scene.add(camera);

  const hemi = new THREE.HemisphereLight(0xbcd4ff, 0x445033, 0.85);
  const sun = new THREE.DirectionalLight(0xfff1d0, 1.15);
  sun.position.set(30, 50, 18);
  sun.castShadow = true;
  scene.add(hemi, sun);

  const audio = new AudioBus();
  const ui = bindUi();
  const state = createState();

  fillMenus(ui, state);
  showMenu();

  ui.deploy.onclick = () => deploy("solo");
  ui.hostFight.onclick = () => hostFight();
  ui.resume.onclick = () => lockMouse();
  ui.quit.onclick = () => {
    document.exitPointerLock();
    stopMatch();
    showMenu();
  };
  setupFightLobby();
  ui.sens.oninput = () => (state.sens = Number(ui.sens.value));
  ui.vol.oninput = () => audio.setVolume(Number(ui.vol.value));

  window.addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  }, { signal });

  document.addEventListener("pointerlockchange", () => {
    state.locked = document.pointerLockElement === canvas;
    const wheelOpen = !ui.wheel.classList.contains("hidden");
    state.paused = state.playing && !state.locked && !wheelOpen;
    ui.lockBanner.classList.toggle("hidden", state.locked || !state.playing || wheelOpen);
    ui.pause.classList.toggle("hidden", state.locked || !state.playing || wheelOpen);
    if (state.locked) ui.wheel.classList.add("hidden");
  }, { signal });

  canvas.addEventListener("click", () => {
    if (state.playing && !state.locked) lockMouse();
  }, { signal });

  document.addEventListener("mousemove", (e) => {
    if (!state.locked || state.paused) return;
    const adsMul = 1 - state.ads * 0.45;
    state.yaw -= e.movementX * 0.0022 * state.sens * adsMul;
    state.pitch -= e.movementY * 0.0022 * state.sens * adsMul;
    state.pitch = Math.max(-1.45, Math.min(1.45, state.pitch));
  }, { signal });

  const onMouseDown = (e) => {
    if (!state.playing || state.paused) return;
    if (e.button === 0) state.firing = true;
    if (e.button === 2) {
      e.preventDefault();
      state.adsHeld = true;
    }
  };
  const onMouseUp = (e) => {
    if (e.button === 0) {
      if (state.charging) releaseCharge();
      state.firing = false;
    }
    if (e.button === 2) state.adsHeld = false;
  };
  canvas.addEventListener("mousedown", onMouseDown, { signal });
  document.addEventListener("mousedown", onMouseDown, { signal });
  document.addEventListener("mouseup", onMouseUp, { signal });
  document.addEventListener("contextmenu", (e) => e.preventDefault(), { signal });

  document.addEventListener("keydown", (e) => {
    state.keys.add(e.code);
    if (!state.playing) return;
    if (e.code === "Space") {
      e.preventDefault();
      state.jumpQueued = true;
    }
    if (e.code === "KeyC") state.slideQueued = true;
    if (e.code === "KeyR") tryReload();
    if (e.code === "KeyF") punch();
    if (e.code === "KeyB" || e.code === "Tab") {
      e.preventDefault();
      toggleWheel();
    }
    if (e.code.startsWith("Digit")) {
      const slot = e.code.replace("Digit", "");
      const w = WEAPONS.find((x) => x.slot === slot);
      if (w) equip(w.id);
    }
    if (e.code === "KeyQ") cycle(-1);
    if (e.code === "KeyE") cycle(1);
  }, { signal });
  document.addEventListener("keyup", (e) => state.keys.delete(e.code), { signal });
  document.addEventListener("wheel", (e) => {
    if (!state.playing || !state.locked) return;
    cycle(e.deltaY > 0 ? 1 : -1);
  }, { signal });

  let last = performance.now();
  function frame(now) {
    if (disposed) return;
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    if (state.playing && !state.paused) update(dt);
    else if (state.playing && state.mode === "pvp") syncFight(dt);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  function createState() {
    return {
      playing: false,
      paused: false,
      locked: false,
      sens: 1,
      yaw: 0,
      pitch: 0,
      pos: new THREE.Vector3(0, 0, 16),
      vel: new THREE.Vector3(),
      grounded: true,
      jumpQueued: false,
      slideQueued: false,
      jumpsLeft: 0,
      sliding: false,
      slideT: 0,
      slideDir: new THREE.Vector3(),
      fistCd: 0,
      health: MAX_HEALTH,
      keys: new Set(),
      firing: false,
      adsHeld: false,
      ads: 0,
      charging: false,
      charge: 0,
      mapId: "arena",
      weaponId: "assault",
      skins: Object.fromEntries(WEAPONS.map((w) => [w.id, "standard"])),
      ammo: {},
      reserve: {},
      cooldown: 0,
      reloadT: 0,
      equipT: 0,
      shootT: 0,
      meleeT: 0,
      spin: 0,
      spinup: 0,
      burstLeft: 0,
      map: null,
      enemies: [],
      projectiles: [],
      effects: [],
      viewmodel: null,
      wave: 1,
      score: 0,
      spawnTimer: 0,
      flash: 0,
      hurt: 0,
      frozen: 0,
      hook: null,
      mode: "solo",
      roomId: null,
      username: readUsername(),
      isHost: false,
      spawnSlot: 0,
      remotes: [],
      dead: false,
      respawnT: 0,
      syncT: 0,
      beatT: 0,
      seenEvents: new Set(),
      pendingHits: new Map(),
      pendingHitAt: new Map(),
      stopFight: null,
    };
  }

  function readUsername() {
    try {
      const user = JSON.parse(localStorage.getItem("platform_drop_current_user") || "null");
      return user && user.username ? String(user.username) : "Player";
    } catch {
      return "Player";
    }
  }

  function fillMenus(ui, state) {
    ui.mapSelect.innerHTML = MAPS.map((m) => `<option value="${m.id}">${m.name}</option>`).join("");
    ui.weaponSelect.innerHTML = WEAPONS.map((w) => `<option value="${w.id}">${w.name}</option>`).join("");
    ui.mapSelect.onchange = () => (state.mapId = ui.mapSelect.value);
    ui.weaponSelect.onchange = () => {
      state.weaponId = ui.weaponSelect.value;
      renderSkins();
    };
    ui.wheelGrid.innerHTML = WEAPONS.map(
      (w) => `<button class="wheel-item" data-id="${w.id}"><strong>${w.name}</strong><small>${w.cat}</small></button>`
    ).join("");
    ui.wheelGrid.querySelectorAll(".wheel-item").forEach((btn) => {
      btn.onclick = () => {
        equip(btn.dataset.id);
        ui.wheel.classList.add("hidden");
        lockMouse();
      };
    });
    renderSkins();
  }

  function renderSkins() {
    const skins = SKINS[state.weaponId] || [{ id: "standard", name: "Standard" }];
    ui.skinRow.innerHTML = skins
      .map((s) => `<button class="skin-chip ${state.skins[state.weaponId] === s.id ? "active" : ""}" data-id="${s.id}">${s.name}</button>`)
      .join("");
    ui.skinRow.querySelectorAll(".skin-chip").forEach((btn) => {
      btn.onclick = () => {
        state.skins[state.weaponId] = btn.dataset.id;
        renderSkins();
      };
    });
  }

  function showMenu() {
    ui.menu.classList.remove("hidden");
    ui.hud.classList.add("hidden");
    ui.pause.classList.add("hidden");
    ui.wheel.classList.add("hidden");
    ui.scope.classList.add("hidden");
    ui.optic.classList.add("hidden");
    ui.iron.classList.add("hidden");
    ui.ads.classList.add("hidden");
    ui.hud.classList.remove("scoped");
  }

  function deploy(mode, fight) {
    audio.ensure();
    startMatch(mode, fight);
    ui.menu.classList.add("hidden");
    ui.hud.classList.remove("hidden");
    lockMouse();
  }

  function setFightStatus(text) {
    if (ui.fightStatus) ui.fightStatus.textContent = text || "";
  }

  function setupFightLobby() {
    if (!net || !ui.fightList) {
      setFightStatus("Fights need the site connection.");
      return;
    }
    net.watchOpenFights((rooms) => {
      ui.fightList.innerHTML = "";
      if (!rooms.length) {
        ui.fightList.innerHTML = `<p class="hint">No open fights yet. Host one and another account can join.</p>`;
        return;
      }
      for (const room of rooms) {
        const row = document.createElement("div");
        row.className = "fight-row";
        const label = document.createElement("span");
        label.textContent = `${room.host} · ${room.mapId}`;
        const join = document.createElement("button");
        join.type = "button";
        join.textContent = room.host === state.username ? "Rejoin" : "Join";
        join.onclick = () => joinFight(room.id);
        row.append(label, join);
        ui.fightList.append(row);
      }
    }, (message) => setFightStatus(message));
  }

  async function hostFight() {
    if (!net) {
      setFightStatus("Fights need the site connection.");
      return;
    }
    setFightStatus("Opening fight...");
    try {
      state.username = readUsername();
      const roomId = await net.hostFight(state.username, state.mapId);
      deploy("pvp", { roomId, mapId: state.mapId, slot: 0, host: true });
      setFightStatus("");
    } catch (err) {
      setFightStatus(err instanceof Error ? err.message : "Could not host a fight.");
    }
  }

  async function joinFight(roomId) {
    if (!net) return;
    setFightStatus("Joining fight...");
    try {
      state.username = readUsername();
      const fight = await net.joinFight(roomId, state.username);
      state.mapId = fight.mapId;
      deploy("pvp", { roomId, mapId: fight.mapId, slot: fight.slot, host: fight.host === state.username });
      setFightStatus("");
    } catch (err) {
      setFightStatus(err instanceof Error ? err.message : "Could not join that fight.");
    }
  }

  function lockMouse() {
    canvas.requestPointerLock();
  }

  function startMatch(mode = "solo", fight = null) {
    stopMatch();
    state.playing = true;
    state.paused = false;
    state.mode = mode;
    state.dead = false;
    state.respawnT = 0;
    state.health = MAX_HEALTH;
    state.jumpQueued = false;
    state.slideQueued = false;
    state.jumpsLeft = 0;
    state.sliding = false;
    state.slideT = 0;
    state.fistCd = 0;
    state.wave = 1;
    state.score = 0;
    state.yaw = 0;
    state.pitch = 0;
    state.vel.set(0, 0, 0);
    state.ammo = {};
    state.reserve = {};
    for (const w of WEAPONS) {
      state.ammo[w.id] = w.mag;
      state.reserve[w.id] = w.reserve;
    }
    if (fight) {
      state.mapId = fight.mapId || state.mapId;
      state.roomId = fight.roomId;
      state.spawnSlot = fight.slot || 0;
      state.isHost = !!fight.host;
    } else {
      state.roomId = null;
      state.spawnSlot = 0;
      state.isHost = false;
    }
    state.map = buildMap(state.mapId, scene);
    scene.background = new THREE.Color(state.map.sky);
    scene.fog = new THREE.Fog(state.map.fog, state.map.fogNear, state.map.fogFar);
    hemi.color.set(state.map.hemiSky);
    hemi.groundColor.set(state.map.hemiGround);
    sun.color.set(state.map.sun);
    placeSpawn();
    if (state.mode === "pvp") {
      ui.waveLabel.textContent = "Fight";
      beginFight();
    } else {
      spawnWave();
    }
    equip(state.weaponId);
    ui.mapName.textContent = MAPS.find((m) => m.id === state.mapId)?.name || "Arena";
    updateFightersHud();
  }

  function placeSpawn() {
    const base = state.map.spawn.clone();
    if (state.mode === "pvp" && state.spawnSlot > 0) {
      base.x += (state.spawnSlot - 1) * 1.8;
      base.z -= 8;
    }
    state.pos.copy(base);
    state.yaw = state.mode === "pvp" && state.spawnSlot > 0 ? Math.PI : 0;
    state.pitch = 0;
  }

  function stopMatch() {
    state.playing = false;
    endFight();
    if (state.map) {
      scene.remove(state.map.root);
      state.map = null;
    }
    for (const e of state.enemies) scene.remove(e.group);
    state.enemies = [];
    for (const p of state.projectiles) scene.remove(p.mesh);
    state.projectiles = [];
    for (const fx of state.effects) scene.remove(fx.mesh);
    state.effects = [];
    if (state.viewmodel) {
      camera.remove(state.viewmodel);
      state.viewmodel = null;
    }
  }

  function spawnWave() {
    const count = 3 + state.wave;
    for (let i = 0; i < count; i++) spawnEnemy();
    ui.waveLabel.textContent = `Wave ${state.wave}`;
  }

  function spawnEnemy() {
    const spots = state.map.enemySpawns;
    const p = spots[Math.floor(Math.random() * spots.length)].clone();
    p.x += (Math.random() - 0.5) * 3;
    p.z += (Math.random() - 0.5) * 3;
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.9, 4, 8), new THREE.MeshStandardMaterial({ color: 0xb4453a }));
    body.position.y = 1.0;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0xe0b089 }));
    head.position.y = 1.7;
    group.add(body, head);
    group.position.copy(p);
    scene.add(group);
    state.enemies.push({
      group,
      body,
      head,
      health: MAX_HEALTH,
      cooldown: 1 + Math.random(),
      frozen: 0,
      stunned: 0,
      burn: 0,
      alive: true,
    });
  }

  function currentWeapon() {
    return weaponById(state.weaponId);
  }

  function equip(id) {
    const w = weaponById(id);
    state.weaponId = w.id;
    state.reloadT = 0;
    state.equipT = 1;
    state.charging = false;
    state.charge = 0;
    state.burstLeft = 0;
    if (state.viewmodel) camera.remove(state.viewmodel);
    state.viewmodel = createViewmodel(w, state.skins[w.id] || "standard");
    camera.add(state.viewmodel);
    audio.equip();
    updateHud();
    ui.wheelGrid.querySelectorAll(".wheel-item").forEach((el) => el.classList.toggle("active", el.dataset.id === w.id));
  }

  function cycle(dir) {
    const i = WEAPONS.findIndex((w) => w.id === state.weaponId);
    const next = WEAPONS[(i + dir + WEAPONS.length) % WEAPONS.length];
    equip(next.id);
  }

  function toggleWheel() {
    const opening = ui.wheel.classList.contains("hidden");
    ui.wheel.classList.toggle("hidden", !opening);
    if (opening) {
      document.exitPointerLock();
      state.paused = false;
      ui.pause.classList.add("hidden");
    } else if (!state.locked) {
      state.paused = true;
      ui.pause.classList.remove("hidden");
    }
  }

  function tryReload() {
    const w = currentWeapon();
    if (w.infinite || w.mag === 0 || state.reloadT > 0 || state.equipT > 0) return;
    if (state.ammo[w.id] >= w.mag || state.reserve[w.id] <= 0) return;
    state.reloadT = 1;
    audio.reload();
    ui.reloadBanner.classList.remove("hidden");
  }

  function finishReload() {
    const w = currentWeapon();
    const need = w.mag - state.ammo[w.id];
    const take = Math.min(need, state.reserve[w.id]);
    state.ammo[w.id] += take;
    state.reserve[w.id] -= take;
    ui.reloadBanner.classList.add("hidden");
    updateHud();
  }

  function update(dt) {
    const w = currentWeapon();
    if (state.dead) {
      state.respawnT -= dt;
      if (state.respawnT <= 0) respawnFighter();
    } else {
      movePlayer(dt);
    }
    updateTimers(dt, w);
    updateAds(dt, w);
    if (state.firing && !state.dead) tryFire(w);
    updateProjectiles(dt);
    updateEffects(dt);
    if (state.mode !== "pvp") updateEnemies(dt);
    updateRemotes(dt);
    updateHazards(dt);
    if (state.hook) updateHook(dt);
    syncFight(dt);
    camera.position.set(state.pos.x, state.pos.y + (isLow() ? 1.12 : EYE), state.pos.z);
    camera.rotation.y = state.yaw;
    camera.rotation.x = state.pitch;
    if (state.viewmodel) {
      poseViewmodel(state.viewmodel, {
        ads: state.ads,
        scope: w.scope,
        equip: state.equipT,
        shoot: state.shootT,
        reload: state.reloadT,
        melee: state.meleeT,
        charge: state.charge,
        spin: state.spin,
        heavy: w.recoil > 0.04,
      });
    }
    updateHud();
    ui.flash.style.opacity = String(state.flash);
    ui.hurt.style.opacity = String(state.hurt);
    ui.freeze.style.opacity = String(Math.min(0.5, state.frozen));
    if (state.mode !== "pvp" && state.enemies.every((e) => !e.alive) && state.spawnTimer <= 0) {
      state.spawnTimer = 2.2;
    }
    if (state.mode !== "pvp" && state.spawnTimer > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        state.wave += 1;
        spawnWave();
      }
    }
  }

  function updateTimers(dt, w) {
    state.cooldown = Math.max(0, state.cooldown - dt);
    state.fistCd = Math.max(0, state.fistCd - dt);
    state.equipT = Math.max(0, state.equipT - dt / 0.38);
    state.shootT = Math.max(0, state.shootT - dt * 8);
    state.meleeT = Math.max(0, state.meleeT - dt * 4);
    state.flash = Math.max(0, state.flash - dt * 0.7);
    state.hurt = Math.max(0, state.hurt - dt * 1.6);
    state.frozen = Math.max(0, state.frozen - dt * 0.4);
    if (state.reloadT > 0) {
      state.reloadT = Math.max(0, state.reloadT - dt / Math.max(0.2, w.reload));
      if (state.reloadT === 0) finishReload();
    }
    if (w.fire === "charge" && state.firing && state.reloadT <= 0 && state.equipT <= 0) {
      state.charging = true;
      state.charge = Math.min(1, state.charge + dt * 1.3);
    }
    if (w.spinup) {
      state.spinup = state.firing ? Math.min(1, state.spinup + dt / w.spinup) : Math.max(0, state.spinup - dt * 1.5);
      state.spin = state.spinup * 0.8;
    } else if (w.id === "chainsaw" && state.firing) {
      state.spin = 0.6;
    } else {
      state.spin = 0;
    }
    if (state.burstLeft > 0 && state.cooldown <= 0 && state.reloadT <= 0) fireHitscan(w);
  }

  function updateAds(dt, w) {
    const canScope = w.scope !== "none" && w.zoom > 1;
    const want = state.adsHeld && canScope && state.reloadT <= 0 && state.equipT <= 0 ? 1 : 0;
    state.ads += (want - state.ads) * Math.min(1, dt * 14);
    const targetFov = 75 / (1 + (Math.max(1, w.zoom) - 1) * state.ads);
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 12);
    camera.updateProjectionMatrix();
    const scoped = state.ads > 0.7;
    const sniper = w.scope === "sniper" && scoped;
    const optic = scoped && (w.scope === "reddot" || w.scope === "holo" || w.scope === "optic");
    const iron = scoped && w.scope === "iron";
    ui.scope.classList.toggle("hidden", !sniper);
    ui.optic.classList.toggle("hidden", !optic);
    ui.iron.classList.toggle("hidden", !iron);
    ui.ads.classList.toggle("hidden", !optic);
    ui.crosshair.classList.toggle("hidden", scoped);
    ui.hud.classList.toggle("scoped", scoped);
  }

  function isMoving() {
    return state.keys.has("KeyW") || state.keys.has("KeyA") || state.keys.has("KeyS") || state.keys.has("KeyD");
  }

  function isLow() {
    return state.sliding || (state.keys.has("KeyC") && !isMoving());
  }

  function movePlayer(dt) {
    const crouch = state.keys.has("KeyC") && !isMoving() && !state.sliding;
    const sprint = state.keys.has("ShiftLeft") && !crouch && !state.sliding;
    const speed = (crouch ? 3.2 : sprint ? 8.4 : 5.6) * (state.frozen > 0.2 ? 0.45 : 1);
    const f = new THREE.Vector3(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
    const r = new THREE.Vector3(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
    const wish = new THREE.Vector3();
    if (state.keys.has("KeyW")) wish.add(f);
    if (state.keys.has("KeyS")) wish.sub(f);
    if (state.keys.has("KeyD")) wish.add(r);
    if (state.keys.has("KeyA")) wish.sub(r);
    if (wish.lengthSq() > 0) wish.normalize();

    if (state.slideQueued && isMoving() && state.grounded && !state.sliding) {
      state.sliding = true;
      state.slideT = 0.72;
      state.slideDir.copy(wish.lengthSq() > 0 ? wish : f);
    }
    state.slideQueued = false;
    if (state.sliding) {
      state.slideT -= dt;
      const slideSpeed = 11.5 * Math.max(0.25, state.slideT / 0.72);
      state.vel.x = state.slideDir.x * slideSpeed;
      state.vel.z = state.slideDir.z * slideSpeed;
      if (state.slideT <= 0 || !state.grounded) state.sliding = false;
    } else {
      if (wish.lengthSq() > 0) wish.multiplyScalar(speed);
      state.vel.x = wish.x;
      state.vel.z = wish.z;
    }

    state.vel.y -= 22 * dt;
    if (state.jumpQueued) {
      const fists = currentWeapon().id === "fists";
      if (state.grounded) {
        state.vel.y = 7.4;
        state.grounded = false;
        state.sliding = false;
        state.jumpsLeft = fists ? 1 : 0;
      } else if (fists && state.jumpsLeft > 0) {
        state.vel.y = 7.4;
        state.jumpsLeft -= 1;
      }
      state.jumpQueued = false;
    }
    state.grounded = resolvePlayer(state.pos, state.vel, RADIUS, isLow() ? 1.15 : 1.75, state.map.colliders, dt);
    if (state.grounded) state.jumpsLeft = currentWeapon().id === "fists" ? 1 : 0;
    const limit = 70;
    state.pos.x = Math.max(-limit, Math.min(limit, state.pos.x));
    state.pos.z = Math.max(-limit, Math.min(limit, state.pos.z));
  }

  function punch() {
    if (!state.playing || state.paused || state.dead || state.fistCd > 0) return;
    const fists = weaponById("fists");
    state.fistCd = 60 / fists.rpm;
    state.meleeT = 1;
    state.shootT = 0.7;
    audio.shoot("melee");
    const hit = hitTarget(camera.position.clone(), aimDir(0), fists.range);
    if (hit) {
      damageTarget(hit, fists.dmg);
      markHit();
    }
  }

  function tryFire(w) {
    if (state.equipT > 0 || state.reloadT > 0 || state.cooldown > 0) return;
    if (w.fire === "charge") return;
    if (w.spinup && state.spinup < 1) return;
    if (!w.infinite && w.mag > 0 && state.ammo[w.id] <= 0) {
      tryReload();
      return;
    }
    if (w.fire === "burst") {
      state.burstLeft = w.burst;
      fireHitscan(w);
      return;
    }
    if (w.fire === "auto" || w.fire === "semi" || w.fire === "flame" || w.fire === "beam" || w.fire === "saw") {
      if (w.fire === "flame") fireFlame();
      else if (w.fire === "beam") fireFreeze();
      else if (w.fire === "saw") fireMelee(w);
      else if (w.projectile) fireProjectile(w);
      else fireHitscan(w);
      if (w.fire === "semi") state.firing = false;
    } else if (w.fire === "melee") {
      fireMelee(w);
      state.firing = false;
    } else if (w.fire === "throw" || w.fire === "hook") {
      fireProjectile(w);
      state.firing = false;
    } else if (w.fire === "heal") {
      useMedkit(w);
      state.firing = false;
    }
  }

  function consume(w) {
    if (!w.infinite && w.mag > 0) {
      state.ammo[w.id] = Math.max(0, state.ammo[w.id] - 1);
      if (state.ammo[w.id] <= 0) tryReload();
    }
  }

  function fireHitscan(w) {
    consume(w);
    state.cooldown = 60 / w.rpm;
    state.shootT = 1;
    if (state.burstLeft > 0) state.burstLeft -= 1;
    audio.shoot(w.anim);
    const pellets = w.pellets || 1;
    const spread = THREE.MathUtils.lerp(w.spread, w.adsSpread, state.ads);
    let hitAny = false;
    for (let i = 0; i < pellets; i++) {
      const dir = aimDir(spread);
      const origin = camera.position.clone();
      const wall = rayHitsAabb(origin, dir, w.range, state.map.colliders);
      const hit = hitTarget(origin, dir, Math.min(w.range, wall));
      if (hit) {
        hitAny = true;
        damageTarget(hit, w.dmg * (hit.head ? 1.6 : 1));
        if (w.id === "paintball" && hit.enemy) hit.enemy.body.material.color.setHSL(Math.random(), 0.8, 0.55);
      } else {
        spawnImpact(origin.clone().addScaledVector(dir, Math.min(w.range, wall)));
      }
    }
    if (hitAny) markHit();
    state.pitch += w.recoil * (state.ads > 0.5 ? 0.55 : 1);
  }

  function fireProjectile(w) {
    consume(w);
    state.cooldown = 60 / w.rpm;
    state.shootT = 1;
    audio.shoot(w.anim);
    const dir = aimDir(w.spread);
    const mesh = makeProjectileMesh(w.projectile);
    mesh.position.copy(camera.position).addScaledVector(dir, 0.6);
    scene.add(mesh);
    const speed = w.projectile === "rocket" ? 28 : w.projectile === "arrow" || w.projectile === "bolt" ? 42 : w.projectile === "hook" ? 36 : w.projectile === "paintball" ? 38 : 16;
    state.projectiles.push({
      mesh,
      vel: dir.multiplyScalar(speed).add(new THREE.Vector3(0, w.projectile === "arrow" ? 1.2 : 2.2, 0)),
      type: w.projectile,
      life: 4,
      dmg: w.dmg,
      gravity: w.projectile === "rocket" || w.projectile === "paintball" || w.projectile === "bolt" ? 2 : 14,
    });
  }

  function releaseCharge() {
    const w = currentWeapon();
    if (w.fire !== "charge") return;
    state.charging = false;
    if (state.ammo[w.id] <= 0) {
      tryReload();
      state.charge = 0;
      return;
    }
    const power = Math.max(0.25, state.charge);
    consume(w);
    state.cooldown = 0.4;
    state.shootT = 1;
    audio.shoot("rifle");
    const dir = aimDir(w.adsSpread);
    const mesh = makeProjectileMesh("arrow");
    mesh.position.copy(camera.position).addScaledVector(dir, 0.6);
    scene.add(mesh);
    state.projectiles.push({ mesh, vel: dir.multiplyScalar(18 + power * 36), type: "arrow", life: 4, dmg: w.dmg * power, gravity: 10 });
    state.charge = 0;
  }

  function fireMelee(w) {
    state.cooldown = 60 / w.rpm;
    state.meleeT = 1;
    state.shootT = 0.6;
    audio.shoot(w.anim);
    const origin = camera.position.clone();
    const dir = aimDir(0);
    const hit = hitTarget(origin, dir, w.range);
    if (hit) {
      damageTarget(hit, w.dmg);
      markHit();
    }
  }

  function fireFlame() {
    const w = currentWeapon();
    consume(w);
    state.cooldown = 60 / w.rpm;
    state.shootT = 0.4;
    audio.shoot("flame");
    const origin = camera.position.clone();
    const dir = aimDir(0.08);
    spawnFlame(origin.clone().addScaledVector(dir, 1.2), 0xff6a22);
    for (const e of state.enemies) {
      if (!e.alive) continue;
      const to = e.group.position.clone().add(new THREE.Vector3(0, 1, 0)).sub(origin);
      if (to.length() < w.range && to.normalize().dot(dir) > 0.82) {
        damageEnemy(e, w.dmg);
        e.burn = 2.2;
      }
    }
    for (const remote of state.remotes) {
      if (!remote.alive) continue;
      const to = remote.group.position.clone().add(new THREE.Vector3(0, 1, 0)).sub(origin);
      if (to.length() < w.range && to.normalize().dot(dir) > 0.82) sendHit(remote.name, w.dmg);
    }
  }

  function fireFreeze() {
    const w = currentWeapon();
    consume(w);
    state.cooldown = 60 / w.rpm;
    state.shootT = 0.3;
    audio.shoot("beam");
    const origin = camera.position.clone();
    const dir = aimDir(0.02);
    spawnFlame(origin.clone().addScaledVector(dir, 1.2), 0x7ad7ff);
    const hit = hitTarget(origin, dir, w.range);
    if (hit) {
      damageTarget(hit, w.dmg);
      if (hit.enemy) hit.enemy.frozen = Math.min(3, hit.enemy.frozen + 0.35);
      markHit();
    }
  }

  function useMedkit(w) {
    if (state.ammo[w.id] <= 0 && state.reserve[w.id] <= 0) return;
    if (state.ammo[w.id] <= 0) {
      state.ammo[w.id] = 1;
      state.reserve[w.id] -= 1;
    }
    consume(w);
    state.health = Math.min(MAX_HEALTH, state.health + w.heal);
    state.cooldown = 0.8;
    state.shootT = 1;
    audio.shoot("heal");
    if (state.ammo[w.id] <= 0 && state.reserve[w.id] > 0) tryReload();
  }

  function updateProjectiles(dt) {
    for (const p of state.projectiles) {
      p.life -= dt;
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const hitE = state.enemies.find((e) => e.alive && e.group.position.distanceTo(p.mesh.position) < 0.9)
        || state.remotes.find((e) => e.alive && e.group.position.distanceTo(p.mesh.position) < 0.9);
      const grounded = p.mesh.position.y <= 0.1;
      const wall = rayHitsAabb(p.mesh.position, p.vel.clone().normalize(), 0.4, state.map.colliders) < 0.4;
      if (hitE || grounded || wall || p.life <= 0) {
        detonate(p, hitE);
        p.life = -1;
      }
    }
    for (const p of state.projectiles.filter((x) => x.life < 0)) scene.remove(p.mesh);
    state.projectiles = state.projectiles.filter((x) => x.life >= 0);
  }

  function detonate(p, hitE) {
    if (p.type === "grenade" || p.type === "rocket") {
      audio.explode();
      explodeAt(p.mesh.position, p.type === "rocket" ? 6 : 5, p.dmg);
    } else if (p.type === "molotov") {
      audio.explode();
      state.effects.push({ mesh: makePool(p.mesh.position, 0xff5a18), life: 5, type: "fire", pos: p.mesh.position.clone(), r: 3.2, dps: 16 });
    } else if (p.type === "smoke") {
      state.effects.push({ mesh: makePool(p.mesh.position, 0xb0b6c0, 0.45), life: 7, type: "smoke", pos: p.mesh.position.clone(), r: 4.5 });
    } else if (p.type === "flash") {
      audio.explode();
      const dist = p.mesh.position.distanceTo(camera.position);
      if (dist < 16) state.flash = Math.max(state.flash, 1 - dist / 16);
      for (const e of state.enemies) {
        if (e.alive && e.group.position.distanceTo(p.mesh.position) < 10) e.stunned = 3.2;
      }
    } else if (p.type === "hook") {
      state.hook = p.mesh.position.clone();
    } else if (hitE) {
      if (hitE.remote) sendHit(hitE.name, p.dmg);
      else damageEnemy(hitE, p.dmg);
      markHit();
    } else {
      explodeAt(p.mesh.position, 0.2, 0);
    }
  }

  function explodeAt(pos, radius, dmg) {
    const boom = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.9 }));
    boom.position.copy(pos);
    scene.add(boom);
    state.effects.push({ mesh: boom, life: 0.25, type: "boom" });
    if (radius <= 0.3) return;
    for (const e of state.enemies) {
      if (!e.alive) continue;
      const d = e.group.position.distanceTo(pos);
      if (d < radius) damageEnemy(e, dmg * (1 - d / radius));
    }
    for (const remote of state.remotes) {
      if (!remote.alive) continue;
      const d = remote.group.position.distanceTo(pos);
      if (d < radius) sendHit(remote.name, dmg * (1 - d / radius));
    }
    const pd = state.pos.distanceTo(pos);
    if (pd < radius) hurtPlayer(dmg * 0.45 * (1 - pd / radius));
  }

  function updateHook(dt) {
    const target = state.hook;
    const dest = target.clone();
    dest.y = Math.max(0, dest.y - 1.2);
    state.pos.lerp(dest, Math.min(1, dt * 4));
    if (state.pos.distanceTo(dest) < 1.2) state.hook = null;
  }

  function updateEffects(dt) {
    for (const fx of state.effects) {
      fx.life -= dt;
      if (fx.type === "boom") {
        fx.mesh.scale.addScalar(dt * 10);
        fx.mesh.material.opacity = Math.max(0, fx.life * 3);
      }
      if (fx.type === "fire") {
        for (const e of state.enemies) {
          if (e.alive && e.group.position.distanceTo(fx.pos) < fx.r) damageEnemy(e, fx.dps * dt);
        }
        for (const remote of state.remotes) {
          if (remote.alive && remote.group.position.distanceTo(fx.pos) < fx.r) sendHit(remote.name, fx.dps * dt);
        }
        if (state.pos.distanceTo(fx.pos) < fx.r) hurtPlayer(fx.dps * 0.4 * dt);
      }
    }
    for (const fx of state.effects.filter((x) => x.life <= 0)) scene.remove(fx.mesh);
    state.effects = state.effects.filter((x) => x.life > 0);
  }

  function updateEnemies(dt) {
    const smoke = state.effects.filter((f) => f.type === "smoke");
    for (const e of state.enemies) {
      if (!e.alive) continue;
      if (e.burn > 0) {
        e.burn -= dt;
        damageEnemy(e, 8 * dt);
      }
      e.frozen = Math.max(0, e.frozen - dt * 0.35);
      e.stunned = Math.max(0, e.stunned - dt);
      e.body.material.color.set(e.frozen > 0.4 ? 0x7ad7ff : 0xb4453a);
      if (e.frozen > 1.2 || e.stunned > 0) continue;
      const to = state.pos.clone().sub(e.group.position);
      to.y = 0;
      const dist = to.length();
      if (dist > 0.1) {
        to.normalize();
        e.group.position.addScaledVector(to, dt * (e.frozen > 0 ? 1.1 : 2.6));
        e.group.lookAt(state.pos.x, e.group.position.y, state.pos.z);
      }
      e.cooldown -= dt;
      const blinded = smoke.some((s) => e.group.position.distanceTo(s.pos) < s.r);
      if (e.cooldown <= 0 && dist < 28 && !blinded) {
        e.cooldown = 1.1 + Math.random() * 0.6;
        if (Math.random() < 0.72) hurtPlayer(8 + Math.random() * 6);
      }
    }
  }

  function updateHazards(dt) {
    for (const h of state.map.hazards) {
      if (Math.hypot(state.pos.x - h.x, state.pos.z - h.z) < h.r && state.pos.y < 1.4) hurtPlayer(h.dps * dt);
    }
  }

  function damageEnemy(e, amount) {
    if (!e.alive) return;
    e.health -= amount;
    if (e.health <= 0) {
      e.alive = false;
      e.health = 0;
      e.group.visible = false;
      state.score += 100;
      feed(`${currentWeapon().name} down`);
    }
  }

  function hurtPlayer(amount, from) {
    if (!state.playing || state.dead) return;
    state.health -= amount;
    state.hurt = Math.min(1, state.hurt + 0.45);
    audio.hurt();
    if (state.health <= 0) {
      state.health = 0;
      if (state.mode === "pvp") {
        state.dead = true;
        state.respawnT = 3;
        state.firing = false;
        feed(from ? `${from} knocked you out` : "Knocked out");
        if (from && net && state.roomId) {
          net.sendFightEvent(state.roomId, {
            type: "kill",
            from,
            to: state.username,
            dmg: 0,
            weapon: currentWeapon().name,
            at: Date.now(),
          }).catch(() => {});
        }
      } else {
        state.pos.copy(state.map.spawn);
        state.health = MAX_HEALTH;
        feed("Respawned");
      }
    }
  }

  function respawnFighter() {
    state.dead = false;
    state.health = MAX_HEALTH;
    state.vel.set(0, 0, 0);
    placeSpawn();
    feed("Respawned");
  }

  function hitEnemy(origin, dir, maxDist) {
    return hitTarget(origin, dir, maxDist);
  }

  function hitTarget(origin, dir, maxDist) {
    let best = null;
    for (const e of state.enemies) {
      if (!e.alive) continue;
      const body = e.group.position.clone().add(new THREE.Vector3(0, 1.0, 0));
      const head = e.group.position.clone().add(new THREE.Vector3(0, 1.7, 0));
      const hb = raySphere(origin, dir, head, 0.24, maxDist);
      const bb = raySphere(origin, dir, body, 0.48, maxDist);
      if (hb !== null && (!best || hb < best.t)) best = { enemy: e, t: hb, head: true };
      else if (bb !== null && (!best || bb < best.t)) best = { enemy: e, t: bb, head: false };
    }
    for (const remote of state.remotes) {
      if (!remote.alive) continue;
      const body = remote.group.position.clone().add(new THREE.Vector3(0, 1.0, 0));
      const head = remote.group.position.clone().add(new THREE.Vector3(0, 1.7, 0));
      const hb = raySphere(origin, dir, head, 0.28, maxDist);
      const bb = raySphere(origin, dir, body, 0.5, maxDist);
      if (hb !== null && (!best || hb < best.t)) best = { remote, t: hb, head: true };
      else if (bb !== null && (!best || bb < best.t)) best = { remote, t: bb, head: false };
    }
    return best;
  }

  function damageTarget(hit, amount) {
    if (hit.remote) sendHit(hit.remote.name, amount);
    else if (hit.enemy) damageEnemy(hit.enemy, amount);
  }

  function sendHit(name, amount) {
    if (!net || !state.roomId || amount <= 0) return;
    if (amount < 4) {
      const key = name;
      const pending = state.pendingHits.get(key) || 0;
      state.pendingHits.set(key, pending + amount);
      if (performance.now() < (state.pendingHitAt.get(key) || 0)) return;
      amount = state.pendingHits.get(key) || amount;
      state.pendingHits.set(key, 0);
      state.pendingHitAt.set(key, performance.now() + 200);
    }
    net.sendFightEvent(state.roomId, {
      type: "hit",
      from: state.username,
      to: name,
      dmg: amount,
      weapon: currentWeapon().name,
      at: Date.now(),
    }).catch(() => {});
  }

  function aimDir(spread) {
    const dir = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);
    dir.x += (Math.random() - 0.5) * spread;
    dir.y += (Math.random() - 0.5) * spread;
    dir.z += (Math.random() - 0.5) * spread;
    return dir.normalize();
  }

  function markHit() {
    audio.hit();
    ui.hitmarker.classList.remove("hidden");
    setTimeout(() => ui.hitmarker.classList.add("hidden"), 80);
  }

  function feed(text) {
    const line = document.createElement("div");
    line.textContent = text;
    ui.killfeed.prepend(line);
    setTimeout(() => line.remove(), 2200);
  }

  function updateHud() {
    const w = currentWeapon();
    ui.hpText.textContent = String(Math.ceil(state.health));
    ui.hpBar.style.width = `${Math.max(0, state.health)}%`;
    ui.weaponName.textContent = w.name;
    if (w.infinite) {
      ui.ammoMag.textContent = "∞";
      ui.ammoReserve.textContent = "∞";
    } else if (w.mag === 0) {
      ui.ammoMag.textContent = "—";
      ui.ammoReserve.textContent = "—";
    } else {
      ui.ammoMag.textContent = String(state.ammo[w.id]);
      ui.ammoReserve.textContent = String(state.reserve[w.id]);
    }
    ui.scoreLabel.textContent = `Score ${state.score}`;
  }

  function spawnImpact(pos) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffe0a0 }));
    m.position.copy(pos);
    scene.add(m);
    state.effects.push({ mesh: m, life: 0.12, type: "spark" });
  }

  function spawnFlame(pos, color) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 }));
    m.position.copy(pos);
    scene.add(m);
    state.effects.push({ mesh: m, life: 0.1, type: "spark" });
  }

  function makeProjectileMesh(type) {
    const color = type === "rocket" ? 0xff8844 : type === "paintball" ? 0xff44aa : type === "hook" ? 0xcccccc : type === "molotov" ? 0x3d7a32 : 0xdde3ee;
    return new THREE.Mesh(new THREE.SphereGeometry(type === "rocket" ? 0.12 : 0.07, 8, 8), new THREE.MeshStandardMaterial({ color }));
  }

  function makePool(pos, color, opacity = 0.7) {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 20),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(pos.x, 0.08, pos.z);
    scene.add(m);
    return m;
  }

  return () => {
    disposed = true;
    cancelAnimationFrame(raf);
    ac.abort();
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    stopMatch();
    renderer.dispose();
  };

  function beginFight() {
    if (!net || !state.roomId) return;
    state.stopFight = net.watchFight(state.roomId, (players) => {
      applyRemotePlayers(players);
    }, (event) => {
      if (event.weapon === "closed") {
        feed("Fight closed");
        return;
      }
      if (state.seenEvents.has(event.id)) return;
      state.seenEvents.add(event.id);
      if (event.type === "hit" && event.to === state.username && event.from !== state.username) {
        hurtPlayer(event.dmg, event.from);
      }
      if (event.type === "kill") {
        feed(`${event.from} knocked out ${event.to}`);
        if (event.from === state.username) state.score += 100;
      }
    });
    syncFight(1);
  }

  function endFight() {
    if (state.stopFight) {
      state.stopFight();
      state.stopFight = null;
    }
    if (net && state.roomId) {
      net.leaveFight(state.roomId, state.username, state.isHost).catch(() => {});
    }
    state.roomId = null;
    for (const remote of state.remotes) scene.remove(remote.group);
    state.remotes = [];
    state.seenEvents = new Set();
  }

  function applyRemotePlayers(players) {
    const seen = new Set();
    for (const player of players) {
      if (player.name === state.username) continue;
      seen.add(player.name);
      let remote = state.remotes.find((item) => item.name === player.name);
      if (!remote) {
        remote = makeRemote(player.name);
        state.remotes.push(remote);
        feed(`${player.name} joined`);
      }
      remote.target.set(player.x, player.y, player.z);
      remote.yaw = player.yaw;
      remote.health = player.health;
      remote.alive = player.alive && Date.now() - player.updatedAt < 8000;
      remote.group.visible = remote.alive;
    }
    state.remotes = state.remotes.filter((remote) => {
      if (seen.has(remote.name)) return true;
      scene.remove(remote.group);
      return false;
    });
    updateFightersHud();
  }

  function makeRemote(name) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.9, 4, 8), new THREE.MeshStandardMaterial({ color: 0x3d7ea6 }));
    body.position.y = 1.0;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0xe0b089 }));
    head.position.y = 1.7;
    group.add(body, head, makeNameSprite(name));
    group.position.set(0, -20, 0);
    scene.add(group);
    return { name, group, body, head, remote: true, target: new THREE.Vector3(), yaw: 0, health: 100, alive: true };
  }

  function makeNameSprite(name) {
    const canvasEl = document.createElement("canvas");
    canvasEl.width = 256;
    canvasEl.height = 64;
    const ctx = canvasEl.getContext("2d");
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(16, 16, 224, 32);
    ctx.fillStyle = "#ffffff";
    ctx.font = "28px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(name.slice(0, 16), 128, 40);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvasEl), depthTest: false }));
    sprite.scale.set(1.8, 0.45, 1);
    sprite.position.y = 2.2;
    return sprite;
  }

  function updateRemotes(dt) {
    for (const remote of state.remotes) {
      remote.group.position.lerp(remote.target, Math.min(1, dt * 10));
      remote.group.rotation.y = remote.yaw;
    }
  }

  function syncFight(dt) {
    if (state.mode !== "pvp" || !net || !state.roomId || !state.playing) return;
    state.syncT -= dt;
    state.beatT -= dt;
    if (state.syncT <= 0) {
      state.syncT = 0.1;
      net.publishFighter(state.roomId, {
        name: state.username,
        x: state.pos.x,
        y: state.pos.y,
        z: state.pos.z,
        yaw: state.yaw,
        pitch: state.pitch,
        health: state.health,
        alive: !state.dead,
        weapon: state.weaponId,
        slot: state.spawnSlot,
        updatedAt: Date.now(),
      }).catch(() => {});
    }
    if (state.isHost && state.beatT <= 0) {
      state.beatT = 4;
      net.beatRoom(state.roomId).catch(() => {});
    }
  }

  function updateFightersHud() {
    if (!ui.fighters) return;
    if (state.mode !== "pvp") {
      ui.fighters.textContent = "Solo";
      return;
    }
    const others = state.remotes.map((remote) => `${remote.name} ${Math.ceil(remote.health)}`);
    ui.fighters.textContent = others.length ? others.join(" · ") : "Waiting for players";
  }
}

function bindUi() {
  return {
    menu: document.getElementById("menu"),
    hud: document.getElementById("hud"),
    pause: document.getElementById("pause"),
    wheel: document.getElementById("wheel"),
    wheelGrid: document.getElementById("wheel-grid"),
    deploy: document.getElementById("deploy"),
    hostFight: document.getElementById("host-fight"),
    fightList: document.getElementById("fight-list"),
    fightStatus: document.getElementById("fight-status"),
    fighters: document.getElementById("fighters"),
    resume: document.getElementById("resume"),
    quit: document.getElementById("quit"),
    mapSelect: document.getElementById("map-select"),
    weaponSelect: document.getElementById("weapon-select"),
    skinRow: document.getElementById("skin-row"),
    sens: document.getElementById("sens"),
    vol: document.getElementById("vol"),
    hpBar: document.getElementById("hp-bar"),
    hpText: document.getElementById("hp-text"),
    weaponName: document.getElementById("weapon-name"),
    ammoMag: document.getElementById("ammo-mag"),
    ammoReserve: document.getElementById("ammo-reserve"),
    mapName: document.getElementById("map-name"),
    waveLabel: document.getElementById("wave-label"),
    scoreLabel: document.getElementById("score-label"),
    killfeed: document.getElementById("killfeed"),
    lockBanner: document.getElementById("lock-banner"),
    reloadBanner: document.getElementById("reload-banner"),
    hitmarker: document.getElementById("hitmarker"),
    crosshair: document.getElementById("crosshair"),
    scope: document.getElementById("scope-overlay"),
    optic: document.getElementById("optic-overlay"),
    iron: document.getElementById("iron-overlay"),
    ads: document.getElementById("ads-reticle"),
    flash: document.getElementById("flash-overlay"),
    hurt: document.getElementById("hurt-overlay"),
    freeze: document.getElementById("freeze-overlay"),
  };
}

function raySphere(origin, dir, center, radius, maxDist) {
  const oc = origin.clone().sub(center);
  const b = oc.dot(dir);
  const c = oc.dot(oc) - radius * radius;
  const disc = b * b - c;
  if (disc < 0) return null;
  const t = -b - Math.sqrt(disc);
  if (t < 0 || t > maxDist) return null;
  return t;
}
