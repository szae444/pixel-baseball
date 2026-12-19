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
      className="fixed inset-0 z-50 bg-[#050D22]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={isGameOver ? undefined : onClose}
    >
      <div
        className="sports-panel rounded-xl bg-[#F8F5EC] text-[#0D1E42] w-full max-w-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header / Game Over Broadcast Banner */}
        {isGameOver ? (
          <div className="bg-gradient-to-r from-[#0C204C] via-[#193F91] to-[#0C204C] border-b-[3px] border-[#FFD447] p-4 sm:p-5 text-center flex flex-col items-center gap-1.5">
            <div className="sports-slant inline-flex items-center gap-2 px-3 py-0.5 rounded-xs bg-[#FFD447] text-[#0D1E42] border border-[#081533]">
              <span className="flex items-center gap-1.5">
                <Trophy className="w-4 h-4" />
                <span className="font-sports text-xs tracking-widest">
                  FINAL SCORE
                </span>
                <Trophy className="w-4 h-4" />
              </span>
            </div>
            <h2 className="font-sports text-2xl sm:text-3xl text-white tracking-wider uppercase drop-shadow-[0_3px_0_#07122B] mt-1">
              {hud.winnerText ?? 'FINAL'}
            </h2>
            <p className="font-hud font-bold text-base sm:text-lg text-[#FFE48A] tracking-wide">
              {hud.awayTeam.name} {hud.awayScore} — {hud.homeTeam.name}{' '}
              {hud.homeScore}
            </p>
          </div>
        ) : (
          <div className="bg-gradient-to-r from-[#0C204C] via-[#183C8A] to-[#0C204C] border-b-[3px] border-[#FFD447] px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FFD447] shadow-[0_0_8px_#FFD447]" />
              <h2 className="font-sports text-sm sm:text-base text-white tracking-wider uppercase">
                LINE SCORE · {hud.isTop ? 'TOP' : 'BOT'} {hud.inning}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Box Score"
              className="sports-btn rounded-md bg-[#1D408C] hover:bg-[#2751AB] p-1.5 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="p-4 sm:p-5 flex flex-col gap-4">
          {/* Classic Baseball Broadcast Line Score Table */}
          <div className="overflow-x-auto rounded-lg border-2 border-[#0E224D] bg-white shadow-[0_3px_0_#C9D2E3]">
            <table className="w-full border-collapse text-center">
              <thead>
                <tr className="bg-[#0E224D] text-white border-b-2 border-[#081533]">
                  <th className="text-left px-3 py-2 font-sports text-xs tracking-wider text-[#CFE0FF] min-w-[96px]">
                    TEAM
                  </th>
                  {Array.from({ length: inningCols }).map((_, i) => {
                    const inningNum = i + 1;
                    const isCurrent = !isGameOver && inningNum === hud.inning;
                    return (
                      <th
                        key={inningNum}
                        className={`px-2 py-2 font-sports text-xs min-w-[28px] ${
                          isCurrent
                            ? 'text-[#0D1E42] bg-[#FFD447]'
                            : 'text-[#B8CCF0]'
                        }`}
                      >
                        {inningNum}
                      </th>
                    );
                  })}
                  <th className="px-3 py-2 font-sports text-xs text-[#FFD447] border-l-2 border-[#25458A] bg-[#09183B]">
                    R
                  </th>
                  <th className="px-2.5 py-2 font-sports text-xs text-[#7DD3FC] bg-[#09183B]">
                    H
                  </th>
                  <th className="px-2.5 py-2 font-sports text-xs text-[#FDA4AF] bg-[#09183B]">
                    E
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-[#DDE4F0] font-sports text-sm">
                {/* Away Row */}
                <tr className="bg-white hover:bg-[#F3F7FF]">
                  <td className="text-left px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-5 rounded-xs shrink-0 border border-[#0B1938]/50"
                        style={{ backgroundColor: hud.awayTeam.accent }}
                      />
                      <span className="text-[#0D1E42] tracking-wide">
                        {hud.awayTeam.abbr}
                      </span>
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
                            ? 'text-[#0D1E42] bg-[#FFF2B2]'
                            : val === null || val === undefined
                              ? 'text-[#A0AEC6]'
                              : 'text-[#1B315C]'
                        }`}
                      >
                        {val === null || val === undefined ? '-' : val}
                      </td>
                    );
                  })}
                  <td className="px-3 py-2.5 bg-[#FFF7D6] text-[#0D1E42] border-l-2 border-[#0E224D]/25 tabular-nums text-base">
                    {hud.awayScore}
                  </td>
                  <td className="px-2.5 py-2.5 bg-[#F4F7FC] text-[#1E3A73] tabular-nums">
                    {hud.awayHits}
                  </td>
                  <td className="px-2.5 py-2.5 bg-[#F4F7FC] text-[#9F1239] tabular-nums">
                    {hud.awayErrors}
                  </td>
                </tr>

                {/* Home Row */}
                <tr className="bg-[#FAFBFD] hover:bg-[#F3F7FF]">
                  <td className="text-left px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-5 rounded-xs shrink-0 border border-[#0B1938]/50"
                        style={{ backgroundColor: hud.homeTeam.accent }}
                      />
                      <span className="text-[#0D1E42] tracking-wide">
                        {hud.homeTeam.abbr}
                      </span>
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
                            ? 'text-[#0D1E42] bg-[#FFF2B2]'
                            : val === null || val === undefined
                              ? 'text-[#A0AEC6]'
                              : 'text-[#1B315C]'
                        }`}
                      >
                        {val === null || val === undefined ? '-' : val}
                      </td>
                    );
                  })}
                  <td className="px-3 py-2.5 bg-[#FFF7D6] text-[#0D1E42] border-l-2 border-[#0E224D]/25 tabular-nums text-base">
                    {hud.homeScore}
                  </td>
                  <td className="px-2.5 py-2.5 bg-[#F4F7FC] text-[#1E3A73] tabular-nums">
                    {hud.homeHits}
                  </td>
                  <td className="px-2.5 py-2.5 bg-[#F4F7FC] text-[#9F1239] tabular-nums">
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
                className="sports-btn rounded-lg bg-[#E4EBF7] hover:bg-[#D5E0F3] text-[#0D1E42] px-4 py-2.5 font-sports text-xs tracking-wider cursor-pointer"
              >
                RESUME
              </button>
            )}

            <button
              type="button"
              onClick={onTitleScreen}
              className="sports-btn rounded-lg bg-gradient-to-b from-[#1D408C] to-[#0E2457] text-white px-4 py-2.5 font-sports text-xs tracking-wider flex items-center gap-2 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-[#FFD447]" />
              <span>TITLE SCREEN</span>
            </button>

            <button
              type="button"
              onClick={onPlayAgain}
              className="sports-btn rounded-lg bg-gradient-to-b from-[#22D68A] via-[#10B981] to-[#047857] border-[#FFD447] text-white px-5 py-2.5 font-sports text-xs tracking-wider flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isGameOver ? 'PLAY AGAIN' : 'RESTART'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
