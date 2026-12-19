import React from 'react';
import { X, Keyboard, Smartphone } from 'lucide-react';

export interface ControlsSheetProps {
  open: boolean;
  onClose: () => void;
}

function KeyCap({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-block px-2 py-0.5 rounded-xs bg-[#0E224D] border border-[#07132E] font-sports text-[10px] text-[#FFD447] shadow-[0_2px_0_#060E21] tracking-wide">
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
    <div className="flex items-center justify-between gap-2 py-1.5 border-b border-[#DCE3F0] last:border-b-0">
      <span className="font-hud font-bold text-xs sm:text-sm text-[#1A2F5A]">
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
      className="fixed inset-0 z-50 bg-[#050D22]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="sports-panel rounded-xl bg-[#F8F5EC] text-[#0D1E42] w-full max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Deep Navy Broadcast Header */}
        <div className="sticky top-0 z-10 bg-gradient-to-r from-[#0C204C] via-[#183C8A] to-[#0C204C] border-b-[3px] border-[#FFD447] px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-5 h-5 text-[#FFD447]" />
            <h2 className="font-sports text-sm sm:text-base text-white tracking-wider uppercase">
              GAME CONTROLS
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Controls"
            className="sports-btn rounded-md bg-[#1D408C] hover:bg-[#2751AB] p-1.5 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 flex flex-col gap-4">
          {/* 2x2 Grid of Control Sections */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Pitching */}
            <section className="rounded-lg bg-white border-2 border-[#CBD5E7] overflow-hidden shadow-[0_2px_0_#C9D2E3]">
              <div className="bg-gradient-to-r from-[#047857] to-[#10B981] px-3 py-1.5 border-b border-[#065F46]">
                <h3 className="font-sports text-xs text-white tracking-wider">
                  PITCHING
                </h3>
              </div>
              <div className="p-3">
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
              </div>
            </section>

            {/* Batting */}
            <section className="rounded-lg bg-white border-2 border-[#CBD5E7] overflow-hidden shadow-[0_2px_0_#C9D2E3]">
              <div className="bg-gradient-to-r from-[#B45309] to-[#F59E0B] px-3 py-1.5 border-b border-[#92400E]">
                <h3 className="font-sports text-xs text-white tracking-wider">
                  BATTING
                </h3>
              </div>
              <div className="p-3">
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
              </div>
            </section>

            {/* Baserunning */}
            <section className="rounded-lg bg-white border-2 border-[#CBD5E7] overflow-hidden shadow-[0_2px_0_#C9D2E3]">
              <div className="bg-gradient-to-r from-[#0369A1] to-[#0EA5E9] px-3 py-1.5 border-b border-[#075985]">
                <h3 className="font-sports text-xs text-white tracking-wider">
                  BASERUNNING
                </h3>
              </div>
              <div className="p-3">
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
              </div>
            </section>

            {/* Fielding */}
            <section className="rounded-lg bg-white border-2 border-[#CBD5E7] overflow-hidden shadow-[0_2px_0_#C9D2E3]">
              <div className="bg-gradient-to-r from-[#BE123C] to-[#F43F5E] px-3 py-1.5 border-b border-[#9F1239]">
                <h3 className="font-sports text-xs text-white tracking-wider">
                  FIELDING
                </h3>
              </div>
              <div className="p-3">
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
              </div>
            </section>
          </div>

          {/* Mobile Touch Summary */}
          <section className="rounded-lg bg-[#0E224D] border-2 border-[#081533] p-3.5 flex flex-col gap-1.5 text-white">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#FFD447]" />
              <h3 className="font-sports text-xs text-[#FFD447] tracking-wider">
                MOBILE &amp; TOUCH CONTROLS
              </h3>
            </div>
            <p className="font-hud font-semibold text-xs sm:text-sm text-[#DDE8FF] leading-relaxed">
              Use the <span className="text-[#7DD3FC] font-bold">Left Virtual Thumbstick</span>{' '}
              (or drag directly on the canvas) to aim pitches, move your batting
              PCI, or sprint with fielders. The{' '}
              <span className="text-[#FFD447] font-bold">Right Action Pad</span> adapts
              automatically to Pitching, Batting, Baserunning, and 4-Base Diamond
              Fielding. Tap bases in the top scorebug to select runners, or toggle
              Auto-Fielding anytime!
            </p>
          </section>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="sports-btn rounded-lg bg-gradient-to-b from-[#22D68A] via-[#10B981] to-[#047857] border-[#FFD447] text-white px-6 py-2.5 font-sports text-xs tracking-wider cursor-pointer"
            >
              GOT IT!
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
