import React from 'react';
import { Play, HelpCircle, Shield, Flame } from 'lucide-react';
import { TEAMS, type GameConfig } from '../game/types';

export interface TitleScreenProps {
  config: GameConfig;
  onChangeConfig: (next: GameConfig) => void;
  onStartGame: () => void;
  onOpenControls: () => void;
}

const TEAM_PORTRAITS: Record<string, string> = {
  'metro-stars': './assets/portrait-0.png',
  'crimson-sox': './assets/portrait-1.png',
  'jade-dragons': './assets/portrait-2.png',
};

function getTeamPortrait(teamId: string, fallbackIndex: number): string {
  return TEAM_PORTRAITS[teamId] ?? `./assets/portrait-${fallbackIndex % 3}.png`;
}

function BaseballSeamBadge() {
  return (
    <svg
      viewBox="0 0 44 44"
      className="w-9 h-9 sm:w-11 sm:h-11 shrink-0 drop-shadow-[0_3px_0_#091736]"
      aria-hidden="true"
    >
      <circle
        cx="22"
        cy="22"
        r="19"
        fill="#FFFDF5"
        stroke="#0A1B44"
        strokeWidth="3.2"
      />
      <path
        d="M12 7.5 C18 14, 18 30, 12 36.5"
        fill="none"
        stroke="#D92626"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="3.2 2.6"
      />
      <path
        d="M32 7.5 C26 14, 26 30, 32 36.5"
        fill="none"
        stroke="#D92626"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="3.2 2.6"
      />
      <ellipse
        cx="16"
        cy="13"
        rx="5"
        ry="2.5"
        transform="rotate(-30 16 13)"
        fill="#FFFFFF"
        opacity="0.7"
      />
    </svg>
  );
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  config,
  onChangeConfig,
  onStartGame,
  onOpenControls,
}) => {
  const selectPlayerTeam = (idx: number) => {
    let nextCpu = config.cpuTeamIndex;
    if (nextCpu === idx) {
      nextCpu = (idx + 1) % TEAMS.length;
    }
    onChangeConfig({
      ...config,
      playerTeamIndex: idx,
      cpuTeamIndex: nextCpu,
    });
  };

  const selectCpuTeam = (idx: number) => {
    let nextPlayer = config.playerTeamIndex;
    if (nextPlayer === idx) {
      nextPlayer = (idx + 1) % TEAMS.length;
    }
    onChangeConfig({
      ...config,
      playerTeamIndex: nextPlayer,
      cpuTeamIndex: idx,
    });
  };

  const playerTeam = TEAMS[config.playerTeamIndex] ?? TEAMS[0];
  const cpuTeam = TEAMS[config.cpuTeamIndex] ?? TEAMS[1];

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-gradient-to-b from-[#1E6CC7] via-[#4CA0E8] to-[#133A63] flex flex-col items-center justify-center p-3 sm:p-5">
      {/* Full-bleed Sunlit 16-bit Baseball Hero Cover Art */}
      <img
        src="./assets/title-keyart.png"
        alt=""
        aria-hidden="true"
        className="pixel-canvas pointer-events-none fixed inset-0 w-full h-full object-cover object-center"
      />
      {/* Light Broadcast Scrim: keeps sunlit art vibrant while guaranteeing crisp UI legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-b from-[#0A1C42]/55 via-[#0A1C42]/18 to-[#071530]/75"
      />

      <div className="relative z-10 w-full max-w-[740px] flex flex-col items-center gap-3.5 sm:gap-4 my-auto">
        {/* Bold Slanted Baseball 9 Arcade Emblem */}
        <div className="flex flex-col items-center text-center">
          <div className="sports-slant inline-flex items-center gap-2 px-3.5 py-1 rounded-sm bg-gradient-to-r from-[#0E265B] via-[#183E8E] to-[#0E265B] border-2 border-[#FFD447] shadow-[0_3px_0_#07122B] mb-1.5">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#FFD447]" />
              <span className="font-hud font-bold text-[11px] sm:text-xs tracking-[0.2em] text-[#FFF4C2] uppercase">
                16-BIT ARCADE BASEBALL SERIES
              </span>
              <span className="w-2 h-2 rounded-full bg-[#FFD447]" />
            </span>
          </div>

          <div className="sports-slant relative inline-flex items-center gap-2.5 sm:gap-3.5 px-5 sm:px-7 py-2 sm:py-2.5 rounded-lg bg-gradient-to-b from-[#143375]/92 via-[#0C214F]/95 to-[#071433]/96 border-[3px] border-[#FFD447] shadow-[0_6px_0_#061026,0_12px_28px_rgba(4,12,30,0.55)]">
            <div className="flex items-center gap-2.5 sm:gap-3.5">
              <BaseballSeamBadge />
              <h1
                className="font-sports text-3xl sm:text-5xl md:text-[54px] leading-none tracking-wide uppercase"
                style={{
                  WebkitTextStroke: '2px #09183B',
                }}
              >
                <span className="sports-emblem">DIAMOND</span>{' '}
                <span className="text-[#FFD447] drop-shadow-[0_4px_0_#9A5700]">
                  16
                </span>
              </h1>
            </div>
          </div>
        </div>

        {/* Compact High-Contrast Ivory & Navy Broadcast Setup Plaque */}
        <div className="w-full sports-panel rounded-xl bg-[#F8F5EC]/96 text-[#0D1E42] overflow-hidden">
          {/* Top Navy Broadcast Ribbon */}
          <div className="bg-gradient-to-r from-[#0D214D] via-[#173B87] to-[#0D214D] px-4 py-2 border-b-2 border-[#081533] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FFD447] shadow-[0_0_8px_#FFD447]" />
              <span className="font-sports text-xs sm:text-sm tracking-wider text-white uppercase">
                EXHIBITION MATCHUP
              </span>
            </div>
            <span className="font-hud font-bold text-[11px] sm:text-xs text-[#FFE082] tracking-wider uppercase">
              {playerTeam.palette.abbr} VS {cpuTeam.palette.abbr}
            </span>
          </div>

          <div className="p-3.5 sm:p-4 flex flex-col gap-3.5">
            {/* Team Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* YOUR TEAM — BATS 1ST */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-1.5 font-sports text-[11px] sm:text-xs text-[#0B6E4F] tracking-wide uppercase">
                    <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                    YOUR TEAM — BATS 1ST
                  </span>
                  <span className="font-hud font-bold text-xs text-[#334A78]">
                    {playerTeam.pitcherVelocityMph} MPH ACE
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  {TEAMS.map((team, idx) => {
                    const selected = idx === config.playerTeamIndex;
                    return (
                      <button
                        key={team.palette.id}
                        type="button"
                        onClick={() => selectPlayerTeam(idx)}
                        className={`flex items-center justify-between px-2.5 py-2 rounded-lg border-2 transition-all cursor-pointer text-left ${
                          selected
                            ? 'bg-gradient-to-r from-[#0F275C] to-[#1A3F8E] border-[#10B981] text-white shadow-[0_3px_0_#071430]'
                            : 'bg-white border-[#C8D0E0] text-[#0E2046] hover:border-[#1B4394] hover:bg-[#EFF4FF]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {/* Pixel Portrait */}
                          <div
                            className="w-10 h-10 rounded-md border-2 overflow-hidden shrink-0 flex items-center justify-center shadow-inner"
                            style={{
                              borderColor: selected
                                ? '#FFD447'
                                : team.palette.cap,
                              backgroundColor: team.palette.cap,
                            }}
                          >
                            <img
                              src={getTeamPortrait(team.palette.id, idx)}
                              alt={team.palette.name}
                              className="pixel-canvas w-full h-full object-cover"
                            />
                          </div>

                          {/* Jersey Swatch */}
                          <div className="flex flex-col w-2.5 h-8 rounded-xs border border-[#0A1836]/70 overflow-hidden shrink-0">
                            <span
                              className="h-2.5 w-full"
                              style={{ backgroundColor: team.palette.cap }}
                            />
                            <span
                              className="h-3.5 w-full"
                              style={{ backgroundColor: team.palette.jersey }}
                            />
                            <span
                              className="h-2 w-full"
                              style={{ backgroundColor: team.palette.accent }}
                            />
                          </div>

                          <div className="flex flex-col min-w-0">
                            <span className="font-sports text-xs sm:text-sm tracking-wide truncate">
                              {team.palette.name}
                            </span>
                            <span
                              className={`font-hud font-bold text-[11px] leading-tight ${
                                selected ? 'text-[#C8DCFF]' : 'text-[#4C628F]'
                              }`}
                            >
                              {team.palette.abbr} · VEL{' '}
                              {team.pitcherVelocityMph} · CTL{' '}
                              {team.pitcherControl}
                            </span>
                          </div>
                        </div>

                        {selected && (
                          <span className="sports-slant shrink-0 px-2 py-0.5 rounded-xs bg-[#10B981] border border-[#064E3B] text-[#052E23] font-sports text-[10px]">
                            <span className="inline-block">P1</span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* CPU TEAM */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-1.5 font-sports text-[11px] sm:text-xs text-[#B91C1C] tracking-wide uppercase">
                    <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
                    CPU TEAM
                  </span>
                  <span className="font-hud font-bold text-xs text-[#334A78]">
                    {cpuTeam.pitcherVelocityMph} MPH ACE
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  {TEAMS.map((team, idx) => {
                    const selected = idx === config.cpuTeamIndex;
                    return (
                      <button
                        key={team.palette.id}
                        type="button"
                        onClick={() => selectCpuTeam(idx)}
                        className={`flex items-center justify-between px-2.5 py-2 rounded-lg border-2 transition-all cursor-pointer text-left ${
                          selected
                            ? 'bg-gradient-to-r from-[#5B1122] to-[#8C1D35] border-[#F87171] text-white shadow-[0_3px_0_#2F0710]'
                            : 'bg-white border-[#C8D0E0] text-[#0E2046] hover:border-[#B91C1C] hover:bg-[#FFF1F2]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {/* Pixel Portrait */}
                          <div
                            className="w-10 h-10 rounded-md border-2 overflow-hidden shrink-0 flex items-center justify-center shadow-inner"
                            style={{
                              borderColor: selected
                                ? '#FFD447'
                                : team.palette.cap,
                              backgroundColor: team.palette.cap,
                            }}
                          >
                            <img
                              src={getTeamPortrait(team.palette.id, idx)}
                              alt={team.palette.name}
                              className="pixel-canvas w-full h-full object-cover"
                            />
                          </div>

                          {/* Jersey Swatch */}
                          <div className="flex flex-col w-2.5 h-8 rounded-xs border border-[#0A1836]/70 overflow-hidden shrink-0">
                            <span
                              className="h-2.5 w-full"
                              style={{ backgroundColor: team.palette.cap }}
                            />
                            <span
                              className="h-3.5 w-full"
                              style={{ backgroundColor: team.palette.jersey }}
                            />
                            <span
                              className="h-2 w-full"
                              style={{ backgroundColor: team.palette.accent }}
                            />
                          </div>

                          <div className="flex flex-col min-w-0">
                            <span className="font-sports text-xs sm:text-sm tracking-wide truncate">
                              {team.palette.name}
                            </span>
                            <span
                              className={`font-hud font-bold text-[11px] leading-tight ${
                                selected ? 'text-[#FECDD3]' : 'text-[#4C628F]'
                              }`}
                            >
                              {team.palette.abbr} · VEL{' '}
                              {team.pitcherVelocityMph} · CTL{' '}
                              {team.pitcherControl}
                            </span>
                          </div>
                        </div>

                        {selected && (
                          <span className="sports-slant shrink-0 px-2 py-0.5 rounded-xs bg-[#FACC15] border border-[#713F12] text-[#1E1B18] font-sports text-[10px]">
                            <span className="inline-block">CPU</span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Game Rules Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2.5 border-t-2 border-[#DCE2EE]">
              {/* Innings */}
              <div className="flex flex-col gap-1">
                <span className="font-hud font-bold text-[11px] tracking-wider text-[#3B517E] uppercase">
                  INNING LENGTH
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeConfig({ ...config, totalInnings: 3 })
                    }
                    className={`sports-btn rounded-md px-2.5 py-2 font-sports text-xs tracking-wide cursor-pointer ${
                      config.totalInnings === 3
                        ? 'bg-gradient-to-b from-[#FFE054] to-[#E6A310] text-[#0D1E42]'
                        : 'bg-[#E6ECF7] text-[#283E6B] hover:bg-[#D8E2F4]'
                    }`}
                  >
                    3 INN QUICK
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeConfig({ ...config, totalInnings: 9 })
                    }
                    className={`sports-btn rounded-md px-2.5 py-2 font-sports text-xs tracking-wide cursor-pointer ${
                      config.totalInnings === 9
                        ? 'bg-gradient-to-b from-[#FFE054] to-[#E6A310] text-[#0D1E42]'
                        : 'bg-[#E6ECF7] text-[#283E6B] hover:bg-[#D8E2F4]'
                    }`}
                  >
                    9 INN CLASSIC
                  </button>
                </div>
              </div>

              {/* Difficulty */}
              <div className="flex flex-col gap-1">
                <span className="font-hud font-bold text-[11px] tracking-wider text-[#3B517E] uppercase">
                  DIFFICULTY
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeConfig({ ...config, difficulty: 'ARCADE' })
                    }
                    className={`sports-btn rounded-md px-2.5 py-2 font-sports text-xs tracking-wide flex items-center justify-center gap-1.5 cursor-pointer ${
                      config.difficulty === 'ARCADE'
                        ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white'
                        : 'bg-[#E6ECF7] text-[#283E6B] hover:bg-[#D8E2F4]'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>ARCADE</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeConfig({ ...config, difficulty: 'PRO' })
                    }
                    className={`sports-btn rounded-md px-2.5 py-2 font-sports text-xs tracking-wide flex items-center justify-center gap-1.5 cursor-pointer ${
                      config.difficulty === 'PRO'
                        ? 'bg-gradient-to-b from-[#F43F5E] to-[#BE123C] text-white'
                        : 'bg-[#E6ECF7] text-[#283E6B] hover:bg-[#D8E2F4]'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>PRO</span>
                  </button>
                </div>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onStartGame}
                className="flex-1 sports-btn rounded-lg bg-gradient-to-b from-[#22D68A] via-[#10B981] to-[#047857] text-[#052318] border-2 border-[#FFD447] py-3 px-6 font-sports text-lg sm:text-xl tracking-wider flex items-center justify-center gap-2.5 shadow-[inset_0_2px_0_rgba(255,255,255,0.65),0_4px_0_#064E3B,0_0_22px_rgba(16,185,129,0.5)] cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span className="text-white drop-shadow-[0_2px_0_#064E3B]">
                  PLAY BALL!
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenControls}
                className="sports-btn rounded-lg bg-gradient-to-b from-[#1D408C] to-[#0E2457] text-white py-3 px-5 font-sports text-sm tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-[#FFD447]" />
                <span>CONTROLS</span>
              </button>
            </div>
          </div>
        </div>

        {/* Compact Control Hint Pill */}
        <div className="px-3.5 py-1 rounded-full bg-[#0A1A3D]/80 border border-white/25 backdrop-blur-xs">
          <p className="font-hud font-semibold text-xs sm:text-sm text-[#EAF2FF] text-center tracking-wide">
            Desktop: WASD/Arrows + Space + Shift + 1-4 · Mobile: Virtual Thumbstick + Action Pad
          </p>
        </div>
      </div>
    </div>
  );
};
