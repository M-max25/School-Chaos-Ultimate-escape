import { Lock, Play, Volume2, VolumeX } from 'lucide-react';
import { getSchoolLevel, MAX_LEVEL, SCHOOL_LEVELS } from '../game/constants';

interface TitleScreenProps {
  selectedLevel: number;
  maxUnlockedLevel: number;
  highScore: number;
  muted: boolean;
  onSelectLevel: (level: number) => void;
  onStart: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  selectedLevel,
  maxUnlockedLevel,
  highScore,
  muted,
  onSelectLevel,
  onStart,
  onToggleMute,
}: TitleScreenProps) {
  const cfg = getSchoolLevel(selectedLevel);

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-7 select-none pointer-events-none"
      style={{
        background:
          'linear-gradient(95deg, rgba(16,6,33,0.92) 0%, rgba(16,6,33,0.68) 46%, rgba(16,6,33,0.16) 100%)',
      }}
    >
      {/* Top utility row */}
      <div className="flex items-center justify-between pointer-events-auto">
        <div className="flex items-center gap-3 px-3.5 py-1.5 rounded-xl bg-[#16092c]/90 border border-white/15">
          <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#FACC15]">
            Best Score
          </span>
          <span className="font-mono font-bold text-white text-sm">
            {highScore.toLocaleString()}
          </span>
          <span className="text-white/25">·</span>
          <span className="text-[11px] font-bold tracking-[0.12em] uppercase text-[#22D3EE]">
            Schools {maxUnlockedLevel}/{MAX_LEVEL}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="w-10 h-10 rounded-xl bg-[#16092c]/90 border border-white/15 text-white hover:border-[#22D3EE] transition-colors flex items-center justify-center cursor-pointer"
        >
          {muted ? <VolumeX className="w-5 h-5 text-white/60" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Left-anchored Hero & 10-School Selector (leaves 3D runner center/right unobstructed) */}
      <div className="max-w-[540px] my-auto flex flex-col gap-3.5 sm:gap-4 pointer-events-auto">
        <div className="inline-block w-fit">
          <div
            className="inline-block px-5 py-2.5 rounded-2xl bg-[#1c0b3a] border-2 border-dashed border-[#FF2E93] -rotate-1"
            style={{ boxShadow: '0 8px 0 rgba(10,3,22,0.85)' }}
          >
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-none">
              <span className="text-[#FACC15]">SCHOOL </span>
              <span className="text-[#22D3EE]">CHAOS 3D!</span>
            </h1>
          </div>
          <div className="mt-2 inline-block px-3.5 py-1 rounded-lg bg-[#FF2E93] text-white font-display font-bold text-xs sm:text-sm tracking-[0.12em] uppercase">
            THE ULTIMATE 10-SCHOOL ESCAPE
          </div>
        </div>

        {/* Selected School Preview Card + 10-Level Picker */}
        <div className="rounded-2xl bg-[#14082a]/92 border border-white/15 p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div>
              <div className="text-[11px] font-bold tracking-[0.14em] uppercase" style={{ color: cfg.palette.accentCss }}>
                Level {cfg.level} of {MAX_LEVEL} · {cfg.lengthMeters}m Campus
              </div>
              <div className="font-display text-lg sm:text-xl font-bold text-white leading-tight">
                {cfg.name}
              </div>
              <div className="text-xs text-white/70 mt-0.5">{cfg.tagline}</div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[10px] uppercase tracking-wider text-white/50 font-semibold">Speed</div>
              <div className="font-mono text-sm font-bold text-[#FACC15]">{cfg.baseSpeed}x</div>
            </div>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5" role="group" aria-label="Select School Level 1 to 10">
            {SCHOOL_LEVELS.map((lvl) => {
              const unlocked = lvl.level <= maxUnlockedLevel;
              const active = lvl.level === selectedLevel;
              return (
                <button
                  key={lvl.level}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectLevel(lvl.level)}
                  title={unlocked ? `Level ${lvl.level}: ${lvl.name}` : `Beat Level ${lvl.level - 1} to unlock`}
                  className={`h-8 rounded-lg font-mono text-xs font-bold flex items-center justify-center border transition-colors ${
                    active
                      ? 'bg-[#FF2E93] border-white text-white cursor-pointer'
                      : unlocked
                        ? 'bg-[#241145] border-white/20 text-white/90 hover:border-[#22D3EE] cursor-pointer'
                        : 'bg-[#110622] border-white/8 text-white/30 cursor-not-allowed'
                  }`}
                >
                  {unlocked ? lvl.level : <Lock className="w-3 h-3" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Crisp 3-Column Instructions */}
        <div className="grid grid-cols-3 gap-2.5 rounded-2xl bg-[#14082a]/90 border border-white/12 p-3 text-xs">
          <div>
            <div className="font-display font-bold text-[#22D3EE] mb-0.5">1. 3D Run &amp; Duck</div>
            <p className="text-white/75 leading-snug">
              Switch 3 lanes (<span className="text-white font-semibold">A/D</span>), jump desks (<span className="text-white font-semibold">W/Space</span>), slide under boards (<span className="text-white font-semibold">S</span>).
            </p>
          </div>
          <div>
            <div className="font-display font-bold text-[#FACC15] mb-0.5">2. Grab Snacks</div>
            <p className="text-white/75 leading-snug">
              Collect 3D samosas, pizza &amp; power-ups: Speed, Ghost &amp; Shield.
            </p>
          </div>
          <div>
            <div className="font-display font-bold text-[#FF2E93] mb-0.5">3. Beat 10 Schools</div>
            <p className="text-white/75 leading-snug">
              Blast THE PRINCIPAL at each Exit Gate to unlock bigger, harder schools!
            </p>
          </div>
        </div>

        {/* Primary CTA */}
        <div className="flex flex-wrap items-center gap-3.5">
          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-[#FF2E93] hover:bg-[#ff46a0] active:translate-y-0.5 text-white font-display font-bold text-lg tracking-wide cursor-pointer transition-colors"
            style={{ boxShadow: '0 6px 0 #9d174d' }}
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Start Level {cfg.level}</span>
          </button>
          <span className="text-xs text-white/70 font-medium">
            Press Enter or Space to sprint in
          </span>
        </div>
      </div>

      {/* Bottom control key hint */}
      <div className="text-[11px] sm:text-xs text-white/60 font-medium tracking-wide">
        A / D or Arrows Switch Lanes · W / Space Jump · S Slide / Fast-Fall · Swipe on Mobile · P Pause · M Mute
      </div>
    </div>
  );
}
