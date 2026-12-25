import {
  DESPAWN_BEHIND_Z,
  getSchoolLevel,
  HIGH_SCORE_STORAGE_KEY,
  LANE_X,
  MAX_LEVEL,
  PLAYER_FAST_FALL_GRAVITY,
  PLAYER_GRAVITY,
  PLAYER_JUMP_VELOCITY,
  PLAYER_LANE_LERP,
  PLAYER_MAX_HP,
  PLAYER_SLIDE_DURATION,
  PLAYER_SLIDE_HEIGHT,
  PLAYER_STAND_HEIGHT,
  SPAWN_AHEAD_Z,
  UNITS_PER_METER,
  UNLOCKED_LEVEL_STORAGE_KEY,
  WING_META,
} from './constants';
import type {
  ActiveEvent,
  GameState,
  HudSnapshot,
  Input3DState,
  LaneIndex,
  Obstacle3D,
  ObstacleClearance,
  ObstacleKind,
  PickupKind,
  ProjectileKind,
  RandomEventKind,
  SchoolLevelConfig,
  SchoolWingId,
} from './types';

export function nextRand(state: GameState): number {
  let x = state.rngState | 0;
  if (x === 0) x = 0x6d2b79f5;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  state.rngState = x >>> 0;
  return (state.rngState & 0x7fffffff) / 0x80000000;
}

export function randRange(state: GameState, min: number, max: number): number {
  return min + nextRand(state) * (max - min);
}

export function randInt(state: GameState, min: number, maxInclusive: number): number {
  return min + Math.floor(nextRand(state) * (maxInclusive - min + 1));
}

export function loadHighScore(): number {
  try {
    const raw = window.localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
    const n = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function saveHighScore(score: number): void {
  try {
    window.localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(Math.floor(score)));
  } catch {
    // ignore storage errors
  }
}

export function loadUnlockedLevel(): number {
  try {
    const raw = window.localStorage.getItem(UNLOCKED_LEVEL_STORAGE_KEY);
    const n = raw ? parseInt(raw, 10) : 1;
    if (!Number.isFinite(n)) return 1;
    return Math.max(1, Math.min(MAX_LEVEL, n));
  } catch {
    return 1;
  }
}

export function saveUnlockedLevel(level: number): void {
  try {
    const clamped = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
    window.localStorage.setItem(UNLOCKED_LEVEL_STORAGE_KEY, String(clamped));
  } catch {
    // ignore storage errors
  }
}

function allocId(state: GameState): number {
  state.nextId += 1;
  return state.nextId;
}

function pushBurst(state: GameState, x: number, y: number, z: number, color: number, count = 10): void {
  state.bursts.push({ id: allocId(state), x, y, z, color, count });
  if (state.bursts.length > 24) {
    state.bursts.splice(0, state.bursts.length - 24);
  }
}

function computeWingForDistance(cfg: SchoolLevelConfig, distance: number, endlessMode: boolean): SchoolWingId {
  if (endlessMode) {
    const cycle: SchoolWingId[] = ['classrooms', 'science_lab', 'library', 'cafeteria', 'gymnasium'];
    const idx = Math.floor(distance / 180) % cycle.length;
    return cycle[idx];
  }
  if (distance >= cfg.bossStartMeters) return 'principal_gate';
  if (distance < 55) return 'entrance';

  const middleWings = cfg.wings.filter((w) => w !== 'entrance' && w !== 'principal_gate');
  if (middleWings.length === 0) return 'classrooms';
  const span = Math.max(1, cfg.bossStartMeters - 55);
  const ratio = Math.max(0, Math.min(0.999, (distance - 55) / span));
  const idx = Math.floor(ratio * middleWings.length);
  return middleWings[idx];
}

export function createInitialGameState(
  seed = 1337,
  highScore = 0,
  startLevel = 1,
  maxUnlockedLevel = 1,
): GameState {
  const clampedLevel = Math.max(1, Math.min(MAX_LEVEL, Math.floor(startLevel)));
  const unlocked = Math.max(clampedLevel, Math.min(MAX_LEVEL, Math.floor(maxUnlockedLevel)));
  const cfg = getSchoolLevel(clampedLevel);

  const state: GameState = {
    mode: 'title',
    rngState: seed >>> 0 || 1337,
    nextId: 1,
    elapsed: 0,
    level: clampedLevel,
    maxUnlockedLevel: unlocked,
    endlessMode: false,

    distance: 0,
    worldScrollZ: 0,
    runSpeed: cfg.baseSpeed,
    score: 0,
    highScore,
    combo: 1,
    comboTimer: 0,
    snacksCollected: 0,

    wingId: 'entrance',
    wingName: WING_META.entrance.name,
    wingBannerTimer: 0,
    wingBannerTitle: '',
    wingBannerSub: '',

    exitGateZ: null,
    exitGateOpen: 0,
    levelClearDelay: 0,

    player: {
      lane: 0,
      x: 0,
      y: 0,
      vy: 0,
      slideTimer: 0,
      jumpBuffer: 0,
      slideBuffer: 0,
      hp: PLAYER_MAX_HP,
      maxHp: PLAYER_MAX_HP,
      invulnTimer: 0,
      speedBoostTimer: 0,
      invisibleTimer: 0,
      shieldCharges: 0,
      stumbleTimer: 0,
      runCycle: 0,
      tiltZ: 0,
    },
    chaser: {
      active: true,
      lane: 0,
      x: 0,
      z: -6.5,
      targetZ: -7.5,
      runCycle: 0,
    },
    boss: {
      active: false,
      defeated: false,
      lane: 0,
      x: 0,
      z: 28,
      hp: cfg.bossMaxHp,
      maxHp: cfg.bossMaxHp,
      attackTimer: 1.5,
      bombTimer: 2.2,
      hitFlash: 0,
      moveTimer: 1.2,
    },

    obstacles: [],
    pickups: [],
    projectiles: [],
    blasts: [],
    bursts: [],

    spawnRowTimer: 0.7,
    projectileTimer: cfg.projectileInterval,
    eventTimer: 14,
    activeEvent: null,

    shakeTimer: 0,
    shakeIntensity: 0,
    damageFlash: 0,
    pendingSounds: [],
    endSnapshot: null,
  };

  seedPreviewItems(state);
  return state;
}

function seedPreviewItems(state: GameState): void {
  state.obstacles.push(
    makeObstacle(state, 'desk', -1, 24),
    makeObstacle(state, 'locker_tower', 1, 44),
    makeObstacle(state, 'overhead_board', 0, 64),
  );
  for (let i = 0; i < 6; i++) {
    state.pickups.push({
      id: allocId(state),
      kind: i % 3 === 0 ? 'pizza' : 'samosa',
      lane: 0,
      x: LANE_X[0],
      y: 0.9,
      z: 14 + i * 5,
      collected: false,
      phase: i * 0.6,
    });
  }
}

export function startLevelRun(
  state: GameState,
  level = state.level,
  carryScore = false,
): void {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  const cfg = getSchoolLevel(clamped);

  state.mode = 'playing';
  state.level = clamped;
  state.maxUnlockedLevel = Math.max(state.maxUnlockedLevel, clamped);
  state.endlessMode = false;
  state.elapsed = 0;
  state.distance = 0;
  state.worldScrollZ = 0;
  state.runSpeed = cfg.baseSpeed;
  if (!carryScore) {
    state.score = 0;
    state.snacksCollected = 0;
  }
  state.combo = 1;
  state.comboTimer = 0;

  state.wingId = 'entrance';
  state.wingName = WING_META.entrance.name;
  state.wingBannerTimer = 2.6;
  state.wingBannerTitle = `LEVEL ${cfg.level}: ${cfg.name.toUpperCase()}`;
  state.wingBannerSub = cfg.tagline;

  state.exitGateZ = null;
  state.exitGateOpen = 0;
  state.levelClearDelay = 0;

  state.player = {
    lane: 0,
    x: 0,
    y: 0,
    vy: 0,
    slideTimer: 0,
    jumpBuffer: 0,
    slideBuffer: 0,
    hp: PLAYER_MAX_HP,
    maxHp: PLAYER_MAX_HP,
    invulnTimer: 0.9,
    speedBoostTimer: 0,
    invisibleTimer: 0,
    shieldCharges: 0,
    stumbleTimer: 0,
    runCycle: 0,
    tiltZ: 0,
  };

  state.chaser = {
    active: true,
    lane: 0,
    x: 0,
    z: -3.6,
    targetZ: -5.4,
    runCycle: 0,
  };

  state.boss = {
    active: false,
    defeated: false,
    lane: 0,
    x: 0,
    z: 27,
    hp: cfg.bossMaxHp,
    maxHp: cfg.bossMaxHp,
    attackTimer: 1.5,
    bombTimer: 2.0,
    hitFlash: 0,
    moveTimer: 1.1,
  };

  state.obstacles = [];
  state.pickups = [];
  state.projectiles = [];
  state.blasts = [];
  state.bursts = [];
  state.activeEvent = null;

  state.spawnRowTimer = 1.15;
  state.projectileTimer = cfg.projectileInterval + 1.5;
  state.eventTimer = Math.max(9, 15 - clamped * 0.5);
  state.shakeTimer = 0;
  state.shakeIntensity = 0;
  state.damageFlash = 0;
  state.endSnapshot = null;
  state.pendingSounds.length = 0;

  // Welcoming curved snack line straight down the school entrance!
  for (let i = 0; i < 6; i++) {
    state.pickups.push({
      id: allocId(state),
      kind: i === 5 ? 'energy' : i % 2 === 0 ? 'samosa' : 'pizza',
      lane: 0,
      x: 0,
      y: 0.95,
      z: 18 + i * 4.2,
      collected: false,
      phase: i * 0.5,
    });
  }
}

export function advanceToNextLevel(state: GameState): void {
  const nextLvl = Math.min(MAX_LEVEL, state.level + 1);
  startLevelRun(state, nextLvl, true);
}

export function continueEndlessRun(state: GameState): void {
  const cfg = getSchoolLevel(MAX_LEVEL);
  state.mode = 'playing';
  state.endlessMode = true;
  state.boss.active = false;
  state.boss.defeated = false;
  state.exitGateZ = null;
  state.exitGateOpen = 0;
  state.levelClearDelay = 0;
  state.player.hp = PLAYER_MAX_HP;
  state.player.invulnTimer = 1.5;
  state.player.shieldCharges = 1;
  state.runSpeed = cfg.maxSpeed;
  state.endSnapshot = null;
  state.wingBannerTimer = 2.8;
  state.wingBannerTitle = 'ENDLESS MEGA-SCHOOL OVERDRIVE';
  state.wingBannerSub = 'All 10 schools beaten! Sprint forever for the ultimate high score!';
}

function getObstacleSpec(kind: ObstacleKind): {
  clearance: ObstacleClearance;
  y: number;
  width: number;
  height: number;
  depth: number;
  extraSpeed: number;
} {
  switch (kind) {
    case 'desk':
      return { clearance: 'jump', y: 0, width: 1.9, height: 1.05, depth: 1.35, extraSpeed: 0 };
    case 'acid_spill':
      return { clearance: 'jump', y: 0, width: 2.1, height: 0.65, depth: 2.3, extraSpeed: 0 };
    case 'wet_cone':
      return { clearance: 'jump', y: 0, width: 1.65, height: 1.02, depth: 1.15, extraSpeed: 0 };
    case 'hurdle':
      return { clearance: 'jump', y: 0, width: 2.05, height: 1.12, depth: 0.75, extraSpeed: 0 };
    case 'overhead_board':
      return { clearance: 'slide', y: 1.24, width: 2.35, height: 1.45, depth: 0.9, extraSpeed: 0 };
    case 'lab_pipes':
      return { clearance: 'slide', y: 1.22, width: 2.4, height: 1.35, depth: 1.2, extraSpeed: 0 };
    case 'giant_eraser':
      return { clearance: 'slide', y: 1.2, width: 2.15, height: 1.1, depth: 1.5, extraSpeed: 4.5 };
    case 'locker_tower':
      return { clearance: 'dodge', y: 0, width: 2.1, height: 2.8, depth: 1.8, extraSpeed: 0 };
    case 'lunch_cart':
      return { clearance: 'dodge', y: 0, width: 2.0, height: 2.35, depth: 2.4, extraSpeed: 9.5 };
    case 'teacher_patrol':
      return { clearance: 'dodge', y: 0, width: 1.55, height: 2.3, depth: 1.2, extraSpeed: 6.0 };
  }
}

export function makeObstacle(
  state: GameState,
  kind: ObstacleKind,
  lane: LaneIndex,
  z: number,
  speedBoost = 0,
): Obstacle3D {
  const spec = getObstacleSpec(kind);
  return {
    id: allocId(state),
    kind,
    clearance: spec.clearance,
    lane,
    x: LANE_X[lane],
    y: spec.y,
    z,
    width: spec.width,
    height: spec.height,
    depth: spec.depth,
    speedZ: spec.extraSpeed > 0 ? spec.extraSpeed + speedBoost : 0,
    hit: false,
    smashed: false,
    phase: nextRand(state) * Math.PI * 2,
  };
}

function pickJumpObstacleForWing(state: GameState, wing: SchoolWingId): ObstacleKind {
  if (wing === 'science_lab') return nextRand(state) < 0.65 ? 'acid_spill' : 'wet_cone';
  if (wing === 'gymnasium') return nextRand(state) < 0.7 ? 'hurdle' : 'wet_cone';
  if (wing === 'cafeteria') return nextRand(state) < 0.55 ? 'wet_cone' : 'desk';
  return nextRand(state) < 0.72 ? 'desk' : 'wet_cone';
}

function pickSlideObstacleForWing(state: GameState, wing: SchoolWingId): ObstacleKind {
  if (wing === 'science_lab') return nextRand(state) < 0.65 ? 'lab_pipes' : 'giant_eraser';
  if (wing === 'classrooms' || wing === 'library') {
    return nextRand(state) < 0.65 ? 'overhead_board' : 'giant_eraser';
  }
  return nextRand(state) < 0.5 ? 'giant_eraser' : 'overhead_board';
}

function pickDodgeObstacleForWing(state: GameState, wing: SchoolWingId, allowMoving: boolean): ObstacleKind {
  if (allowMoving) {
    if (wing === 'cafeteria') return 'lunch_cart';
    if (wing === 'gymnasium' || wing === 'principal_gate') {
      return nextRand(state) < 0.6 ? 'teacher_patrol' : 'lunch_cart';
    }
    return nextRand(state) < 0.5 ? 'lunch_cart' : 'teacher_patrol';
  }
  return 'locker_tower';
}

function spawnTrackRow(state: GameState, cfg: SchoolLevelConfig): void {
  const lanes: LaneIndex[] = [-1, 0, 1];
  const openLane = lanes[randInt(state, 0, 2)];
  const zBase = SPAWN_AHEAD_Z;
  const speedScale = (cfg.level - 1) * 0.65;

  // Decide how many lanes receive obstacles (never block all 3 with full 'dodge' towers)
  const roll = nextRand(state);
  const blockTwo = roll < cfg.doubleBlockChance;
  const tripleCombo = cfg.level >= 3 && roll < cfg.doubleBlockChance * 0.48;

  for (const lane of lanes) {
    if (lane === openLane) {
      if (tripleCombo) {
        // Third lane gets a jumpable or slideable obstacle so player has thrilling Subway Surfers flow!
        const kind =
          nextRand(state) < 0.55
            ? pickJumpObstacleForWing(state, state.wingId)
            : pickSlideObstacleForWing(state, state.wingId);
        state.obstacles.push(makeObstacle(state, kind, lane, zBase, speedScale));
        if (getObstacleSpec(kind).clearance === 'jump') {
          spawnJumpSnackArc(state, lane, zBase);
        }
      } else if (nextRand(state) < 0.85) {
        spawnSnackLine(state, lane, zBase - 4, 4);
      }
      continue;
    }

    if (!blockTwo && lane !== lanes[(lanes.indexOf(openLane) + 1) % 3]) {
      continue;
    }

    const r = nextRand(state);
    const allowMove = nextRand(state) < cfg.movingObstacleChance;
    let kind: ObstacleKind;
    if (r < 0.36) {
      kind = pickJumpObstacleForWing(state, state.wingId);
    } else if (r < 0.62) {
      kind = pickSlideObstacleForWing(state, state.wingId);
    } else {
      kind = pickDodgeObstacleForWing(state, state.wingId, allowMove);
    }
    state.obstacles.push(makeObstacle(state, kind, lane, zBase + randRange(state, -1.2, 1.2), speedScale));
  }

  // Occasional Power-up capsule in the safe lane
  if (nextRand(state) < 0.14) {
    const pRoll = nextRand(state);
    const kind: PickupKind =
      pRoll < 0.35 ? 'shield' : pRoll < 0.68 ? 'speed' : 'invisible';
    state.pickups.push({
      id: allocId(state),
      kind,
      lane: openLane,
      x: LANE_X[openLane],
      y: 1.15,
      z: zBase + 8,
      collected: false,
      phase: nextRand(state) * Math.PI * 2,
    });
  }
}

function spawnSnackLine(state: GameState, lane: LaneIndex, startZ: number, count: number): void {
  const isPizzaParty = state.activeEvent?.kind === 'pizza_party';
  for (let i = 0; i < count; i++) {
    const r = nextRand(state);
    const kind: PickupKind = isPizzaParty
      ? 'pizza'
      : r < 0.56
        ? 'samosa'
        : r < 0.86
          ? 'pizza'
          : 'energy';
    state.pickups.push({
      id: allocId(state),
      kind,
      lane,
      x: LANE_X[lane],
      y: 0.92,
      z: startZ + i * 3.8,
      collected: false,
      phase: i * 0.45,
    });
  }
}

function spawnJumpSnackArc(state: GameState, lane: LaneIndex, centerZ: number): void {
  const offsets = [-4.2, -2.1, 0, 2.1, 4.2];
  const heights = [1.0, 2.1, 2.65, 2.1, 1.0];
  for (let i = 0; i < offsets.length; i++) {
    state.pickups.push({
      id: allocId(state),
      kind: i === 2 ? 'energy' : 'samosa',
      lane,
      x: LANE_X[lane],
      y: heights[i],
      z: centerZ + offsets[i],
      collected: false,
      phase: i * 0.5,
    });
  }
}

function spawnProjectile(state: GameState, lane: LaneIndex, kind: ProjectileKind, z: number, speed: number): void {
  state.projectiles.push({
    id: allocId(state),
    kind,
    lane,
    x: LANE_X[lane],
    y: kind === 'chalk' ? 1.0 : 1.15,
    z,
    speedZ: speed,
    rotSpeed: kind === 'homework' ? 7 : 10,
    hit: false,
  });
}

function triggerRandomEvent(state: GameState): void {
  const pool: Array<{ kind: RandomEventKind; title: string; subtitle: string; duration: number }> = [
    {
      kind: 'pop_quiz',
      title: 'POP QUIZ VOLLEY!',
      subtitle: 'Homework sheets & chalk flying down the halls!',
      duration: 6.0,
    },
    {
      kind: 'pizza_party',
      title: 'CAFETERIA PIZZA PARTY!',
      subtitle: 'Bonus 3D pizza lanes everywhere — double snack points!',
      duration: 6.5,
    },
    {
      kind: 'fire_drill',
      title: 'FIRE DRILL TURBO!',
      subtitle: 'Hallway speed boost — dodge fast!',
      duration: 5.5,
    },
    {
      kind: 'bell_rang',
      title: 'SCHOOL BELL CHAOS!',
      subtitle: 'Hallway doors rattling — watch for sliding boards!',
      duration: 5.5,
    },
    {
      kind: 'hall_sweep',
      title: 'HALL MONITOR SWEEP!',
      subtitle: 'Extra carts & patrol teachers incoming!',
      duration: 5.5,
    },
  ];
  const picked = pool[randInt(state, 0, pool.length - 1)];
  const ev: ActiveEvent = {
    kind: picked.kind,
    title: picked.title,
    subtitle: picked.subtitle,
    remaining: picked.duration,
    duration: picked.duration,
  };
  state.activeEvent = ev;
  state.pendingSounds.push('event');

  if (picked.kind === 'pizza_party') {
    for (const lane of [-1, 0, 1] as LaneIndex[]) {
      spawnSnackLine(state, lane, 42 + Math.abs(lane) * 5, 5);
    }
  }
}

function applyPlayerHit(state: GameState, hitX: number, hitY: number, hitZ: number): void {
  const p = state.player;
  if (p.invulnTimer > 0 || p.invisibleTimer > 0) return;

  if (p.shieldCharges > 0) {
    p.shieldCharges -= 1;
    p.invulnTimer = 0.55;
    state.score += 60;
    state.shakeTimer = 0.16;
    state.shakeIntensity = 0.22;
    state.pendingSounds.push('shield_break');
    pushBurst(state, hitX, hitY + 0.9, hitZ, 0x22d3ee, 14);
    return;
  }

  p.hp = Math.max(0, p.hp - 1);
  p.invulnTimer = 1.2;
  p.stumbleTimer = 0.45;
  state.combo = 1;
  state.comboTimer = 0;
  state.shakeTimer = 0.28;
  state.shakeIntensity = 0.42;
  state.damageFlash = 0.35;
  state.chaser.targetZ = -2.2;
  state.pendingSounds.push('hit');
  pushBurst(state, hitX, hitY + 1.0, hitZ, 0xff2e93, 14);

  if (p.hp <= 0) {
    finalizeEndState(state, 'gameover', false);
  }
}

function finalizeEndState(
  state: GameState,
  targetMode: 'level_complete' | 'gameover' | 'victory',
  bossDefeated: boolean,
): void {
  const cfg = getSchoolLevel(state.level);
  const finalScore = Math.floor(state.score);
  const isNewBest = finalScore > state.highScore;
  if (isNewBest) {
    state.highScore = finalScore;
    saveHighScore(finalScore);
  }

  if (targetMode === 'level_complete') {
    const nextLevel = Math.min(MAX_LEVEL, state.level + 1);
    if (nextLevel > state.maxUnlockedLevel) {
      state.maxUnlockedLevel = nextLevel;
      saveUnlockedLevel(nextLevel);
    }
    state.pendingSounds.push('level_clear');
  } else if (targetMode === 'victory') {
    state.maxUnlockedLevel = MAX_LEVEL;
    saveUnlockedLevel(MAX_LEVEL);
    state.pendingSounds.push('victory');
  } else {
    state.pendingSounds.push('gameover');
  }

  const nextCfg = state.level < MAX_LEVEL ? getSchoolLevel(state.level + 1) : null;
  state.mode = targetMode;
  state.endSnapshot = {
    score: finalScore,
    highScore: state.highScore,
    isNewBest,
    level: cfg.level,
    schoolName: cfg.name,
    nextSchoolName: nextCfg ? nextCfg.name : null,
    distanceMeters: Math.floor(state.distance),
    lengthMeters: cfg.lengthMeters,
    snacksCollected: state.snacksCollected,
    bossDefeated,
  };
}

function stepTitleDemo(state: GameState, dt: number): void {
  const cfg = getSchoolLevel(state.level);
  state.elapsed += dt;
  const speed = cfg.baseSpeed * 0.85;
  state.runSpeed = speed;
  state.worldScrollZ += speed * dt;
  state.distance = (state.distance + (speed * dt) / UNITS_PER_METER) % cfg.bossStartMeters;
  state.player.runCycle += dt * 13;
  state.chaser.runCycle += dt * 13;

  // Smart demo AI switches away from approaching obstacles or jumps over low desks
  let dangerLane: LaneIndex | null = null;
  for (const obs of state.obstacles) {
    obs.z -= (speed + obs.speedZ) * dt;
    if (obs.z > 2 && obs.z < 16 && obs.lane === state.player.lane) {
      if (obs.clearance === 'jump' && state.player.y <= 0.05) {
        state.player.vy = PLAYER_JUMP_VELOCITY;
      } else if (obs.clearance === 'slide' && state.player.slideTimer <= 0 && state.player.y <= 0.05) {
        state.player.slideTimer = PLAYER_SLIDE_DURATION;
      } else if (obs.clearance === 'dodge') {
        dangerLane = obs.lane;
      }
    }
  }
  if (dangerLane !== null) {
    const candidates: LaneIndex[] = ([-1, 0, 1] as LaneIndex[]).filter((l) => l !== dangerLane);
    state.player.lane = candidates[Math.floor(state.elapsed) % candidates.length];
  }

  // Smooth player physics
  const targetX = LANE_X[state.player.lane];
  state.player.x += (targetX - state.player.x) * Math.min(1, dt * PLAYER_LANE_LERP);
  state.player.tiltZ = (state.player.x - targetX) * 0.14;
  if (state.player.y > 0 || state.player.vy !== 0) {
    state.player.y += state.player.vy * dt;
    state.player.vy -= PLAYER_GRAVITY * dt;
    if (state.player.y <= 0) {
      state.player.y = 0;
      state.player.vy = 0;
    }
  }
  if (state.player.slideTimer > 0) {
    state.player.slideTimer = Math.max(0, state.player.slideTimer - dt);
  }

  state.chaser.x += (state.player.x - state.chaser.x) * Math.min(1, dt * 6);
  state.chaser.z = -7.2 + Math.sin(state.elapsed * 2.5) * 0.6;

  // Recycle obstacles & snacks
  state.obstacles = state.obstacles.filter((o) => o.z > DESPAWN_BEHIND_Z);
  for (const pk of state.pickups) {
    pk.z -= speed * dt;
    pk.phase += dt * 4;
    if (!pk.collected && Math.abs(pk.z) < 1.8 && Math.abs(pk.x - state.player.x) < 1.4) {
      pk.collected = true;
    }
  }
  state.pickups = state.pickups.filter((p) => !p.collected && p.z > DESPAWN_BEHIND_Z);

  state.spawnRowTimer -= dt;
  if (state.spawnRowTimer <= 0) {
    state.spawnRowTimer = 1.15;
    spawnTrackRow(state, cfg);
  }
}

export function stepGame(state: GameState, input: Input3DState, rawDt: number): void {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  if (dt <= 0) return;

  if (state.mode === 'title') {
    stepTitleDemo(state, dt);
    return;
  }
  if (state.mode !== 'playing') return;

  const cfg = getSchoolLevel(state.level);
  const p = state.player;
  state.elapsed += dt;

  // Timers
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.speedBoostTimer > 0) p.speedBoostTimer = Math.max(0, p.speedBoostTimer - dt);
  if (p.invisibleTimer > 0) p.invisibleTimer = Math.max(0, p.invisibleTimer - dt);
  if (p.stumbleTimer > 0) p.stumbleTimer = Math.max(0, p.stumbleTimer - dt);
  if (p.jumpBuffer > 0) p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
  if (p.slideBuffer > 0) p.slideBuffer = Math.max(0, p.slideBuffer - dt);
  if (state.wingBannerTimer > 0) state.wingBannerTimer = Math.max(0, state.wingBannerTimer - dt);
  if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
  if (state.damageFlash > 0) state.damageFlash = Math.max(0, state.damageFlash - dt);
  if (state.boss.hitFlash > 0) state.boss.hitFlash = Math.max(0, state.boss.hitFlash - dt);

  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 1;
  }

  // Handle lane switching (Subway Surfers snappy 3-lane steps)
  if (input.moveLeftJustPressed && p.lane > -1) {
    p.lane = (p.lane - 1) as LaneIndex;
    state.pendingSounds.push('lane');
  }
  if (input.moveRightJustPressed && p.lane < 1) {
    p.lane = (p.lane + 1) as LaneIndex;
    state.pendingSounds.push('lane');
  }

  // Handle Jump & Slide / Fast-Fall Slam
  if (input.jumpJustPressed) {
    p.jumpBuffer = 0.14;
  }
  if (input.slideJustPressed) {
    if (p.y > 0.15) {
      // Mid-air fast-fall slam right into a slide!
      p.vy = Math.min(p.vy, -24);
      p.slideBuffer = 0.28;
    } else {
      p.slideTimer = PLAYER_SLIDE_DURATION;
      p.jumpBuffer = 0;
      state.pendingSounds.push('slide');
    }
  }

  // Execute buffered jump on ground
  if (p.jumpBuffer > 0 && p.y <= 0.04) {
    p.y = 0.04;
    p.vy = PLAYER_JUMP_VELOCITY;
    p.jumpBuffer = 0;
    p.slideTimer = 0;
    p.slideBuffer = 0;
    state.pendingSounds.push('jump');
    pushBurst(state, p.x, 0.15, 0, 0x22d3ee, 6);
  }

  // Vertical gravity
  if (p.y > 0 || p.vy !== 0) {
    const grav = p.vy < -18 ? PLAYER_FAST_FALL_GRAVITY : PLAYER_GRAVITY;
    p.y += p.vy * dt;
    p.vy -= grav * dt;
    if (p.y <= 0) {
      p.y = 0;
      p.vy = 0;
      if (p.slideBuffer > 0) {
        p.slideTimer = PLAYER_SLIDE_DURATION;
        p.slideBuffer = 0;
        state.pendingSounds.push('slide');
        pushBurst(state, p.x, 0.12, 0, 0xfacc15, 6);
      }
    }
  }

  if (p.slideTimer > 0) {
    p.slideTimer = Math.max(0, p.slideTimer - dt);
  }

  // Smooth X tracking + banking tilt
  const targetX = LANE_X[p.lane];
  const dx = targetX - p.x;
  p.x += dx * Math.min(1, dt * PLAYER_LANE_LERP);
  p.tiltZ = Math.max(-0.34, Math.min(0.34, -dx * 0.16));

  // Forward run speed scales smoothly with level progress, power-ups, and events
  const progress = Math.min(1, state.distance / cfg.lengthMeters);
  let targetSpeed = cfg.baseSpeed + (cfg.maxSpeed - cfg.baseSpeed) * progress;
  if (state.endlessMode) {
    targetSpeed = cfg.maxSpeed + Math.min(14, (state.distance - cfg.lengthMeters) * 0.004);
  }
  if (p.speedBoostTimer > 0) targetSpeed *= 1.38;
  if (state.activeEvent?.kind === 'fire_drill') targetSpeed *= 1.16;
  if (p.stumbleTimer > 0) targetSpeed *= 0.78;

  state.runSpeed += (targetSpeed - state.runSpeed) * Math.min(1, dt * 6);
  const deltaZ = state.runSpeed * dt;
  state.worldScrollZ += deltaZ;
  state.distance += deltaZ / UNITS_PER_METER;
  state.score += deltaZ * (p.speedBoostTimer > 0 ? 1.8 : 1.0) * (1 + (state.level - 1) * 0.12);
  p.runCycle += dt * (state.runSpeed * 0.62);

  // Chaser teacher behind player (classic Subway Surfers visual tension)
  state.chaser.runCycle += dt * (state.runSpeed * 0.65);
  state.chaser.x += (p.x - state.chaser.x) * Math.min(1, dt * 7);
  if (p.stumbleTimer <= 0 && state.chaser.targetZ > -11.5) {
    state.chaser.targetZ = Math.max(-11.5, state.chaser.targetZ - dt * 2.2);
  }
  state.chaser.z += (state.chaser.targetZ - state.chaser.z) * Math.min(1, dt * 4);

  // Wing progression & banner updates
  const nextWing = computeWingForDistance(cfg, state.distance, state.endlessMode);
  if (nextWing !== state.wingId) {
    state.wingId = nextWing;
    state.wingName = WING_META[nextWing].name;
    state.wingBannerTimer = 2.6;
    state.wingBannerTitle = WING_META[nextWing].name.toUpperCase();
    state.wingBannerSub = WING_META[nextWing].subtitle;
    if (nextWing === 'principal_gate' && !state.boss.active && !state.boss.defeated) {
      activatePrincipalBoss(state, cfg);
    }
  }

  // Random funny events (outside boss defeat exit sprint)
  if (state.activeEvent) {
    state.activeEvent.remaining -= dt;
    if (state.activeEvent.remaining <= 0) state.activeEvent = null;
  } else if (state.exitGateZ === null && state.distance > 90) {
    state.eventTimer -= dt;
    if (state.eventTimer <= 0) {
      state.eventTimer = Math.max(9.5, 16 - state.level * 0.55);
      triggerRandomEvent(state);
    }
  }

  // Spawning obstacle rows
  if (state.exitGateZ === null) {
    state.spawnRowTimer -= dt;
    if (state.spawnRowTimer <= 0) {
      const intervalScale =
        state.activeEvent?.kind === 'hall_sweep'
          ? 0.78
          : state.boss.active
            ? 1.18
            : 1.0;
      state.spawnRowTimer = Math.max(0.42, cfg.spawnInterval * intervalScale);
      spawnTrackRow(state, cfg);
    }

    // Flying school homework / chalk projectiles
    state.projectileTimer -= dt;
    if (state.projectileTimer <= 0 && !state.boss.active) {
      const rateScale = state.activeEvent?.kind === 'pop_quiz' ? 0.45 : 1.0;
      state.projectileTimer = Math.max(0.65, cfg.projectileInterval * rateScale);
      const lane = ([-1, 0, 1] as LaneIndex[])[randInt(state, 0, 2)];
      const kind: ProjectileKind = nextRand(state) < 0.6 ? 'homework' : 'chalk';
      spawnProjectile(state, lane, kind, SPAWN_AHEAD_Z * 0.85, 14 + state.level * 1.4);
    }
  }

  // Principal Boss battle logic
  if (state.boss.active && !state.boss.defeated) {
    stepPrincipalBoss(state, cfg, dt);
  }

  // Exit Gate sequence after Principal defeat!
  if (state.exitGateZ !== null) {
    state.exitGateZ -= deltaZ;
    if (state.exitGateZ < 24) {
      state.exitGateOpen = Math.min(1, state.exitGateOpen + dt * 2.4);
    }
    if (state.exitGateZ <= 0.5) {
      state.levelClearDelay += dt;
      if (state.levelClearDelay >= 0.35) {
        if (state.level >= MAX_LEVEL) {
          finalizeEndState(state, 'victory', true);
        } else {
          finalizeEndState(state, 'level_complete', true);
        }
        return;
      }
    }
  }

  // Update obstacles & collision
  const playerHeight = p.slideTimer > 0 ? PLAYER_SLIDE_HEIGHT : PLAYER_STAND_HEIGHT;
  const playerTopY = p.y + playerHeight;
  for (const obs of state.obstacles) {
    obs.z -= (state.runSpeed + obs.speedZ) * dt;
    obs.phase += dt * 5;

    if (obs.hit || obs.smashed) continue;
    // Check Z overlap around player at z=0
    const halfD = obs.depth * 0.5 + 0.45;
    if (Math.abs(obs.z) < halfD && Math.abs(obs.x - p.x) < obs.width * 0.44 + 0.32) {
      let collided = false;
      if (obs.clearance === 'jump') {
        // Cleared if player feet are above obstacle top (with generous forgiveness)
        collided = p.y < obs.height - 0.16;
      } else if (obs.clearance === 'slide') {
        // Cleared if player head is below overhead bottom
        collided = playerTopY > obs.y + 0.08;
      } else {
        collided = true;
      }

      if (collided) {
        if (p.invisibleTimer > 0) {
          // Ghost student phases right through!
          continue;
        }
        if (p.shieldCharges > 0) {
          obs.smashed = true;
          applyPlayerHit(state, obs.x, obs.y, obs.z);
        } else {
          obs.hit = true;
          applyPlayerHit(state, obs.x, obs.y, obs.z);
          if (state.mode !== 'playing') return;
        }
      }
    }
  }
  state.obstacles = state.obstacles.filter((o) => !o.smashed && o.z > DESPAWN_BEHIND_Z);

  // Update projectiles & collision
  for (const proj of state.projectiles) {
    proj.z -= (state.runSpeed + proj.speedZ) * dt;
    if (proj.hit) continue;
    if (Math.abs(proj.z) < 1.0 && Math.abs(proj.x - p.x) < 0.95) {
      // Can jump over low chalk or slide under high homework? Keep dodging/jumping fair:
      const projTop = proj.y + 0.45;
      const projBottom = proj.y - 0.35;
      if (playerTopY > projBottom && p.y < projTop) {
        if (p.invisibleTimer > 0) continue;
        proj.hit = true;
        applyPlayerHit(state, proj.x, proj.y, proj.z);
        if (state.mode !== 'playing') return;
      }
    }
  }
  state.projectiles = state.projectiles.filter((pr) => !pr.hit && pr.z > DESPAWN_BEHIND_Z);

  // Update pickups & collection (with gentle magnet pull during Super Speed!)
  const magnetRadius = p.speedBoostTimer > 0 ? 4.2 : 1.35;
  for (const pk of state.pickups) {
    pk.z -= deltaZ;
    pk.phase += dt * 4.5;
    if (pk.collected) continue;

    if (p.speedBoostTimer > 0 && pk.z > -1 && pk.z < 12) {
      pk.x += (p.x - pk.x) * Math.min(1, dt * 10);
      pk.y += (p.y + 0.9 - pk.y) * Math.min(1, dt * 10);
    }

    if (Math.abs(pk.z) < 1.65 && Math.abs(pk.x - p.x) < magnetRadius && Math.abs(pk.y - (p.y + 0.85)) < 1.75) {
      pk.collected = true;
      collectPickup(state, pk.kind, pk.x, pk.y, pk.z);
    }
  }
  state.pickups = state.pickups.filter((pk) => !pk.collected && pk.z > DESPAWN_BEHIND_Z);

  // Update Pass Bomb Blasts flying toward THE PRINCIPAL
  for (const bolt of state.blasts) {
    bolt.z += bolt.speedZ * dt;
    if (state.boss.active && !state.boss.defeated) {
      bolt.x += (state.boss.x - bolt.x) * Math.min(1, dt * 12);
      if (bolt.z >= state.boss.z - 1.5) {
        bolt.hit = true;
        damagePrincipalBoss(state, cfg);
      }
    } else if (bolt.z > 80) {
      bolt.hit = true;
    }
  }
  state.blasts = state.blasts.filter((b) => !b.hit);

  if (Math.floor(state.score) > state.highScore) {
    state.highScore = Math.floor(state.score);
  }
}

function activatePrincipalBoss(state: GameState, cfg: SchoolLevelConfig): void {
  state.boss.active = true;
  state.boss.defeated = false;
  state.boss.hp = cfg.bossMaxHp;
  state.boss.maxHp = cfg.bossMaxHp;
  state.boss.lane = 0;
  state.boss.x = 0;
  state.boss.z = 26;
  state.boss.attackTimer = 1.4;
  state.boss.bombTimer = 1.6;
  state.boss.moveTimer = 1.0;
  state.pendingSounds.push('boss_alert');
}

function stepPrincipalBoss(state: GameState, cfg: SchoolLevelConfig, dt: number): void {
  const b = state.boss;
  b.moveTimer -= dt;
  if (b.moveTimer <= 0) {
    b.moveTimer = Math.max(0.65, 1.45 - cfg.level * 0.06);
    b.lane = ([-1, 0, 1] as LaneIndex[])[randInt(state, 0, 2)];
  }
  b.x += (LANE_X[b.lane] - b.x) * Math.min(1, dt * 6.5);

  b.attackTimer -= dt;
  if (b.attackTimer <= 0) {
    b.attackTimer = Math.max(0.75, 1.8 - cfg.level * 0.09);
    const projKind: ProjectileKind = nextRand(state) < 0.5 ? 'detention_orb' : 'homework';
    spawnProjectile(state, b.lane, projKind, b.z - 1.5, 16 + cfg.level * 1.5);
    if (cfg.level >= 5) {
      const altLane = b.lane === 0 ? (nextRand(state) < 0.5 ? -1 : 1) : 0;
      spawnProjectile(state, altLane as LaneIndex, 'chalk', b.z - 1.5, 15 + cfg.level * 1.3);
    }
  }

  // Spawn Pass Bombs regularly so player can actively blast THE PRINCIPAL!
  const pastLength = state.distance >= cfg.lengthMeters;
  b.bombTimer -= dt;
  if (b.bombTimer <= 0) {
    b.bombTimer = pastLength ? 1.45 : Math.max(2.1, 3.0 - cfg.level * 0.06);
    const lane = ([-1, 0, 1] as LaneIndex[])[randInt(state, 0, 2)];
    state.pickups.push({
      id: allocId(state),
      kind: 'pass_bomb',
      lane,
      x: LANE_X[lane],
      y: 1.1,
      z: SPAWN_AHEAD_Z * 0.62,
      collected: false,
      phase: 0,
    });
  }
}

function damagePrincipalBoss(state: GameState, cfg: SchoolLevelConfig): void {
  const b = state.boss;
  b.hp = Math.max(0, b.hp - 1);
  b.hitFlash = 0.28;
  state.score += 220 + cfg.level * 30;
  state.shakeTimer = 0.22;
  state.shakeIntensity = 0.34;
  state.pendingSounds.push('boss_hit');
  pushBurst(state, b.x, 2.2, b.z, 0xffd700, 18);

  if (b.hp <= 0) {
    b.defeated = true;
    b.active = false;
    state.score += 650 + cfg.level * 120;
    state.projectiles = [];
    state.obstacles = state.obstacles.filter((o) => o.z < 10);
    state.exitGateZ = 42;
    state.exitGateOpen = 0;
    state.levelClearDelay = 0;
    state.wingBannerTimer = 2.6;
    state.wingBannerTitle = 'THE PRINCIPAL DEFEATED!';
    state.wingBannerSub =
      cfg.level < MAX_LEVEL
        ? `Sprint out the Exit Gate to Level ${cfg.level + 1}!`
        : 'Burst through the Titan Exit Gate — YOU ESCAPED ALL 10 SCHOOLS!';
    pushBurst(state, b.x, 2.5, b.z, 0xff2e93, 24);
  }
}

function collectPickup(state: GameState, kind: PickupKind, x: number, y: number, z: number): void {
  const p = state.player;
  const partyMult = state.activeEvent?.kind === 'pizza_party' ? 2 : 1;

  switch (kind) {
    case 'samosa':
      state.snacksCollected += 1;
      state.combo = Math.min(12, state.combo + 1);
      state.comboTimer = 4.2;
      state.score += 25 * state.combo * partyMult;
      state.pendingSounds.push('pickup');
      pushBurst(state, x, y, z, 0xfacc15, 7);
      break;
    case 'pizza':
      state.snacksCollected += 1;
      state.combo = Math.min(12, state.combo + 1);
      state.comboTimer = 4.2;
      state.score += 40 * state.combo * partyMult;
      state.pendingSounds.push('pickup');
      pushBurst(state, x, y, z, 0xfb923c, 8);
      break;
    case 'energy':
      state.snacksCollected += 1;
      state.combo = Math.min(12, state.combo + 1);
      state.comboTimer = 4.5;
      state.score += 65 * state.combo * partyMult;
      if (p.hp < p.maxHp && state.snacksCollected % 10 === 0) {
        p.hp += 1;
      }
      state.pendingSounds.push('pickup');
      pushBurst(state, x, y, z, 0x22d3ee, 9);
      break;
    case 'speed':
      p.speedBoostTimer = 5.5;
      state.score += 100;
      state.pendingSounds.push('powerup');
      pushBurst(state, x, y, z, 0xfacc15, 14);
      break;
    case 'invisible':
      p.invisibleTimer = 5.0;
      state.score += 100;
      state.pendingSounds.push('powerup');
      pushBurst(state, x, y, z, 0xc084fc, 14);
      break;
    case 'shield':
      p.shieldCharges = Math.min(2, p.shieldCharges + 1);
      state.score += 100;
      state.pendingSounds.push('powerup');
      pushBurst(state, x, y, z, 0x22d3ee, 14);
      break;
    case 'pass_bomb':
      state.pendingSounds.push('powerup');
      state.blasts.push({
        id: allocId(state),
        x: p.x,
        y: p.y + 1.4,
        z: 1.0,
        speedZ: 56,
        hit: false,
      });
      pushBurst(state, x, y, z, 0xff2e93, 12);
      break;
  }
}

export function extractHudSnapshot(state: GameState): HudSnapshot {
  const cfg = getSchoolLevel(state.level);
  const progressRatio = state.endlessMode
    ? 1
    : Math.max(0, Math.min(1, state.distance / cfg.lengthMeters));

  return {
    mode: state.mode,
    level: cfg.level,
    maxUnlockedLevel: state.maxUnlockedLevel,
    schoolName: cfg.name,
    schoolTagline: cfg.tagline,
    schoolAccent: cfg.palette.accentCss,
    wingId: state.wingId,
    wingName: state.wingName,
    score: Math.floor(state.score),
    highScore: Math.floor(state.highScore),
    distanceMeters: Math.floor(state.distance),
    lengthMeters: cfg.lengthMeters,
    progressRatio,
    combo: state.combo,
    hp: state.player.hp,
    maxHp: state.player.maxHp,
    speedBoostRatio: Math.min(1, state.player.speedBoostTimer / 5.5),
    invisibleRatio: Math.min(1, state.player.invisibleTimer / 5.0),
    shieldCharges: state.player.shieldCharges,
    bossActive: state.boss.active && !state.boss.defeated,
    bossHp: state.boss.hp,
    bossMaxHp: state.boss.maxHp,
    activeEvent: state.activeEvent
      ? {
          title: state.activeEvent.title,
          subtitle: state.activeEvent.subtitle,
          ratio: Math.max(0, state.activeEvent.remaining / state.activeEvent.duration),
        }
      : null,
    wingBanner:
      state.wingBannerTimer > 0
        ? { title: state.wingBannerTitle, subtitle: state.wingBannerSub }
        : null,
    endlessMode: state.endlessMode,
    endSnapshot: state.endSnapshot,
  };
}
