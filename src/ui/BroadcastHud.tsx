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

const TEAM_PORTRAITS: Record<string, string> = {
  'metro-stars': './assets/portrait-0.png',
  'crimson-sox': './assets/portrait-1.png',
  'jade-dragons': './assets/portrait-2.png',
};

function getBatterPortrait(teamId: string): string {
  return TEAM_PORTRAITS[teamId] ?? './assets/portrait-0.png';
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
    <div className="flex items-center gap-1.5">
      <span className="font-sports text-[10px] sm:text-[11px] text-[#B8CCF0] w-3 text-center leading-none">
        {label}
      </span>
      <div className="flex items-center gap-1">
        {Array.from({ length: max }).map((_, idx) => {
          const lit = idx < count;
          return (
            <span
              key={idx}
              className={`w-2.5 h-2.5 rounded-full border transition-all ${
                lit
                  ? `${activeClass} border-white/80`
                  : 'bg-[#09142B] border-[#263F73]'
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
      <span className="font-hud font-bold text-[10px] text-[#3B517E] w-6 leading-none">
        {label}
      </span>
      <div className="w-11 sm:w-12 h-2 rounded-xs bg-[#D8E0EF] border border-[#0E224D]/40 overflow-hidden">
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
      ? 'bg-gradient-to-r from-[#10B981] to-[#34D399]'
      : staminaPct > 28
        ? 'bg-gradient-to-r from-[#F59E0B] to-[#FCD34D]'
        : 'bg-gradient-to-r from-[#DC2626] to-[#FB7185]';

  const battingTeam = hud.isTop ? hud.awayTeam : hud.homeTeam;
  const batterPortrait = getBatterPortrait(battingTeam.id);

  const handleBaseClick = (base: BaseIndex, occupied: boolean) => {
    if (!occupied || !onSelectRunner) return;
    onSelectRunner(base);
  };

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 px-2 pt-2 sm:px-3 sm:pt-2.5 flex flex-col gap-1.5">
      <div className="flex items-start justify-between gap-2 w-full max-w-6xl mx-auto">
        {/* Top-Left + Top-Center-Left Broadcast Cluster */}
        <div className="pointer-events-auto flex flex-wrap items-stretch gap-2">
          {/* Top-Left Authentic Baseball 9 TV Broadcast Scorebug */}
          <div className="sports-panel rounded-lg bg-[#FAF8F0] text-[#0D1E42] flex items-stretch overflow-hidden">
            {/* Teams & Bold Russo One Scores */}
            <div className="flex flex-col justify-center min-w-[104px] sm:min-w-[122px]">
              {/* Away */}
              <div
                className={`flex items-center justify-between px-2 py-1 gap-2 ${
                  hud.isTop ? 'bg-[#FFF5CC]' : 'bg-[#FAF8F0]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-1.5 h-4 rounded-xs shrink-0 border border-[#0B1938]/50"
                    style={{ backgroundColor: hud.awayTeam.accent }}
                  />
                  <span className="font-sports text-xs sm:text-sm tracking-wide text-[#0D1E42] leading-none">
                    {hud.awayTeam.abbr}
                  </span>
                  {hud.isTop && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E69D00] animate-pulse" />
                  )}
                </div>
                <span className="font-sports text-sm sm:text-base text-[#0D1E42] tabular-nums leading-none min-w-[18px] text-right">
                  {hud.awayScore}
                </span>
              </div>

              {/* Home */}
              <div
                className={`flex items-center justify-between px-2 py-1 gap-2 border-t border-[#CFD7E6] ${
                  !hud.isTop ? 'bg-[#FFF5CC]' : 'bg-[#FAF8F0]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-1.5 h-4 rounded-xs shrink-0 border border-[#0B1938]/50"
                    style={{ backgroundColor: hud.homeTeam.accent }}
                  />
                  <span className="font-sports text-xs sm:text-sm tracking-wide text-[#0D1E42] leading-none">
                    {hud.homeTeam.abbr}
                  </span>
                  {!hud.isTop && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E69D00] animate-pulse" />
                  )}
                </div>
                <span className="font-sports text-sm sm:text-base text-[#0D1E42] tabular-nums leading-none min-w-[18px] text-right">
                  {hud.homeScore}
                </span>
              </div>
            </div>

            {/* Deep Navy Inning + Interactive 3-Base Diamond */}
            <div className="bg-gradient-to-b from-[#16367A] to-[#0D214D] text-white flex items-center gap-2 px-2.5 py-1 border-l-2 border-[#081533]">
              <div className="flex flex-col items-center justify-center min-w-[24px]">
                <span className="text-[11px] leading-none text-[#FFD447] drop-shadow-[0_1px_0_#071128]">
                  {hud.isTop ? '▲' : '▼'}
                </span>
                <span className="font-sports text-base sm:text-lg text-white leading-none mt-0.5 tabular-nums">
                  {hud.inning}
                </span>
              </div>

              {/* Interactive Crisp 3-Base Diamond */}
              <div
                className="relative w-10 h-9 sm:w-11 sm:h-10 shrink-0"
                title="Bases (tap runner to select)"
              >
                {/* Subtle diamond baselines */}
                <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rotate-45 border border-white/25" />

                {/* 2B (top) */}
                <button
                  type="button"
                  onClick={() => handleBaseClick(2, hud.bases[1])}
                  aria-label="Second Base"
                  className={`absolute left-1/2 top-0.5 -translate-x-1/2 w-3.5 h-3.5 rotate-45 border-[1.5px] transition-transform ${
                    hud.bases[1]
                      ? 'bg-[#FFD447] border-white shadow-[0_0_9px_rgba(255,212,71,0.95)] cursor-pointer active:scale-90'
                      : 'bg-[#1D3B7A] border-[#5D80C4] cursor-default'
                  } ${
                    hud.selectedRunnerBase === 2
                      ? 'ring-2 ring-cyan-300 ring-offset-1 ring-offset-[#0D214D]'
                      : ''
                  }`}
                />
                {/* 3B (left) */}
                <button
                  type="button"
                  onClick={() => handleBaseClick(3, hud.bases[2])}
                  aria-label="Third Base"
                  className={`absolute left-0.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rotate-45 border-[1.5px] transition-transform ${
                    hud.bases[2]
                      ? 'bg-[#FFD447] border-white shadow-[0_0_9px_rgba(255,212,71,0.95)] cursor-pointer active:scale-90'
                      : 'bg-[#1D3B7A] border-[#5D80C4] cursor-default'
                  } ${
                    hud.selectedRunnerBase === 3
                      ? 'ring-2 ring-cyan-300 ring-offset-1 ring-offset-[#0D214D]'
                      : ''
                  }`}
                />
                {/* 1B (right) */}
                <button
                  type="button"
                  onClick={() => handleBaseClick(1, hud.bases[0])}
                  aria-label="First Base"
                  className={`absolute right-0.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rotate-45 border-[1.5px] transition-transform ${
                    hud.bases[0]
                      ? 'bg-[#FFD447] border-white shadow-[0_0_9px_rgba(255,212,71,0.95)] cursor-pointer active:scale-90'
                      : 'bg-[#1D3B7A] border-[#5D80C4] cursor-default'
                  } ${
                    hud.selectedRunnerBase === 1
                      ? 'ring-2 ring-cyan-300 ring-offset-1 ring-offset-[#0D214D]'
                      : ''
                  }`}
                />
                {/* Home plate dot */}
                <span className="absolute left-1/2 bottom-0.5 -translate-x-1/2 w-1.5 h-1.5 rotate-45 bg-white/65 pointer-events-none" />
              </div>
            </div>

            {/* Glowing B / S / O Dots */}
            <div className="bg-[#0B1B3E] flex flex-col justify-center gap-0.5 px-2.5 py-1 border-l border-[#234284]">
              <PipRow
                label="B"
                count={hud.balls}
                max={3}
                activeClass="bg-[#22D68A] shadow-[0_0_7px_rgba(34,214,138,0.95)]"
              />
              <PipRow
                label="S"
                count={hud.strikes}
                max={2}
                activeClass="bg-[#FF3B5C] shadow-[0_0_7px_rgba(255,59,92,0.95)]"
              />
              <PipRow
                label="O"
                count={hud.outs}
                max={2}
                activeClass="bg-[#FFD447] shadow-[0_0_7px_rgba(255,212,71,0.95)]"
              />
            </div>
          </div>

          {/* Top-Center-Left Compact Matchup Strip (Desktop / Tablet) */}
          <div className="hidden md:flex sports-panel rounded-lg bg-[#FAF8F0] text-[#0D1E42] px-2.5 py-1.5 items-center gap-2.5">
            {/* Batter Pixel Portrait */}
            <div
              className="w-10 h-10 rounded-md border-2 overflow-hidden shrink-0 shadow-inner"
              style={{
                borderColor: battingTeam.cap,
                backgroundColor: battingTeam.cap,
              }}
            >
              <img
                src={batterPortrait}
                alt={hud.currentBatter.name}
                className="pixel-canvas w-full h-full object-cover"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded-xs bg-[#0E2457] font-sports text-[9px] text-[#FFD447] leading-none">
                  AB
                </span>
                <span className="font-sports text-xs text-[#0D1E42] tracking-wide leading-none">
                  {hud.currentBatter.name}
                </span>
                <span className="font-hud font-bold text-[10px] px-1.5 py-0.5 rounded-xs bg-[#DCE4F4] text-[#173575] leading-none">
                  {hud.currentBatter.bats}HB
                </span>
              </div>
              <div className="flex items-center gap-2">
                <StatBar
                  label="CON"
                  value={hud.currentBatter.contact}
                  color="bg-[#0284C7]"
                />
                <StatBar
                  label="POW"
                  value={hud.currentBatter.power}
                  color="bg-[#E11D48]"
                />
                <StatBar
                  label="SPD"
                  value={hud.currentBatter.speed}
                  color="bg-[#059669]"
                />
              </div>
            </div>

            <div className="h-8 w-px bg-[#CFD7E6]" />

            {/* Pitcher Stamina Meter */}
            <div className="flex flex-col gap-1 min-w-[70px]">
              <div className="flex items-center justify-between">
                <span className="font-hud font-bold text-[10px] text-[#3B517E] leading-none">
                  STM
                </span>
                <span className="font-sports text-[11px] text-[#0D1E42] tabular-nums leading-none">
                  {staminaPct}%
                </span>
              </div>
              <div className="w-full h-2.5 rounded-xs bg-[#0E224D] border border-[#081533] overflow-hidden p-px">
                <div
                  className={`h-full rounded-[1px] transition-all duration-300 ${staminaColor}`}
                  style={{ width: `${staminaPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Top-Right Compact Sports Utility Buttons */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            title={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
            className="sports-btn rounded-md bg-gradient-to-b from-[#1A3B82] to-[#0E224D] p-1.5 sm:p-2 text-white cursor-pointer"
          >
            {hud.muted ? (
              <VolumeX className="w-4 h-4 text-[#FB7185]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#34D399]" />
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
            className={`sports-btn rounded-md px-2 py-1.5 sm:py-2 flex items-center gap-1 cursor-pointer ${
              hud.autoFielding
                ? 'bg-gradient-to-b from-[#10B981] to-[#047857] text-white'
                : 'bg-gradient-to-b from-[#F59E0B] to-[#B45309] text-[#0D1E42]'
            }`}
          >
            {hud.autoFielding ? (
              <Bot className="w-4 h-4" />
            ) : (
              <User className="w-4 h-4" />
            )}
            <span className="hidden sm:inline font-sports text-[10px] tracking-wide">
              {hud.autoFielding ? 'AUTO' : 'MAN'}
            </span>
          </button>

          {onToggleTouchControls && (
            <button
              type="button"
              onClick={onToggleTouchControls}
              title="Toggle On-Screen Controls"
              className={`sports-btn rounded-md p-1.5 sm:p-2 cursor-pointer ${
                showTouchControls
                  ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white'
                  : 'bg-gradient-to-b from-[#1A3B82] to-[#0E224D] text-[#C8DCFF]'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenControls}
            title="Controls"
            className="sports-btn rounded-md bg-gradient-to-b from-[#1A3B82] to-[#0E224D] p-1.5 sm:p-2 text-[#7DD3FC] cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenBoxScore}
            title="Box Score"
            className="sports-btn rounded-md bg-gradient-to-b from-[#FFE054] to-[#E09B10] p-1.5 sm:p-2 text-[#0D1E42] cursor-pointer"
          >
            <ClipboardList className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Secondary Row: Compact Mobile Matchup Pill + Sleek Last Pitch Speed Badge */}
      <div className="flex items-center justify-between gap-2 w-full max-w-6xl mx-auto">
        {/* Compact mobile batter + portrait + stamina pill */}
        <div className="md:hidden sports-panel rounded-md bg-[#FAF8F0]/95 text-[#0D1E42] px-2 py-1 flex items-center gap-2">
          <div
            className="w-6 h-6 rounded-xs border overflow-hidden shrink-0"
            style={{
              borderColor: battingTeam.cap,
              backgroundColor: battingTeam.cap,
            }}
          >
            <img
              src={batterPortrait}
              alt={hud.currentBatter.name}
              className="pixel-canvas w-full h-full object-cover"
            />
          </div>
          <span className="font-sports text-[11px] text-[#0D1E42] truncate max-w-[105px]">
            {hud.currentBatter.name}
          </span>
          <span className="font-hud font-bold text-[10px] text-[#3B517E] leading-none">
            {hud.currentBatter.bats}HB
          </span>
          <div className="w-10 h-2 rounded-xs bg-[#0E224D] border border-[#081533] overflow-hidden p-px">
            <div
              className={`h-full ${staminaColor}`}
              style={{ width: `${staminaPct}%` }}
            />
          </div>
        </div>

        {/* Last Pitch Speed Badge */}
        {hud.lastPitchText ? (
          <div className="ml-auto sports-slant sports-panel-navy rounded-md bg-gradient-to-r from-[#0E2457] via-[#193F91] to-[#0E2457] border-[#FFD447] px-3 py-1 flex items-center">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#FFD447] shadow-[0_0_6px_#FFD447]" />
              <span className="font-sports text-[11px] sm:text-xs text-white tracking-wider uppercase">
                {hud.lastPitchText}
              </span>
            </div>
          </div>
        ) : (
          <div />
        )}
      </div>
    </header>
  );
};
