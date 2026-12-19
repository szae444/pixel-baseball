import React from 'react';
import { X, RotateCcw, Home, Trophy } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

export interface BoxScoreModalProps {
  open: boolean;
  hud: HudSnapshot;
  onClose: () => void;
  onPlayAgain: () => void;
  onTitleScreen: () => void;
}

export const BoxScoreModal: React.FC<BoxScoreModalProps> = ({
  open,
  hud,
  onClose,
  onPlayAgain,
  onTitleScreen,
}) => {
  if (!open) return null;

  const isGameOver = hud.phase === 'GAME_OVER';
  const inningCols = Math.max(hud.totalInnings, hud.inningScores.length);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={isGameOver ? undefined : onClose}
    >
      <div
        className="pixel-border bg-[#11182C] w-full max-w-2xl p-4 sm:p-6 flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header / Game Over Banner */}
        {isGameOver ? (
          <div className="bg-gradient-to-r from-amber-500/20 via-amber-400/30 to-amber-500/20 border-2 border-amber-400/70 p-4 text-center flex flex-col items-center gap-1.5">
            <div className="flex items-center gap-2 text-amber-300">
              <Trophy className="w-5 h-5" />
              <span className="font-pixel text-[10px] tracking-widest">
                FINAL SCORE
              </span>
              <Trophy className="w-5 h-5" />
            </div>
            <h2 className="font-pixel text-lg sm:text-2xl text-white tracking-wider drop-shadow-[0_2px_0_#0f172a]">
              {hud.winnerText ?? 'FINAL'}
            </h2>
            <p className="font-retro text-xl text-amber-200">
              {hud.awayTeam.name} {hud.awayScore} — {hud.homeTeam.name}{' '}
              {hud.homeScore}
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-between border-b border-slate-700 pb-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-amber-400" />
              <h2 className="font-pixel text-xs sm:text-sm text-white tracking-wider">
                LINE SCORE · {hud.isTop ? 'TOP' : 'BOT'} {hud.inning}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Box Score"
              className="pixel-border bg-slate-800 hover:bg-slate-700 p-1.5 text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Classic Baseball Line Score Table */}
        <div className="overflow-x-auto border border-slate-700 bg-slate-950/80">
          <table className="w-full border-collapse text-center">
            <thead>
              <tr className="bg-slate-900 border-b border-slate-700">
                <th className="text-left px-3 py-2 font-pixel text-[9px] text-slate-400 min-w-[96px]">
                  TEAM
                </th>
                {Array.from({ length: inningCols }).map((_, i) => {
                  const inningNum = i + 1;
                  const isCurrent = !isGameOver && inningNum === hud.inning;
                  return (
                    <th
                      key={inningNum}
                      className={`px-2 py-2 font-pixel text-[9px] min-w-[26px] ${
                        isCurrent
                          ? 'text-amber-300 bg-amber-400/10'
                          : 'text-slate-400'
                      }`}
                    >
                      {inningNum}
                    </th>
                  );
                })}
                <th className="px-2.5 py-2 font-pixel text-[9px] text-amber-300 border-l-2 border-slate-700 bg-slate-900">
                  R
                </th>
                <th className="px-2.5 py-2 font-pixel text-[9px] text-sky-300 bg-slate-900">
                  H
                </th>
                <th className="px-2.5 py-2 font-pixel text-[9px] text-rose-300 bg-slate-900">
                  E
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 font-pixel text-[10px] sm:text-xs">
              {/* Away Row */}
              <tr className="hover:bg-white/3">
                <td className="text-left px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-4 shrink-0 border border-black/70"
                      style={{ backgroundColor: hud.awayTeam.accent }}
                    />
                    <span className="text-white">{hud.awayTeam.abbr}</span>
                  </div>
                </td>
                {Array.from({ length: inningCols }).map((_, i) => {
                  const val = hud.inningScores[i]?.away;
                  const isCurrent =
                    !isGameOver && i + 1 === hud.inning && hud.isTop;
                  return (
                    <td
                      key={i}
                      className={`px-2 py-2.5 tabular-nums ${
                        isCurrent
                          ? 'text-amber-300 bg-amber-400/10'
                          : val === null || val === undefined
                            ? 'text-slate-600'
                            : 'text-slate-200'
                      }`}
                    >
                      {val === null || val === undefined ? '-' : val}
                    </td>
                  );
                })}
                <td className="px-2.5 py-2.5 text-amber-300 border-l-2 border-slate-700 tabular-nums">
                  {hud.awayScore}
                </td>
                <td className="px-2.5 py-2.5 text-slate-200 tabular-nums">
                  {hud.awayHits}
                </td>
                <td className="px-2.5 py-2.5 text-slate-300 tabular-nums">
                  {hud.awayErrors}
                </td>
              </tr>

              {/* Home Row */}
              <tr className="hover:bg-white/3">
                <td className="text-left px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-4 shrink-0 border border-black/70"
                      style={{ backgroundColor: hud.homeTeam.accent }}
                    />
                    <span className="text-white">{hud.homeTeam.abbr}</span>
                  </div>
                </td>
                {Array.from({ length: inningCols }).map((_, i) => {
                  const val = hud.inningScores[i]?.home;
                  const isCurrent =
                    !isGameOver && i + 1 === hud.inning && !hud.isTop;
                  return (
                    <td
                      key={i}
                      className={`px-2 py-2.5 tabular-nums ${
                        isCurrent
                          ? 'text-amber-300 bg-amber-400/10'
                          : val === null || val === undefined
                            ? 'text-slate-600'
                            : 'text-slate-200'
                      }`}
                    >
                      {val === null || val === undefined ? '-' : val}
                    </td>
                  );
                })}
                <td className="px-2.5 py-2.5 text-amber-300 border-l-2 border-slate-700 tabular-nums">
                  {hud.homeScore}
                </td>
                <td className="px-2.5 py-2.5 text-slate-200 tabular-nums">
                  {hud.homeHits}
                </td>
                <td className="px-2.5 py-2.5 text-slate-300 tabular-nums">
                  {hud.homeErrors}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          {!isGameOver && (
            <button
              type="button"
              onClick={onClose}
              className="pixel-border bg-slate-800 hover:bg-slate-700 text-slate-100 px-4 py-2.5 font-pixel text-[10px] cursor-pointer"
            >
              RESUME
            </button>
          )}

          <button
            type="button"
            onClick={onTitleScreen}
            className="pixel-border bg-slate-800 hover:bg-slate-700 text-slate-100 px-4 py-2.5 font-pixel text-[10px] flex items-center gap-2 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 text-sky-300" />
            <span>TITLE SCREEN</span>
          </button>

          <button
            type="button"
            onClick={onPlayAgain}
            className="pixel-border bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-5 py-2.5 font-pixel text-[10px] flex items-center gap-2 shadow-[0_0_16px_rgba(16,185,129,0.4)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isGameOver ? 'PLAY AGAIN' : 'RESTART'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
