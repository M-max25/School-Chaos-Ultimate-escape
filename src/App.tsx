import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { StatusModals } from './components/StatusModals';
import { TitleScreen } from './components/TitleScreen';
import { gameAudio } from './game/audio';
import { MAX_LEVEL } from './game/constants';
import {
  advanceToNextLevel,
  continueEndlessRun,
  createInitialGameState,
  extractHudSnapshot,
  loadHighScore,
  loadUnlockedLevel,
  startLevelRun,
  stepGame,
} from './game/rules';
import { SchoolRunner3D } from './game/scene3d';
import type { GameState, HudSnapshot, Input3DState } from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SchoolRunner3D | null>(null);
  const stateRef = useRef<GameState | null>(null);

  if (!stateRef.current) {
    const unlocked = loadUnlockedLevel();
    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const paramLevel = params ? parseInt(params.get('level') || '1', 10) : 1;
    const startLvl =
      Number.isFinite(paramLevel) && paramLevel >= 1 && paramLevel <= MAX_LEVEL ? paramLevel : 1;
    stateRef.current = createInitialGameState(
      Date.now() & 0xfffffff,
      loadHighScore(),
      startLvl,
      Math.max(unlocked, startLvl),
    );
  }

  const inputRef = useRef<Input3DState>({
    moveLeftJustPressed: false,
    moveRightJustPressed: false,
    jumpJustPressed: false,
    slideJustPressed: false,
  });

  const [muted, setMuted] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(() => extractHudSnapshot(stateRef.current!));

  const syncHudNow = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    document.body.dataset.state = s.mode;
    setHud(extractHudSnapshot(s));
  }, []);

  const clearInputs = useCallback(() => {
    inputRef.current.moveLeftJustPressed = false;
    inputRef.current.moveRightJustPressed = false;
    inputRef.current.jumpJustPressed = false;
    inputRef.current.slideJustPressed = false;
  }, []);

  const handleSelectLevel = useCallback(
    (level: number) => {
      const s = stateRef.current;
      if (!s || s.mode !== 'title') return;
      if (level > s.maxUnlockedLevel) return;
      s.level = Math.max(1, Math.min(MAX_LEVEL, level));
      syncHudNow();
    },
    [syncHudNow],
  );

  const handleStart = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    gameAudio.unlock();
    clearInputs();
    startLevelRun(s, s.level, false);
    engineRef.current?.focusCanvas();
    syncHudNow();
  }, [clearInputs, syncHudNow]);

  const handleNextLevel = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    gameAudio.unlock();
    clearInputs();
    advanceToNextLevel(s);
    engineRef.current?.focusCanvas();
    syncHudNow();
  }, [clearInputs, syncHudNow]);

  const handlePause = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    if (s.mode === 'playing') {
      s.mode = 'paused';
      clearInputs();
      syncHudNow();
    } else if (s.mode === 'paused') {
      s.mode = 'playing';
      clearInputs();
      engineRef.current?.focusCanvas();
      syncHudNow();
    }
  }, [clearInputs, syncHudNow]);

  const handleContinueEndless = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    gameAudio.unlock();
    clearInputs();
    continueEndlessRun(s);
    engineRef.current?.focusCanvas();
    syncHudNow();
  }, [clearInputs, syncHudNow]);

  const handleReturnTitle = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    clearInputs();
    const best = Math.max(s.highScore, loadHighScore());
    const unlocked = Math.max(s.maxUnlockedLevel, loadUnlockedLevel());
    const fresh = createInitialGameState((s.rngState + 31337) >>> 0, best, s.level, unlocked);
    Object.assign(s, fresh);
    syncHudNow();
  }, [clearInputs, syncHudNow]);

  const handleToggleMute = useCallback(() => {
    setMuted(gameAudio.toggleMute());
  }, []);

  const handleMoveLeft = useCallback(() => {
    inputRef.current.moveLeftJustPressed = true;
  }, []);

  const handleMoveRight = useCallback(() => {
    inputRef.current.moveRightJustPressed = true;
  }, []);

  const handleJump = useCallback(() => {
    inputRef.current.jumpJustPressed = true;
  }, []);

  const handleSlide = useCallback(() => {
    inputRef.current.slideJustPressed = true;
  }, []);

  const handlersRef = useRef({
    handleStart,
    handleNextLevel,
    handlePause,
    handleToggleMute,
    clearInputs,
  });
  handlersRef.current = {
    handleStart,
    handleNextLevel,
    handlePause,
    handleToggleMute,
    clearInputs,
  };

  useEffect(() => {
    const container = mountRef.current;
    const state = stateRef.current;
    if (!container || !state) return;

    const engine = new SchoolRunner3D(container, state.level);
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startLevelRun(state, state.level, false);
    }
    document.body.dataset.state = state.mode;
    setHud(extractHudSnapshot(state));

    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      engine.resize(rect.width || window.innerWidth, rect.height || window.innerHeight);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const cur = stateRef.current;
      if (!cur) return;

      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }

      if (cur.mode === 'title' && (code === 'Enter' || code === 'Space')) {
        handlersRef.current.handleStart();
        return;
      }
      if (cur.mode === 'level_complete' && (code === 'Enter' || code === 'Space')) {
        handlersRef.current.handleNextLevel();
        return;
      }

      if (code === 'KeyP' || code === 'Escape') {
        if (cur.mode === 'playing' || cur.mode === 'paused') {
          handlersRef.current.handlePause();
          return;
        }
      }

      if (code === 'KeyM' && !e.repeat) {
        handlersRef.current.handleToggleMute();
        return;
      }

      if (cur.mode === 'playing' && !e.repeat) {
        if (code === 'ArrowLeft' || code === 'KeyA') {
          inputRef.current.moveLeftJustPressed = true;
        } else if (code === 'ArrowRight' || code === 'KeyD') {
          inputRef.current.moveRightJustPressed = true;
        } else if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
          inputRef.current.jumpJustPressed = true;
        } else if (code === 'ArrowDown' || code === 'KeyS' || code === 'ShiftLeft' || code === 'ShiftRight') {
          inputRef.current.slideJustPressed = true;
        }
      }
    };

    // Classic Subway Surfers Touch Swipe Controls on the 3D viewport
    let touchStartX = 0;
    let touchStartY = 0;
    let touchSwiped = false;

    const onTouchStart = (e: TouchEvent) => {
      if (state.mode !== 'playing' || e.touches.length === 0) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchSwiped = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (state.mode !== 'playing' || touchSwiped || e.touches.length === 0) return;
      const dx = e.touches[0].clientX - touchStartX;
      const dy = e.touches[0].clientY - touchStartY;
      if (Math.abs(dx) < 28 && Math.abs(dy) < 28) return;
      touchSwiped = true;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) inputRef.current.moveLeftJustPressed = true;
        else inputRef.current.moveRightJustPressed = true;
      } else {
        if (dy < 0) inputRef.current.jumpJustPressed = true;
        else inputRef.current.slideJustPressed = true;
      }
    };

    const onBlur = () => handlersRef.current.clearInputs();

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onBlur);
    container.addEventListener('touchstart', onTouchStart, { passive: true });
    container.addEventListener('touchmove', onTouchMove, { passive: true });

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let hudAccum = 0;
    let lastMode = state.mode;
    let lastHp = state.player.hp;
    let lastLevel = state.level;
    let lastWing = state.wingId;
    let lastBossHp = state.boss.hp;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      stepGame(state, inputRef.current, rawDt);
      inputRef.current.moveLeftJustPressed = false;
      inputRef.current.moveRightJustPressed = false;
      inputRef.current.jumpJustPressed = false;
      inputRef.current.slideJustPressed = false;

      if (state.pendingSounds.length > 0) {
        for (const snd of state.pendingSounds) {
          gameAudio.play(snd);
        }
        state.pendingSounds.length = 0;
      }

      engine.render(state, rawDt);

      hudAccum += rawDt;
      const discrete =
        state.mode !== lastMode ||
        state.player.hp !== lastHp ||
        state.level !== lastLevel ||
        state.wingId !== lastWing ||
        state.boss.hp !== lastBossHp;

      if (discrete || (state.mode === 'playing' && hudAccum >= 0.16)) {
        hudAccum = 0;
        lastMode = state.mode;
        lastHp = state.player.hp;
        lastLevel = state.level;
        lastWing = state.wingId;
        lastBossHp = state.boss.hp;
        document.body.dataset.state = state.mode;
        setHud(extractHudSnapshot(state));
      }

      if (engine.isSoftwareGl) {
        frameId = engine.afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (engine.isSoftwareGl) {
      engine.render(state, 0.016);
      frameId = engine.afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onBlur);
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  return (
    <main
      className="relative w-full h-full overflow-hidden bg-[#120822]"
      data-mode={hud.mode}
      data-level={hud.level}
      data-school={hud.schoolName}
      data-score={hud.score}
      data-distance={hud.distanceMeters}
      data-wing={hud.wingId}
      data-hp={hud.hp}
    >
      {/* Isolated WebGL canvas mount container (never re-created on HUD state changes) */}
      <div ref={mountRef} className="w-full h-full" />

      {hud.mode === 'title' && (
        <TitleScreen
          selectedLevel={hud.level}
          maxUnlockedLevel={hud.maxUnlockedLevel}
          highScore={hud.highScore}
          muted={muted}
          onSelectLevel={handleSelectLevel}
          onStart={handleStart}
          onToggleMute={handleToggleMute}
        />
      )}

      {hud.mode === 'playing' && (
        <GameHud
          hud={hud}
          muted={muted}
          onPause={handlePause}
          onToggleMute={handleToggleMute}
          onMoveLeft={handleMoveLeft}
          onMoveRight={handleMoveRight}
          onJump={handleJump}
          onSlide={handleSlide}
        />
      )}

      {(hud.mode === 'paused' ||
        hud.mode === 'level_complete' ||
        hud.mode === 'gameover' ||
        hud.mode === 'victory') && (
        <StatusModals
          hud={hud}
          onResume={handlePause}
          onRestart={handleStart}
          onNextLevel={handleNextLevel}
          onContinueEndless={handleContinueEndless}
          onReturnTitle={handleReturnTitle}
        />
      )}
    </main>
  );
}
