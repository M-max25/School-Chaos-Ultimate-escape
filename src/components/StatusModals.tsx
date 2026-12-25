import { ArrowRight, Home, Play, RotateCcw, Trophy } from 'lucide-react';
import { getSchoolLevel, MAX_LEVEL } from '../game/constants';
import type { HudSnapshot } from '../game/types';

interface StatusModalsProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onContinueEndless: () => void;
  onReturnTitle: () => void;
}

export function StatusModals({
  hud,
  onResume,
  onRestart,
  onNextLevel,
  onContinueEndless,
  onReturnTitle,
}: StatusModalsProps) {
  const snap = hud.endSnapshot;
  const nextSchool = snap && snap.level < MAX_LEVEL ? getSchoolLevel(snap.level + 1) : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0b0418]/80 select-none"
    >
      {hud.mode === 'paused' && (
        <div className="w-full max-w-sm rounded-3xl bg-[#180a30] border-2 border-white/20 p-6 text-center">
          <div className="text-xs font-bold tracking-[0.14em] uppercase text-[#22D3EE] mb-1">
            Level {hud.level} of {MAX_LEVEL}
          </div>
          <h2 className="font-display text-3xl font-bold text-white">PAUSED</h2>
          <p className="text-sm text-white/75 mt-1">
            {hud.schoolName} · {hud.distanceMeters}m / {hud.lengthMeters}m
          </p>

          <div className="grid grid-cols-2 gap-3 my-5">
            <div className="rounded-2xl bg-[#100622] border border-white/10 p-3">
              <div className="text-[11px] uppercase tracking-wider text-white/55 font-semibold">Score</div>
              <div className="font-mono text-xl font-bold text-white">{hud.score.toLocaleString()}</div>
            </div>
            <div className="rounded-2xl bg-[#100622] border border-white/10 p-3">
              <div className="text-[11px] uppercase tracking-wider text-white/55 font-semibold">Best</div>
              <div className="font-mono text-xl font-bold text-[#FACC15]">{hud.highScore.toLocaleString()}</div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-3 rounded-2xl bg-[#22D3EE] hover:bg-[#38e1fa] text-[#0b0418] font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Resume Escape</span>
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="py-2.5 rounded-xl bg-[#27124d] hover:bg-[#341a66] text-white font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart</span>
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="py-2.5 rounded-xl bg-[#27124d] hover:bg-[#341a66] text-white font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Schools</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {hud.mode === 'level_complete' && snap && (
        <div className="w-full max-w-md rounded-3xl bg-[#180a30] border-2 border-[#34D399] p-6 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#34D399]/20 text-[#34D399] font-display font-bold text-xs tracking-wider uppercase mb-2">
            <Trophy className="w-3.5 h-3.5" />
            <span>Level {snap.level} Escaped!</span>
          </div>
          <h2 className="font-display text-3xl font-bold text-white">SCHOOL CLEARED!</h2>
          <p className="text-sm text-white/75 mt-1">
            You outran THE PRINCIPAL and burst out of {snap.schoolName}!
          </p>

          <div className="grid grid-cols-3 gap-2.5 my-4">
            <div className="rounded-2xl bg-[#100622] border border-white/10 p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-white/55">Score</div>
              <div className="font-mono text-lg font-bold text-white">{snap.score.toLocaleString()}</div>
            </div>
            <div className="rounded-2xl bg-[#100622] border border-white/10 p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-white/55">Snacks</div>
              <div className="font-mono text-lg font-bold text-[#FACC15]">{snap.snacksCollected}</div>
            </div>
            <div className="rounded-2xl bg-[#100622] border border-white/10 p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-white/55">Distance</div>
              <div className="font-mono text-lg font-bold text-[#22D3EE]">{snap.distanceMeters}m</div>
            </div>
          </div>

          {nextSchool && (
            <div className="rounded-2xl bg-[#230e48] border border-white/15 p-3.5 mb-5 text-left">
              <div
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: nextSchool.palette.accentCss }}
              >
                Next Bigger School · Level {nextSchool.level} of {MAX_LEVEL}
              </div>
              <div className="font-display text-lg font-bold text-white mt-0.5">{nextSchool.name}</div>
              <div className="text-xs text-white/75 mt-0.5">
                {nextSchool.lengthMeters}m Campus · Speed {nextSchool.baseSpeed}x · {nextSchool.tagline}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onNextLevel}
              className="w-full py-3.5 rounded-2xl bg-[#FF2E93] hover:bg-[#ff46a0] text-white font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
              style={{ boxShadow: '0 5px 0 #9d174d' }}
            >
              <span>Enter Level {snap.level + 1}: {nextSchool?.name}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="py-2.5 rounded-xl bg-[#27124d] hover:bg-[#341a66] text-white font-semibold text-sm cursor-pointer"
            >
              Back to School Select
            </button>
          </div>
        </div>
      )}

      {hud.mode === 'victory' && snap && (
        <div className="w-full max-w-md rounded-3xl bg-[#1b0936] border-2 border-[#FFD700] p-6 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFD700]/20 text-[#FFD700] font-display font-bold text-xs tracking-wider uppercase mb-2">
            <Trophy className="w-4 h-4" />
            <span>All 10 Schools Conquered!</span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FFD700]">
            ULTIMATE ESCAPE!
          </h2>
          <p className="text-sm text-white/80 mt-1.5">
            You defeated THE PRINCIPAL at Level 10 — {snap.schoolName}! You are the School Chaos 3D Legend!
          </p>

          <div className="grid grid-cols-2 gap-3 my-5">
            <div className="rounded-2xl bg-[#100622] border border-white/10 p-3">
              <div className="text-[11px] uppercase tracking-wider text-white/55">Final Score</div>
              <div className="font-mono text-2xl font-bold text-white">{snap.score.toLocaleString()}</div>
            </div>
            <div className="rounded-2xl bg-[#100622] border border-white/10 p-3">
              <div className="text-[11px] uppercase tracking-wider text-white/55">Best Score</div>
              <div className="font-mono text-2xl font-bold text-[#FFD700]">{snap.highScore.toLocaleString()}</div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onContinueEndless}
              className="w-full py-3.5 rounded-2xl bg-[#FFD700] hover:bg-[#ffe14d] text-[#140726] font-display font-bold text-base cursor-pointer"
            >
              Play Endless Overdrive
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="py-2.5 rounded-xl bg-[#27124d] hover:bg-[#341a66] text-white font-semibold text-sm cursor-pointer"
              >
                Replay Level 10
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="py-2.5 rounded-xl bg-[#27124d] hover:bg-[#341a66] text-white font-semibold text-sm cursor-pointer"
              >
                School Select
              </button>
            </div>
          </div>
        </div>
      )}

      {hud.mode === 'gameover' && snap && (
        <div className="w-full max-w-sm rounded-3xl bg-[#1c092a] border-2 border-[#FF2E93] p-6 text-center">
          <div className="text-xs font-bold tracking-[0.14em] uppercase text-[#FF2E93] mb-1">
            Detention Caught You!
          </div>
          <h2 className="font-display text-3xl font-bold text-white">BUSTED!</h2>
          <p className="text-sm text-white/75 mt-1">
            Level {snap.level} · {snap.schoolName} ({snap.distanceMeters}m / {snap.lengthMeters}m)
          </p>

          <div className="grid grid-cols-2 gap-3 my-5">
            <div className="rounded-2xl bg-[#100622] border border-white/10 p-3">
              <div className="text-[11px] uppercase tracking-wider text-white/55">Score</div>
              <div className="font-mono text-xl font-bold text-white">{snap.score.toLocaleString()}</div>
              {snap.isNewBest && (
                <div className="text-[10px] font-bold text-[#FACC15] mt-0.5 uppercase">New Best!</div>
              )}
            </div>
            <div className="rounded-2xl bg-[#100622] border border-white/10 p-3">
              <div className="text-[11px] uppercase tracking-wider text-white/55">Best</div>
              <div className="font-mono text-xl font-bold text-[#FACC15]">{snap.highScore.toLocaleString()}</div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-3.5 rounded-2xl bg-[#FF2E93] hover:bg-[#ff46a0] text-white font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
              style={{ boxShadow: '0 5px 0 #9d174d' }}
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry Level {snap.level}</span>
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="py-2.5 rounded-xl bg-[#27124d] hover:bg-[#341a66] text-white font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>School Select</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
