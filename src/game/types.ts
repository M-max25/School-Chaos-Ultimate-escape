export type GameMode = 'title' | 'playing' | 'paused' | 'level_complete' | 'gameover' | 'victory';

export type LaneIndex = -1 | 0 | 1;

export type SchoolWingId =
  | 'entrance'
  | 'classrooms'
  | 'science_lab'
  | 'library'
  | 'cafeteria'
  | 'gymnasium'
  | 'principal_gate';

export interface SchoolLevelConfig {
  level: number;
  name: string;
  tagline: string;
  lengthMeters: number;
  bossStartMeters: number;
  baseSpeed: number; // world Z units per second
  maxSpeed: number;
  spawnInterval: number; // seconds between obstacle rows
  movingObstacleChance: number;
  doubleBlockChance: number;
  projectileInterval: number;
  bossMaxHp: number;
  wings: SchoolWingId[];
  palette: {
    skyHex: number;
    fogHex: number;
    wallHex: number;
    wallAccentHex: number;
    floorA: string;
    floorB: string;
    neonHex: number;
    lockerHex: number;
    accentCss: string;
  };
}

export type ObstacleKind =
  | 'desk' // jump over
  | 'acid_spill' // jump over
  | 'wet_cone' // jump over
  | 'hurdle' // jump over
  | 'overhead_board' // slide under
  | 'lab_pipes' // slide under
  | 'giant_eraser' // slide under (hovering)
  | 'locker_tower' // full lane blocker - switch lanes
  | 'lunch_cart' // full lane moving blocker - switch lanes
  | 'teacher_patrol'; // full lane teacher - switch lanes

export type ObstacleClearance = 'jump' | 'slide' | 'dodge';

export interface Obstacle3D {
  id: number;
  kind: ObstacleKind;
  clearance: ObstacleClearance;
  lane: LaneIndex;
  x: number;
  y: number;
  z: number; // distance ahead of player (positive = in front, 0 = player Z, negative = behind)
  width: number;
  height: number;
  depth: number;
  speedZ: number; // extra approaching speed (for carts / patrol teachers)
  hit: boolean;
  smashed: boolean;
  phase: number;
}

export type PickupKind =
  | 'samosa'
  | 'pizza'
  | 'energy'
  | 'speed'
  | 'invisible'
  | 'shield'
  | 'pass_bomb';

export interface Pickup3D {
  id: number;
  kind: PickupKind;
  lane: LaneIndex;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  phase: number;
}

export type ProjectileKind = 'homework' | 'chalk' | 'detention_orb';

export interface Projectile3D {
  id: number;
  kind: ProjectileKind;
  lane: LaneIndex;
  x: number;
  y: number;
  z: number;
  speedZ: number;
  rotSpeed: number;
  hit: boolean;
}

export interface BlastBolt3D {
  id: number;
  x: number;
  y: number;
  z: number;
  speedZ: number;
  hit: boolean;
}

export interface BurstEvent3D {
  id: number;
  x: number;
  y: number;
  z: number;
  color: number;
  count: number;
}

export type RandomEventKind = 'pop_quiz' | 'fire_drill' | 'pizza_party' | 'bell_rang' | 'hall_sweep';

export interface ActiveEvent {
  kind: RandomEventKind;
  title: string;
  subtitle: string;
  remaining: number;
  duration: number;
}

export type SoundCue =
  | 'pickup'
  | 'powerup'
  | 'jump'
  | 'slide'
  | 'lane'
  | 'hit'
  | 'shield_break'
  | 'boss_hit'
  | 'boss_alert'
  | 'event'
  | 'level_clear'
  | 'victory'
  | 'gameover';

export interface Player3DState {
  lane: LaneIndex;
  x: number;
  y: number; // vertical height off floor (0 = grounded)
  vy: number;
  slideTimer: number; // > 0 means ducking/sliding
  jumpBuffer: number;
  slideBuffer: number;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  speedBoostTimer: number;
  invisibleTimer: number;
  shieldCharges: number;
  stumbleTimer: number;
  runCycle: number;
  tiltZ: number;
}

export interface ChaserState {
  active: boolean;
  lane: LaneIndex;
  x: number;
  z: number; // negative (behind player), moves closer when player stumbles
  targetZ: number;
  runCycle: number;
}

export interface Boss3DState {
  active: boolean;
  defeated: boolean;
  lane: LaneIndex;
  x: number;
  z: number; // positive (ahead of player)
  hp: number;
  maxHp: number;
  attackTimer: number;
  bombTimer: number;
  hitFlash: number;
  moveTimer: number;
}

export interface Input3DState {
  moveLeftJustPressed: boolean;
  moveRightJustPressed: boolean;
  jumpJustPressed: boolean;
  slideJustPressed: boolean;
}

export interface EndRunSnapshot {
  score: number;
  highScore: number;
  isNewBest: boolean;
  level: number;
  schoolName: string;
  nextSchoolName: string | null;
  distanceMeters: number;
  lengthMeters: number;
  snacksCollected: number;
  bossDefeated: boolean;
}

export interface GameState {
  mode: GameMode;
  rngState: number;
  nextId: number;
  elapsed: number;
  level: number; // 1 to 10
  maxUnlockedLevel: number;
  endlessMode: boolean;

  distance: number; // meters progressed in current school
  worldScrollZ: number; // total Z units traveled
  runSpeed: number; // current world Z units/sec
  score: number;
  highScore: number;
  combo: number;
  comboTimer: number;
  snacksCollected: number;

  wingId: SchoolWingId;
  wingName: string;
  wingBannerTimer: number;
  wingBannerTitle: string;
  wingBannerSub: string;

  exitGateZ: number | null; // approaches as player finishes level
  exitGateOpen: number; // 0 -> 1 door burst animation
  levelClearDelay: number;

  player: Player3DState;
  chaser: ChaserState;
  boss: Boss3DState;

  obstacles: Obstacle3D[];
  pickups: Pickup3D[];
  projectiles: Projectile3D[];
  blasts: BlastBolt3D[];
  bursts: BurstEvent3D[];

  spawnRowTimer: number;
  projectileTimer: number;
  eventTimer: number;
  activeEvent: ActiveEvent | null;

  shakeTimer: number;
  shakeIntensity: number;
  damageFlash: number;
  pendingSounds: SoundCue[];
  endSnapshot: EndRunSnapshot | null;
}

export interface HudSnapshot {
  mode: GameMode;
  level: number;
  maxUnlockedLevel: number;
  schoolName: string;
  schoolTagline: string;
  schoolAccent: string;
  wingId: SchoolWingId;
  wingName: string;
  score: number;
  highScore: number;
  distanceMeters: number;
  lengthMeters: number;
  progressRatio: number;
  combo: number;
  hp: number;
  maxHp: number;
  speedBoostRatio: number;
  invisibleRatio: number;
  shieldCharges: number;
  bossActive: boolean;
  bossHp: number;
  bossMaxHp: number;
  activeEvent: { title: string; subtitle: string; ratio: number } | null;
  wingBanner: { title: string; subtitle: string } | null;
  endlessMode: boolean;
  endSnapshot: EndRunSnapshot | null;
}
