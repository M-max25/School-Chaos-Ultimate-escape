import assert from 'node:assert/strict';
import test from 'node:test';
import { getSchoolLevel, LANE_X, MAX_LEVEL, SCHOOL_LEVELS } from './constants';
import {
  advanceToNextLevel,
  continueEndlessRun,
  createInitialGameState,
  makeObstacle,
  startLevelRun,
  stepGame,
} from './rules';
import type { Input3DState } from './types';

function idleInput(): Input3DState {
  return {
    moveLeftJustPressed: false,
    moveRightJustPressed: false,
    jumpJustPressed: false,
    slideJustPressed: false,
  };
}

test('levels 1 through 10 each define a unique, progressively bigger and harder school', () => {
  assert.equal(SCHOOL_LEVELS.length, MAX_LEVEL);
  assert.equal(MAX_LEVEL, 10);

  const names = new Set<string>();
  for (let lvl = 1; lvl <= MAX_LEVEL; lvl++) {
    const cfg = getSchoolLevel(lvl);
    assert.equal(cfg.level, lvl);
    assert.ok(!names.has(cfg.name), `Duplicate school name at level ${lvl}`);
    names.add(cfg.name);

    if (lvl > 1) {
      const prev = getSchoolLevel(lvl - 1);
      assert.ok(cfg.lengthMeters > prev.lengthMeters, `Level ${lvl} should be longer than ${lvl - 1}`);
      assert.ok(cfg.baseSpeed > prev.baseSpeed, `Level ${lvl} should be faster than ${lvl - 1}`);
      assert.ok(cfg.spawnInterval < prev.spawnInterval, `Level ${lvl} should spawn tighter rows`);
      assert.ok(cfg.doubleBlockChance > prev.doubleBlockChance, `Level ${lvl} should be denser`);
    }
  }
});

test('3-lane switching moves cleanly across left (-1), center (0), and right (+1) lanes', () => {
  const state = createInitialGameState(42, 0, 1, 1);
  startLevelRun(state, 1);
  assert.equal(state.player.lane, 0);

  stepGame(state, { ...idleInput(), moveLeftJustPressed: true }, 0.016);
  assert.equal(state.player.lane, -1);

  // Pressing left again stays clamped at -1
  stepGame(state, { ...idleInput(), moveLeftJustPressed: true }, 0.016);
  assert.equal(state.player.lane, -1);

  // Move right twice to reach lane +1
  stepGame(state, { ...idleInput(), moveRightJustPressed: true }, 0.016);
  assert.equal(state.player.lane, 0);
  stepGame(state, { ...idleInput(), moveRightJustPressed: true }, 0.016);
  assert.equal(state.player.lane, 1);

  for (let i = 0; i < 20; i++) {
    stepGame(state, idleInput(), 0.016);
  }
  assert.ok(Math.abs(state.player.x - LANE_X[1]) < 0.15, 'player X smoothly converges to lane +1');
});

test('3D jump cleanly vaults over desks and acid spills without damage', () => {
  const state = createInitialGameState(101, 0, 2, 2);
  startLevelRun(state, 2);
  state.player.invulnTimer = 0;
  state.obstacles = [makeObstacle(state, 'desk', 0, 4.5)];
  state.spawnRowTimer = 99;
  const startHp = state.player.hp;

  stepGame(state, { ...idleInput(), jumpJustPressed: true }, 0.016);
  assert.ok(state.player.vy > 10, 'jump velocity launches upward');

  for (let i = 0; i < 40; i++) {
    stepGame(state, idleInput(), 0.016);
  }
  assert.equal(state.player.hp, startHp, 'jumping over 3D desk takes zero damage');
});

test('3D slide and mid-air fast-fall slam cleanly duck under overhead chalkboards and lab pipes', () => {
  const state = createInitialGameState(202, 0, 4, 4);
  startLevelRun(state, 4);
  state.player.invulnTimer = 0;
  state.spawnRowTimer = 99;
  state.obstacles = [makeObstacle(state, 'overhead_board', 0, 5.5)];
  const startHp = state.player.hp;

  // Trigger jump then mid-air slide (Subway Surfers fast-fall slam into slide!)
  stepGame(state, { ...idleInput(), jumpJustPressed: true }, 0.016);
  stepGame(state, idleInput(), 0.016);
  assert.ok(state.player.y > 0.1);
  stepGame(state, { ...idleInput(), slideJustPressed: true }, 0.016);
  assert.ok(state.player.vy <= -20, 'mid-air slide triggers fast-fall slam');

  for (let i = 0; i < 35; i++) {
    stepGame(state, idleInput(), 0.016);
  }
  assert.equal(state.player.hp, startHp, 'fast-fall slide clears overhead board safely');
});

test('hitting a tall locker tower hurts unless shielded or invisible', () => {
  const state = createInitialGameState(303, 0, 1, 1);
  startLevelRun(state, 1);
  state.player.invulnTimer = 0;
  state.spawnRowTimer = 99;
  state.obstacles = [makeObstacle(state, 'locker_tower', 0, 1.0)];

  stepGame(state, idleInput(), 0.02);
  assert.equal(state.player.hp, state.player.maxHp - 1, 'unprotected impact reduces HP by 1');

  // Now equip Homework Shield and smash through a locker tower for +60 bonus
  state.player.invulnTimer = 0;
  state.player.shieldCharges = 1;
  const beforeScore = state.score;
  const beforeHp = state.player.hp;
  state.obstacles = [makeObstacle(state, 'locker_tower', 0, 1.0)];
  stepGame(state, idleInput(), 0.02);
  assert.equal(state.player.hp, beforeHp, 'Homework Shield protects player HP');
  assert.equal(state.player.shieldCharges, 0, 'Shield consumes 1 charge');
  assert.ok(state.score >= beforeScore + 60, 'Shield smash awards bonus points');

  // Invisible student phases safely through obstacles
  state.player.invulnTimer = 0;
  state.player.invisibleTimer = 3.0;
  state.obstacles = [makeObstacle(state, 'locker_tower', 0, 1.0)];
  stepGame(state, idleInput(), 0.02);
  assert.equal(state.player.hp, beforeHp, 'Invisible student phases through without damage');
});

test('defeating THE PRINCIPAL opens Exit Gate, completes Level 1, and advances to bigger Level 2 school', () => {
  const state = createInitialGameState(404, 0, 1, 1);
  startLevelRun(state, 1);
  const lvl1 = getSchoolLevel(1);

  // Jump straight to boss threshold
  state.distance = lvl1.bossStartMeters + 1;
  state.spawnRowTimer = 99;
  stepGame(state, idleInput(), 0.02);
  assert.equal(state.boss.active, true, 'Principal Boss activates at bossStartMeters');
  assert.equal(state.boss.hp, lvl1.bossMaxHp);

  // Fire enough Pass Bombs right into the player to blast THE PRINCIPAL
  for (let shot = 0; shot < lvl1.bossMaxHp; shot++) {
    state.pickups.push({
      id: 9000 + shot,
      kind: 'pass_bomb',
      lane: 0,
      x: 0,
      y: 0.9,
      z: 0.2,
      collected: false,
      phase: 0,
    });
    for (let f = 0; f < 40; f++) {
      state.player.invulnTimer = 1;
      stepGame(state, idleInput(), 0.02);
    }
  }

  assert.equal(state.boss.defeated, true, 'Principal Boss defeated');
  assert.ok(state.exitGateZ !== null || state.mode === 'level_complete', 'Exit Gate sequence triggered');

  // Sprint through the open Exit Gate
  for (let f = 0; f < 160 && state.mode === 'playing'; f++) {
    stepGame(state, idleInput(), 0.02);
  }
  assert.equal(state.mode, 'level_complete', 'Beating Level 1 enters level_complete');
  assert.equal(state.maxUnlockedLevel, 2, 'Level 2 school is unlocked');
  assert.equal(state.endSnapshot?.nextSchoolName, getSchoolLevel(2).name);

  // Advance to Level 2 carrying score
  const lvl1Score = state.score;
  advanceToNextLevel(state);
  assert.equal(state.mode, 'playing');
  assert.equal(state.level, 2);
  assert.equal(state.distance, 0);
  assert.ok(state.score >= lvl1Score, 'score carries forward to next bigger school');
});

test('beating Level 10 crowns Ultimate Champion victory and unlocks Endless Mode', () => {
  const state = createInitialGameState(505, 0, 10, 10);
  startLevelRun(state, 10);
  const lvl10 = getSchoolLevel(10);
  state.distance = lvl10.bossStartMeters + 2;
  state.spawnRowTimer = 99;
  stepGame(state, idleInput(), 0.02);
  assert.equal(state.boss.active, true);

  // Set boss HP to 1 and blast final Pass Bomb
  state.boss.hp = 1;
  state.pickups.push({
    id: 9999,
    kind: 'pass_bomb',
    lane: 0,
    x: 0,
    y: 0.9,
    z: 0.2,
    collected: false,
    phase: 0,
  });

  for (let f = 0; f < 200 && state.mode === 'playing'; f++) {
    state.player.invulnTimer = 1;
    stepGame(state, idleInput(), 0.02);
  }
  assert.equal(state.mode, 'victory', 'Beating Level 10 triggers Ultimate Champion victory');
  assert.equal(state.endSnapshot?.level, 10);

  continueEndlessRun(state);
  assert.equal(state.mode, 'playing');
  assert.equal(state.endlessMode, true);
});

test('losing all hearts triggers Game Over and records high score', () => {
  const state = createInitialGameState(606, 50, 3, 3);
  startLevelRun(state, 3);
  state.score = 1420;
  state.player.hp = 1;
  state.player.invulnTimer = 0;
  state.spawnRowTimer = 99;
  state.obstacles = [makeObstacle(state, 'lunch_cart', 0, 0.8)];

  stepGame(state, idleInput(), 0.02);
  assert.equal(state.mode, 'gameover');
  assert.ok(state.highScore >= 1420);
  assert.equal(state.endSnapshot?.isNewBest, true);
  assert.equal(state.endSnapshot?.schoolName, getSchoolLevel(3).name);
});
