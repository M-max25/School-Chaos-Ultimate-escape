import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Heart, Pause, Shield, Sparkles, Volume2, VolumeX, Zap } from 'lucide-react';
import { MAX_LEVEL } from '../game/constants';
import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onJump: () => void;
  onSlide: () => void;
}

export function GameHud({
  hud,
  muted,
  onPause,
  onToggleMute,
  onMoveLeft,
  onMoveRight,
  onJump,
  onSlide,
}: GameHudProps) {
  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top HUD Bar */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: Hearts + School Level + Active Power-Ups */}
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#120724]/88 border border-white/15 w-fit">
            <div className="flex items-center gap-1" aria-label={`Health ${hud.hp} of ${hud.maxHp}`}>
              {Array.from({ length: hud.maxHp }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 sm:w-5 sm:h-5 ${
                    i < hud.hp ? 'text-[#FF2E93] fill-[#FF2E93]' : 'text-white/20'
                  }`}
                />
              ))}
            </div>
            <span className="text-white/25">|</span>
            <span
              className="font-mono font-bold text-xs sm:text-sm"
              style={{ color: hud.schoolAccent }}
            >
              LVL {hud.level}/{MAX_LEVEL}
            </span>
          </div>

          <div className="px-2.5 py-1 rounded-lg bg-[#120724]/82 border border-white/10 w-fit max-w-[220px] sm:max-w-[300px]">
            <div className="font-display font-bold text-xs sm:text-sm text-white truncate">
              {hud.schoolName}
            </div>
            <div className="text-[10px] sm:text-xs text-white/65 truncate">
              {hud.wingName} · {hud.distanceMeters}m
            </div>
          </div>

          {/* Active Power-Up Bars */}
          {(hud.speedBoostRatio > 0 || hud.invisibleRatio > 0 || hud.shieldCharges > 0) && (
            <div className="flex flex-col gap-1 mt-0.5">
              {hud.speedBoostRatio > 0 && (
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#120724]/90 border border-[#FACC15]/50 w-fit">
                  <Zap className="w-3.5 h-3.5 text-[#FACC15]" />
                  <span className="text-[10px] font-bold text-[#FACC15] uppercase">Speed</span>
                  <div className="w-16 h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-[#FACC15]"
                      style={{ width: `${Math.round(hud.speedBoostRatio * 100)}%` }}
                    />
                  </div>
                </div>
              )}
              {hud.invisibleRatio > 0 && (
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#120724]/90 border border-[#C084FC]/50 w-fit">
                  <Sparkles className="w-3.5 h-3.5 text-[#C084FC]" />
                  <span className="text-[10px] font-bold text-[#C084FC] uppercase">Ghost</span>
                  <div className="w-16 h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-[#C084FC]"
                      style={{ width: `${Math.round(hud.invisibleRatio * 100)}%` }}
                    />
                  </div>
                </div>
              )}
              {hud.shieldCharges > 0 && (
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#120724]/90 border border-[#22D3EE]/50 w-fit">
                  <Shield className="w-3.5 h-3.5 text-[#22D3EE]" />
                  <span className="text-[10px] font-bold text-[#22D3EE] uppercase">
                    Shield ×{hud.shieldCharges}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top-Center: School Escape Progress OR Principal Boss HP Bar + Banners */}
        <div className="hidden md:flex flex-col items-center gap-2 max-w-[380px] w-full">
          {hud.bossActive ? (
            <div className="w-full rounded-xl bg-[#240826]/92 border-2 border-[#FF2E93] px-3.5 py-2">
              <div className="flex items-center justify-between text-xs font-display font-bold mb-1">
                <span className="text-[#FF2E93] tracking-wider uppercase">THE PRINCIPAL</span>
                <span className="font-mono text-[#FACC15]">
                  {hud.bossHp} / {hud.bossMaxHp} HP · Grab Pass Bombs!
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-black/50 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#FF2E93] to-[#FACC15]"
                  style={{ width: `${Math.round((hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="w-full rounded-xl bg-[#120724]/88 border border-white/15 px-3.5 py-2">
              <div className="flex items-center justify-between text-[11px] font-bold tracking-wider uppercase mb-1">
                <span className="text-white/80">
                  {hud.endlessMode ? 'Endless Overdrive' : `Level ${hud.level} Escape`}
                </span>
                <span className="font-mono" style={{ color: hud.schoolAccent }}>
                  {hud.distanceMeters}m / {hud.lengthMeters}m
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.round(hud.progressRatio * 100)}%`,
                    backgroundColor: hud.schoolAccent,
                  }}
                />
              </div>
            </div>
          )}

          {hud.activeEvent && (
            <div className="w-full rounded-xl bg-[#240a3d]/92 border border-[#FACC15] px-3.5 py-1.5 text-center">
              <div className="font-display font-bold text-xs text-[#FACC15] tracking-wider uppercase">
                {hud.activeEvent.title}
              </div>
              <div className="text-[11px] text-white/85">{hud.activeEvent.subtitle}</div>
            </div>
          )}

          {!hud.activeEvent && hud.wingBanner && (
            <div className="rounded-xl bg-[#16092e]/92 border border-white/20 px-4 py-1.5 text-center">
              <div className="font-display font-bold text-xs tracking-wider uppercase text-white">
                {hud.wingBanner.title}
              </div>
              <div className="text-[11px] text-white/75">{hud.wingBanner.subtitle}</div>
            </div>
          )}
        </div>

        {/* Top-Right: Score + Combo + Mute/Pause */}
        <div className="flex items-start gap-2 pointer-events-auto shrink-0">
          <div className="px-3 py-1.5 rounded-xl bg-[#120724]/88 border border-white/15 text-right">
            <div className="flex items-baseline justify-end gap-1.5">
              {hud.combo > 1 && (
                <span className="font-mono text-xs font-bold text-[#FACC15]">×{hud.combo}</span>
              )}
              <span className="font-mono font-bold text-base sm:text-xl text-white leading-none">
                {hud.score.toLocaleString()}
              </span>
            </div>
            <div className="font-mono text-[10px] text-white/55 mt-0.5">
              BEST {hud.highScore.toLocaleString()}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#120724]/88 border border-white/15 text-white hover:border-[#22D3EE] flex items-center justify-center cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-white/60" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause game (P)"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#120724]/88 border border-white/15 text-white hover:border-[#FF2E93] flex items-center justify-center cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Compact Progress Bar / Boss Bar */}
      <div className="md:hidden w-full max-w-[340px] mx-auto mt-1">
        {hud.bossActive ? (
          <div className="rounded-lg bg-[#240826]/90 border border-[#FF2E93] px-2.5 py-1">
            <div className="flex justify-between text-[10px] font-bold text-[#FF2E93]">
              <span>THE PRINCIPAL</span>
              <span className="font-mono text-[#FACC15]">{hud.bossHp}/{hud.bossMaxHp} HP</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-black/50 mt-0.5 overflow-hidden">
              <div
                className="h-full bg-[#FF2E93]"
                style={{ width: `${Math.round((hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="w-full h-1.5 rounded-full bg-[#120724]/80 border border-white/15 overflow-hidden">
            <div
              className="h-full"
              style={{
                width: `${Math.round(hud.progressRatio * 100)}%`,
                backgroundColor: hud.schoolAccent,
              }}
            />
          </div>
        )}
      </div>

      {/* Bottom Controls: Subtle Desktop Hint / Ergonomic Mobile Tactile Lane+Jump+Slide Dock */}
      <div className="mt-auto">
        <div className="hidden md:flex justify-center">
          <div className="px-4 py-1.5 rounded-xl bg-[#120724]/82 border border-white/12 text-xs text-white/75 flex items-center gap-2.5">
            <span><strong className="text-white">A / D</strong> Switch Lanes</span>
            <span className="text-white/25">·</span>
            <span><strong className="text-[#22D3EE]">W / SPACE</strong> Jump</span>
            <span className="text-white/25">·</span>
            <span><strong className="text-[#FACC15]">S / DOWN</strong> Slide / Slam</span>
          </div>
        </div>

        {/* Mobile Tactile Subway Surfers Buttons (in addition to screen swipe!) */}
        <div className="flex md:hidden items-end justify-between gap-2 pb-1 pointer-events-auto">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Switch left lane"
              onPointerDown={(e) => {
                e.preventDefault();
                onMoveLeft();
              }}
              className="w-14 h-14 rounded-2xl bg-[#14082a]/90 border-2 border-[#22D3EE]/70 text-white active:bg-[#22D3EE]/30 flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              aria-label="Switch right lane"
              onPointerDown={(e) => {
                e.preventDefault();
                onMoveRight();
              }}
              className="w-14 h-14 rounded-2xl bg-[#14082a]/90 border-2 border-[#22D3EE]/70 text-white active:bg-[#22D3EE]/30 flex items-center justify-center cursor-pointer"
            >
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Slide under obstacles"
              onPointerDown={(e) => {
                e.preventDefault();
                onSlide();
              }}
              className="w-16 h-14 rounded-2xl bg-[#14082a]/90 border-2 border-[#FACC15]/80 text-[#FACC15] active:bg-[#FACC15]/30 flex flex-col items-center justify-center font-display font-bold text-[10px] cursor-pointer"
            >
              <ArrowDown className="w-5 h-5" />
              <span>SLIDE</span>
            </button>
            <button
              type="button"
              aria-label="Jump over obstacles"
              onPointerDown={(e) => {
                e.preventDefault();
                onJump();
              }}
              className="w-16 h-14 rounded-2xl bg-[#FF2E93]/92 border-2 border-white/80 text-white active:bg-[#ff56a8] flex flex-col items-center justify-center font-display font-bold text-[10px] cursor-pointer"
            >
              <ArrowUp className="w-5 h-5" />
              <span>JUMP</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
