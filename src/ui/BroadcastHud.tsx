import React from 'react';
import {
  Volume2,
  VolumeX,
  Bot,
  User,
  HelpCircle,
  ClipboardList,
  Gamepad2,
} from 'lucide-react';
import type { BaseIndex, HudSnapshot } from '../game/types';

export interface BroadcastHudProps {
  hud: HudSnapshot;
  onToggleMute: () => void;
  onToggleAutoField: () => void;
  onOpenControls: () => void;
  onOpenBoxScore: () => void;
  onSelectRunner?: (base: BaseIndex) => void;
  showTouchControls?: boolean;
  onToggleTouchControls?: () => void;
}

function PipRow({
  label,
  count,
  max,
  activeClass,
}: {
  label: string;
  count: number;
  max: number;
  activeClass: string;
}) {
  return (
    <div className="flex items-center gap-1">
      <span className="font-pixel text-[8px] sm:text-[9px] text-slate-400 w-3 text-center">
        {label}
      </span>
      <div className="flex items-center gap-1">
        {Array.from({ length: max }).map((_, idx) => {
          const lit = idx < count;
          return (
            <span
              key={idx}
              className={`w-2 h-2 sm:w-2.5 sm:h-2.5 border border-black/80 transition-colors ${
                lit ? activeClass : 'bg-slate-800/90'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}

function StatBar({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  const pct = Math.max(8, Math.min(100, value));
  return (
    <div className="flex items-center gap-1">
      <span className="font-pixel text-[7px] text-slate-400 w-6">{label}</span>
      <div className="w-10 sm:w-12 h-1.5 bg-slate-900 border border-slate-700 overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export const BroadcastHud: React.FC<BroadcastHudProps> = ({
  hud,
  onToggleMute,
  onToggleAutoField,
  onOpenControls,
  onOpenBoxScore,
  onSelectRunner,
  showTouchControls,
  onToggleTouchControls,
}) => {
  const staminaPct = Math.max(0, Math.min(100, Math.round(hud.pitcherStamina)));
  const staminaColor =
    staminaPct > 55
      ? 'bg-emerald-400'
      : staminaPct > 28
        ? 'bg-amber-400'
        : 'bg-rose-500';

  const handleBaseClick = (base: BaseIndex, occupied: boolean) => {
    if (!occupied || !onSelectRunner) return;
    onSelectRunner(base);
  };

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 px-2 pt-2 sm:px-3 sm:pt-3 flex flex-col gap-1.5">
      <div className="flex items-start justify-between gap-2 w-full max-w-6xl mx-auto">
        {/* Left/Center: 16-bit Broadcast Scorebug */}
        <div className="pointer-events-auto flex flex-wrap items-stretch gap-1.5 sm:gap-2">
          {/* Scoreboard + Inning + Count + Bases */}
          <div className="pixel-border bg-[#11182C]/95 backdrop-blur-xs flex items-stretch divide-x divide-slate-700/80">
            {/* Teams & Runs */}
            <div className="flex flex-col justify-center min-w-[92px] sm:min-w-[112px]">
              {/* Away */}
              <div
                className={`flex items-center justify-between px-2 py-1 gap-2 ${
                  hud.isTop ? 'bg-white/8' : ''
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-1.5 h-3.5 shrink-0 border border-black/60"
                    style={{ backgroundColor: hud.awayTeam.accent }}
                  />
                  <span className="font-pixel text-[10px] sm:text-[11px] tracking-wider text-slate-100">
                    {hud.awayTeam.abbr}
                  </span>
                  {hud.isTop && (
                    <span className="w-1.5 h-1.5 bg-amber-300 animate-pulse" />
                  )}
                </div>
                <span className="font-pixel text-[11px] sm:text-xs text-amber-300 tabular-nums">
                  {hud.awayScore}
                </span>
              </div>

              {/* Home */}
              <div
                className={`flex items-center justify-between px-2 py-1 gap-2 border-t border-slate-800 ${
                  !hud.isTop ? 'bg-white/8' : ''
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-1.5 h-3.5 shrink-0 border border-black/60"
                    style={{ backgroundColor: hud.homeTeam.accent }}
                  />
                  <span className="font-pixel text-[10px] sm:text-[11px] tracking-wider text-slate-100">
                    {hud.homeTeam.abbr}
                  </span>
                  {!hud.isTop && (
                    <span className="w-1.5 h-1.5 bg-amber-300 animate-pulse" />
                  )}
                </div>
                <span className="font-pixel text-[11px] sm:text-xs text-amber-300 tabular-nums">
                  {hud.homeScore}
                </span>
              </div>
            </div>

            {/* Inning + Base Diamond */}
            <div className="flex items-center gap-2 px-2 py-1">
              <div className="flex flex-col items-center justify-center min-w-[26px]">
                <span
                  className={`text-[10px] leading-none ${
                    hud.isTop ? 'text-amber-300' : 'text-sky-300'
                  }`}
                >
                  {hud.isTop ? '▲' : '▼'}
                </span>
                <span className="font-pixel text-xs sm:text-sm text-white leading-tight mt-0.5">
                  {hud.inning}
                </span>
              </div>

              {/* Interactive Mini 3-Base Diamond */}
              <div
                className="relative w-10 h-9 sm:w-11 sm:h-10 shrink-0"
                title="Bases (tap runner to select)"
              >
                {/* 2B (top) */}
                <button
                  type="button"
                  onClick={() => handleBaseClick(2, hud.bases[1])}
                  aria-label="Second Base"
                  className={`absolute left-1/2 top-0.5 -translate-x-1/2 w-3.5 h-3.5 rotate-45 border transition-transform ${
                    hud.bases[1]
                      ? 'bg-amber-400 border-amber-100 shadow-[0_0_8px_rgba(251,191,36,0.9)] cursor-pointer active:scale-90'
                      : 'bg-slate-800 border-slate-600 cursor-default'
                  } ${
                    hud.selectedRunnerBase === 2
                      ? 'ring-2 ring-cyan-300 ring-offset-1 ring-offset-[#11182C]'
                      : ''
                  }`}
                />
                {/* 3B (left) */}
                <button
                  type="button"
                  onClick={() => handleBaseClick(3, hud.bases[2])}
                  aria-label="Third Base"
                  className={`absolute left-0.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rotate-45 border transition-transform ${
                    hud.bases[2]
                      ? 'bg-amber-400 border-amber-100 shadow-[0_0_8px_rgba(251,191,36,0.9)] cursor-pointer active:scale-90'
                      : 'bg-slate-800 border-slate-600 cursor-default'
                  } ${
                    hud.selectedRunnerBase === 3
                      ? 'ring-2 ring-cyan-300 ring-offset-1 ring-offset-[#11182C]'
                      : ''
                  }`}
                />
                {/* 1B (right) */}
                <button
                  type="button"
                  onClick={() => handleBaseClick(1, hud.bases[0])}
                  aria-label="First Base"
                  className={`absolute right-0.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rotate-45 border transition-transform ${
                    hud.bases[0]
                      ? 'bg-amber-400 border-amber-100 shadow-[0_0_8px_rgba(251,191,36,0.9)] cursor-pointer active:scale-90'
                      : 'bg-slate-800 border-slate-600 cursor-default'
                  } ${
                    hud.selectedRunnerBase === 1
                      ? 'ring-2 ring-cyan-300 ring-offset-1 ring-offset-[#11182C]'
                      : ''
                  }`}
                />
                {/* Home plate subtle dot */}
                <span className="absolute left-1/2 bottom-0.5 -translate-x-1/2 w-1.5 h-1.5 rotate-45 bg-slate-500/70 pointer-events-none" />
              </div>
            </div>

            {/* B-S-O Pip Lights */}
            <div className="flex flex-col justify-center gap-0.5 px-2 py-1">
              <PipRow
                label="B"
                count={hud.balls}
                max={3}
                activeClass="bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.95)]"
              />
              <PipRow
                label="S"
                count={hud.strikes}
                max={2}
                activeClass="bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.95)]"
              />
              <PipRow
                label="O"
                count={hud.outs}
                max={2}
                activeClass="bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.95)]"
              />
            </div>
          </div>

          {/* Batter & Pitcher Card (compact on mobile, full on sm+) */}
          <div className="hidden md:flex pixel-border bg-[#11182C]/92 px-2.5 py-1.5 items-center gap-3">
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-1.5">
                <span className="font-pixel text-[9px] text-amber-300">AB</span>
                <span className="font-pixel text-[10px] text-white tracking-wide">
                  {hud.currentBatter.name}
                </span>
                <span className="font-retro text-xs px-1 bg-slate-800 text-slate-300 leading-none">
                  {hud.currentBatter.bats}HB
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <StatBar
                  label="CON"
                  value={hud.currentBatter.contact}
                  color="bg-sky-400"
                />
                <StatBar
                  label="POW"
                  value={hud.currentBatter.power}
                  color="bg-rose-400"
                />
                <StatBar
                  label="SPD"
                  value={hud.currentBatter.speed}
                  color="bg-emerald-400"
                />
              </div>
            </div>

            <div className="h-7 w-px bg-slate-700/80" />

            <div className="flex flex-col gap-1 min-w-[66px]">
              <div className="flex items-center justify-between">
                <span className="font-pixel text-[8px] text-slate-400">STM</span>
                <span className="font-pixel text-[8px] text-slate-200 tabular-nums">
                  {staminaPct}%
                </span>
              </div>
              <div className="w-full h-2 bg-slate-900 border border-slate-700 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${staminaColor}`}
                  style={{ width: `${staminaPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Quick Action Icons */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            title={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
            className="pixel-border bg-[#11182C]/92 hover:bg-slate-800 active:translate-y-px p-1.5 sm:p-2 text-slate-200 transition-colors cursor-pointer"
          >
            {hud.muted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleAutoField}
            title={
              hud.autoFielding
                ? 'Auto-Fielding ON (tap for Manual)'
                : 'Manual Fielding (tap for Auto)'
            }
            className={`pixel-border px-2 py-1.5 sm:py-2 flex items-center gap-1 active:translate-y-px transition-colors cursor-pointer ${
              hud.autoFielding
                ? 'bg-emerald-950/90 text-emerald-300'
                : 'bg-[#11182C]/92 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {hud.autoFielding ? (
              <Bot className="w-4 h-4" />
            ) : (
              <User className="w-4 h-4" />
            )}
            <span className="hidden sm:inline font-pixel text-[8px]">
              {hud.autoFielding ? 'AUTO' : 'MAN'}
            </span>
          </button>

          {onToggleTouchControls && (
            <button
              type="button"
              onClick={onToggleTouchControls}
              title="Toggle On-Screen Controls"
              className={`pixel-border p-1.5 sm:p-2 active:translate-y-px transition-colors cursor-pointer ${
                showTouchControls
                  ? 'bg-sky-950/90 text-sky-300'
                  : 'bg-[#11182C]/92 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenControls}
            title="Controls"
            className="pixel-border bg-[#11182C]/92 hover:bg-slate-800 active:translate-y-px p-1.5 sm:p-2 text-slate-200 transition-colors cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-sky-300" />
          </button>

          <button
            type="button"
            onClick={onOpenBoxScore}
            title="Box Score"
            className="pixel-border bg-[#11182C]/92 hover:bg-slate-800 active:translate-y-px p-1.5 sm:p-2 text-slate-200 transition-colors cursor-pointer"
          >
            <ClipboardList className="w-4 h-4 text-amber-300" />
          </button>
        </div>
      </div>

      {/* Secondary Row: Compact Mobile Batter Strip + Last Pitch Speed Toast */}
      <div className="flex items-center justify-between gap-2 w-full max-w-6xl mx-auto">
        {/* Compact mobile batter + stamina pill */}
        <div className="md:hidden pixel-border bg-[#11182C]/88 px-2 py-1 flex items-center gap-2">
          <span className="font-pixel text-[8px] text-white truncate max-w-[115px]">
            {hud.currentBatter.name}
          </span>
          <span className="font-retro text-xs text-slate-400 leading-none">
            C{hud.currentBatter.contact} P{hud.currentBatter.power}
          </span>
          <div className="w-10 h-1.5 bg-slate-900 border border-slate-700 overflow-hidden">
            <div
              className={`h-full ${staminaColor}`}
              style={{ width: `${staminaPct}%` }}
            />
          </div>
        </div>

        {/* Last Pitch Toast */}
        {hud.lastPitchText ? (
          <div className="ml-auto pixel-border bg-[#0D1528]/92 px-2.5 py-1 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-sky-400" />
            <span className="font-pixel text-[9px] sm:text-[10px] text-sky-200 tracking-wide">
              {hud.lastPitchText}
            </span>
          </div>
        ) : (
          <div />
        )}
      </div>
    </header>
  );
};
