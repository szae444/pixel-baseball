import React from 'react';
import { X, Keyboard, Smartphone } from 'lucide-react';

export interface ControlsSheetProps {
  open: boolean;
  onClose: () => void;
}

function KeyCap({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-block px-1.5 py-0.5 bg-slate-800 border border-slate-500 font-pixel text-[8px] sm:text-[9px] text-amber-300 shadow-[0_2px_0_#0f172a]">
      {children}
    </kbd>
  );
}

function ControlRow({
  action,
  keys,
}: {
  action: string;
  keys: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/80 last:border-b-0">
      <span className="font-retro text-base sm:text-lg text-slate-200">
        {action}
      </span>
      <div className="flex items-center gap-1 flex-wrap justify-end">{keys}</div>
    </div>
  );
}

export const ControlsSheet: React.FC<ControlsSheetProps> = ({
  open,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="pixel-border bg-[#11182C] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-6 flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-700 pb-3">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-amber-400" />
            <h2 className="font-pixel text-xs sm:text-sm text-white tracking-wider">
              GAME CONTROLS
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Controls"
            className="pixel-border bg-slate-800 hover:bg-slate-700 p-1.5 text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2x2 Grid of Control Sections */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Pitching */}
          <section className="bg-slate-900/70 border border-slate-700/80 p-3">
            <h3 className="font-pixel text-[10px] text-emerald-400 mb-2">
              PITCHING
            </h3>
            <ControlRow
              action="Aim Pitch Target"
              keys={
                <>
                  <KeyCap>WASD</KeyCap>
                  <KeyCap>ARROWS</KeyCap>
                </>
              }
            />
            <ControlRow
              action="Select Pitch (4F/CB/SL/CH)"
              keys={
                <>
                  <KeyCap>1</KeyCap>
                  <KeyCap>2</KeyCap>
                  <KeyCap>3</KeyCap>
                  <KeyCap>4</KeyCap>
                </>
              }
            />
            <ControlRow
              action="Start / Lock Pitch Meter"
              keys={<KeyCap>SPACE</KeyCap>}
            />
            <ControlRow
              action="Power Pitch Toggle"
              keys={<KeyCap>SHIFT</KeyCap>}
            />
          </section>

          {/* Batting */}
          <section className="bg-slate-900/70 border border-slate-700/80 p-3">
            <h3 className="font-pixel text-[10px] text-amber-400 mb-2">
              BATTING
            </h3>
            <ControlRow
              action="Aim Batting PCI"
              keys={
                <>
                  <KeyCap>WASD</KeyCap>
                  <KeyCap>ARROWS</KeyCap>
                </>
              }
            />
            <ControlRow
              action="Normal Swing"
              keys={<KeyCap>SPACE</KeyCap>}
            />
            <ControlRow
              action="Power Swing (Hold &amp; Release)"
              keys={<KeyCap>SHIFT</KeyCap>}
            />
            <ControlRow
              action="Bunt (Hold)"
              keys={<KeyCap>B</KeyCap>}
            />
            <ControlRow
              action="Arm Steal (Pre-Pitch)"
              keys={<KeyCap>E</KeyCap>}
            />
          </section>

          {/* Baserunning */}
          <section className="bg-slate-900/70 border border-slate-700/80 p-3">
            <h3 className="font-pixel text-[10px] text-sky-400 mb-2">
              BASERUNNING
            </h3>
            <ControlRow
              action="Advance All Runners"
              keys={<KeyCap>E</KeyCap>}
            />
            <ControlRow
              action="Retreat All Runners"
              keys={<KeyCap>Q</KeyCap>}
            />
            <ControlRow
              action="Select Runner (1B / 2B / 3B)"
              keys={
                <>
                  <KeyCap>1</KeyCap>
                  <KeyCap>2</KeyCap>
                  <KeyCap>3</KeyCap>
                </>
              }
            />
          </section>

          {/* Fielding */}
          <section className="bg-slate-900/70 border border-slate-700/80 p-3">
            <h3 className="font-pixel text-[10px] text-rose-400 mb-2">
              FIELDING
            </h3>
            <ControlRow
              action="Move Active Fielder"
              keys={
                <>
                  <KeyCap>WASD</KeyCap>
                  <KeyCap>ARROWS</KeyCap>
                </>
              }
            />
            <ControlRow
              action="Dive / Jump Catch"
              keys={<KeyCap>SPACE</KeyCap>}
            />
            <ControlRow
              action="Switch Fielder"
              keys={<KeyCap>TAB</KeyCap>}
            />
            <ControlRow
              action="Throw 1B / 2B / 3B / Home"
              keys={
                <>
                  <KeyCap>1-4</KeyCap>
                  <KeyCap>L/J/K</KeyCap>
                </>
              }
            />
            <ControlRow
              action="Cutoff / Relay Throw"
              keys={<KeyCap>C</KeyCap>}
            />
          </section>
        </div>

        {/* Mobile Touch Summary */}
        <section className="bg-sky-950/35 border border-sky-500/40 p-3 flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-sky-300" />
            <h3 className="font-pixel text-[10px] text-sky-300">
              MOBILE &amp; TOUCH CONTROLS
            </h3>
          </div>
          <p className="font-retro text-base sm:text-lg text-slate-200 leading-snug">
            Use the <span className="text-sky-300">Left Virtual Thumbstick</span>{' '}
            (or drag directly on the canvas) to aim pitches, move your batting
            PCI, or sprint with fielders. The{' '}
            <span className="text-amber-300">Right Action Pad</span> adapts
            automatically to Pitching, Batting, Baserunning, and 4-Base Diamond
            Fielding. Tap bases in the top scorebug to select runners, or toggle
            Auto-Fielding anytime!
          </p>
        </section>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="pixel-border bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-5 py-2.5 font-pixel text-[10px] cursor-pointer"
          >
            GOT IT!
          </button>
        </div>
      </div>
    </div>
  );
};
