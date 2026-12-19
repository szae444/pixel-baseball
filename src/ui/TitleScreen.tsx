import React from 'react';
import { Play, HelpCircle, Shield, Flame } from 'lucide-react';
import { TEAMS, type GameConfig } from '../game/types';

export interface TitleScreenProps {
  config: GameConfig;
  onChangeConfig: (next: GameConfig) => void;
  onStartGame: () => void;
  onOpenControls: () => void;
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
    <div className="fixed inset-0 z-40 overflow-y-auto bg-[#080D1B] flex flex-col items-center justify-center p-4 sm:p-6">
      {/* Stadium night sky glow & pixel diamond backdrop */}
      <div
        className="pointer-events-none fixed inset-0 opacity-40"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 10%, rgba(56,189,248,0.28), transparent 40%), radial-gradient(circle at 80% 10%, rgba(251,191,36,0.24), transparent 40%), radial-gradient(circle at 50% 90%, rgba(16,185,129,0.25), transparent 55%)',
        }}
      />

      <div className="relative z-10 w-full max-w-2xl flex flex-col items-center gap-5 sm:gap-6 my-auto">
        {/* Title Marquee */}
        <div className="text-center flex flex-col items-center gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-400/15 border border-amber-400/40">
            <span className="w-2 h-2 bg-amber-400" />
            <span className="font-pixel text-[9px] sm:text-[10px] text-amber-300 tracking-widest">
              16-BIT ARCADE BASEBALL
            </span>
            <span className="w-2 h-2 bg-amber-400" />
          </div>

          <h1
            className="font-pixel text-2xl sm:text-4xl md:text-5xl tracking-wider text-white drop-shadow-[0_4px_0_#1e3a8a]"
          >
            DIAMOND <span className="text-amber-400">16</span>
          </h1>
          <p className="font-retro text-lg sm:text-xl text-slate-300 tracking-wide">
            PIXEL BASEBALL · PITCH, SWING, FIELD &amp; STEAL
          </p>
        </div>

        {/* Main Setup Card */}
        <div className="w-full pixel-border bg-[#11182C]/95 p-4 sm:p-6 flex flex-col gap-5">
          {/* Team Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Your Team */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-pixel text-[10px] text-emerald-400">
                  YOUR TEAM (HOME)
                </span>
                <span className="font-retro text-base text-slate-400">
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
                      className={`flex items-center justify-between px-3 py-2.5 border-2 transition-all cursor-pointer text-left ${
                        selected
                          ? 'bg-emerald-950/60 border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.25)]'
                          : 'bg-slate-900/75 border-slate-700/80 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {/* Jersey + Cap Swatch */}
                        <div className="flex flex-col w-5 h-6 border border-black/80 overflow-hidden shrink-0">
                          <span
                            className="h-2 w-full"
                            style={{ backgroundColor: team.palette.cap }}
                          />
                          <span
                            className="h-2.5 w-full"
                            style={{ backgroundColor: team.palette.jersey }}
                          />
                          <span
                            className="h-1.5 w-full"
                            style={{ backgroundColor: team.palette.accent }}
                          />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-pixel text-[10px] text-white">
                            {team.palette.name}
                          </span>
                          <span className="font-retro text-sm text-slate-400 leading-none mt-0.5">
                            {team.palette.abbr} · VEL {team.pitcherVelocityMph} · CTL{' '}
                            {team.pitcherControl}
                          </span>
                        </div>
                      </div>
                      {selected && (
                        <span className="font-pixel text-[8px] text-emerald-300">
                          P1
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CPU Team */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-pixel text-[10px] text-rose-400">
                  CPU TEAM (AWAY)
                </span>
                <span className="font-retro text-base text-slate-400">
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
                      className={`flex items-center justify-between px-3 py-2.5 border-2 transition-all cursor-pointer text-left ${
                        selected
                          ? 'bg-rose-950/60 border-rose-400 shadow-[0_0_12px_rgba(251,113,133,0.25)]'
                          : 'bg-slate-900/75 border-slate-700/80 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex flex-col w-5 h-6 border border-black/80 overflow-hidden shrink-0">
                          <span
                            className="h-2 w-full"
                            style={{ backgroundColor: team.palette.cap }}
                          />
                          <span
                            className="h-2.5 w-full"
                            style={{ backgroundColor: team.palette.jersey }}
                          />
                          <span
                            className="h-1.5 w-full"
                            style={{ backgroundColor: team.palette.accent }}
                          />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-pixel text-[10px] text-white">
                            {team.palette.name}
                          </span>
                          <span className="font-retro text-sm text-slate-400 leading-none mt-0.5">
                            {team.palette.abbr} · VEL {team.pitcherVelocityMph} · CTL{' '}
                            {team.pitcherControl}
                          </span>
                        </div>
                      </div>
                      {selected && (
                        <span className="font-pixel text-[8px] text-rose-300">
                          CPU
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Game Rules Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-700/70">
            {/* Innings */}
            <div className="flex flex-col gap-1.5">
              <span className="font-pixel text-[9px] text-slate-400">
                INNING LENGTH
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onChangeConfig({ ...config, totalInnings: 3 })
                  }
                  className={`px-2 py-2 border-2 font-pixel text-[9px] transition-all cursor-pointer ${
                    config.totalInnings === 3
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  3 INN QUICK
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeConfig({ ...config, totalInnings: 9 })
                  }
                  className={`px-2 py-2 border-2 font-pixel text-[9px] transition-all cursor-pointer ${
                    config.totalInnings === 9
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  9 INN CLASSIC
                </button>
              </div>
            </div>

            {/* Difficulty */}
            <div className="flex flex-col gap-1.5">
              <span className="font-pixel text-[9px] text-slate-400">
                DIFFICULTY
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onChangeConfig({ ...config, difficulty: 'ARCADE' })
                  }
                  className={`px-2 py-2 border-2 font-pixel text-[9px] flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    config.difficulty === 'ARCADE'
                      ? 'bg-sky-400 text-slate-950 border-sky-200'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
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
                  className={`px-2 py-2 border-2 font-pixel text-[9px] flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    config.difficulty === 'PRO'
                      ? 'bg-rose-500 text-white border-rose-300'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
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
              className="flex-1 pixel-border bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 text-slate-950 py-3.5 px-6 font-pixel text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-[0_0_24px_rgba(16,185,129,0.45)] transition-all cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>PLAY BALL!</span>
            </button>

            <button
              type="button"
              onClick={onOpenControls}
              className="pixel-border bg-slate-800 hover:bg-slate-700 active:translate-y-0.5 text-slate-100 py-3.5 px-5 font-pixel text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-sky-300" />
              <span>CONTROLS</span>
            </button>
          </div>
        </div>

        {/* Footer Tip */}
        <p className="font-retro text-base text-slate-400 text-center">
          Desktop: WASD/Arrows + Space + Shift + 1-4 · Mobile: Virtual Thumbstick + Action Pad
        </p>
      </div>
    </div>
  );
};
