import React, { useRef, useState } from 'react';
import type { HudSnapshot, PitchType, SwingMode } from '../game/types';
import type { InputManager } from '../game/input/InputManager';

export interface TouchControlsProps {
  hud: HudSnapshot;
  input: InputManager;
  visible: boolean;
  onSetSwingMode: (mode: SwingMode) => void;
  onSetPitch: (pitch: PitchType) => void;
  onDragAim: (dx: number, dy: number) => void;
}

const PITCH_BTNS: Array<{ type: PitchType; label: string; color: string }> = [
  { type: '4F', label: 'FB', color: 'border-rose-400 bg-rose-600/85 text-white' },
  { type: 'SL', label: 'SL', color: 'border-sky-400 bg-sky-600/85 text-white' },
  { type: 'CB', label: 'CB', color: 'border-amber-400 bg-amber-600/85 text-white' },
  { type: 'CH', label: 'CH', color: 'border-emerald-400 bg-emerald-600/85 text-white' },
];

export const TouchControls: React.FC<TouchControlsProps> = ({
  hud,
  input,
  visible,
  onSetSwingMode,
  onSetPitch,
  onDragAim,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  if (!visible || hud.phase === 'TITLE' || hud.phase === 'GAME_OVER') {
    return null;
  }

  const isAtBat =
    hud.phase === 'PRE_PITCH' ||
    hud.phase === 'PITCH_METER' ||
    hud.phase === 'PITCH_WINDUP' ||
    hud.phase === 'PITCH_FLIGHT';
  const isBallInPlay = hud.phase === 'BALL_IN_PLAY';
  const hasRunners = hud.bases[0] || hud.bases[1] || hud.bases[2];

  const handlePadDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    lastPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePadMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId || !padRef.current) return;
    e.preventDefault();
    const rect = padRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const rawX = e.clientX - cx;
    const rawY = e.clientY - cy;
    const dist = Math.hypot(rawX, rawY) || 1;
    const clamped = Math.min(dist, maxR);
    const nx = (rawX / dist) * (clamped / maxR);
    const ny = (rawY / dist) * (clamped / maxR);
    setKnob({ x: nx * maxR, y: ny * maxR });

    if (isAtBat && lastPosRef.current) {
      // Baseball 9 1:1 responsive cursor drag!
      const dx = (e.clientX - lastPosRef.current.x) / 36;
      const dy = (e.clientY - lastPosRef.current.y) / 36;
      onDragAim(dx, dy);
      lastPosRef.current = { x: e.clientX, y: e.clientY };
    } else {
      input.setTouchAxis(nx, ny);
    }
  };

  const handlePadUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    lastPosRef.current = null;
    setKnob({ x: 0, y: 0 });
    input.setTouchAxis(0, 0);
  };

  const swingBtnStyle =
    hud.swingMode === 'POWER'
      ? 'from-red-500 to-rose-700 border-amber-300 shadow-[0_0_24px_rgba(239,68,68,0.55)]'
      : hud.swingMode === 'BUNT'
        ? 'from-amber-400 to-amber-600 border-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.5)]'
        : 'from-sky-400 to-blue-600 border-sky-200 shadow-[0_0_24px_rgba(56,189,248,0.5)]';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-4 pb-4 sm:px-6 sm:pb-5 flex items-end justify-between gap-4">
      {/* Left: Baseball 9 Drag Aim / Move Pad */}
      <div className="pointer-events-auto flex flex-col items-center gap-1.5">
        <div
          ref={padRef}
          onPointerDown={handlePadDown}
          onPointerMove={handlePadMove}
          onPointerUp={handlePadUp}
          onPointerCancel={handlePadUp}
          style={{ touchAction: 'none' }}
          className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-slate-950/60 border-2 border-white/25 backdrop-blur-sm flex items-center justify-center cursor-grab active:cursor-grabbing"
          aria-label="Aim cursor or move fielder"
        >
          <div className="w-10 h-10 rounded-full border border-white/15" />
          <div
            className="absolute w-11 h-11 rounded-full bg-white/90 border-2 border-sky-400 shadow-lg pointer-events-none"
            style={{
              transform: `translate(${knob.x}px, ${knob.y}px)`,
            }}
          />
        </div>
        <span className="font-pixel text-[8px] text-white/75 tracking-wider bg-slate-950/70 px-2 py-0.5 rounded">
          {isAtBat ? 'DRAG AIM' : 'MOVE'}
        </span>
      </div>

      {/* Right: Baseball 9 Signature Action Cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-2.5">
        {/* BATTING CONTROLS (Baseball 9: Contact / Power / Bunt toggle + Big Circular SWING) */}
        {isAtBat && hud.playerIsBatting && (
          <>
            <div className="flex items-center gap-1.5">
              {hasRunners && hud.phase === 'PRE_PITCH' && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    input.triggerAction('STEAL');
                  }}
                  className={`px-2.5 py-1.5 rounded-full font-pixel text-[8px] border transition-colors cursor-pointer ${
                    hud.stealArmed
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-slate-950/75 text-amber-300 border-amber-400/50'
                  }`}
                >
                  {hud.stealArmed ? 'STEAL ON' : 'STEAL'}
                </button>
              )}

              {(['CONTACT', 'POWER', 'BUNT'] as SwingMode[]).map((mode) => {
                const active = hud.swingMode === mode;
                const activeCls =
                  mode === 'POWER'
                    ? 'bg-red-600 text-white border-red-300'
                    : mode === 'BUNT'
                      ? 'bg-amber-500 text-slate-950 border-amber-200'
                      : 'bg-sky-500 text-white border-sky-200';
                return (
                  <button
                    key={mode}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      onSetSwingMode(mode);
                    }}
                    className={`px-3 py-1.5 rounded-full font-pixel text-[8px] sm:text-[9px] border transition-all cursor-pointer ${
                      active
                        ? `${activeCls} scale-105 shadow-md`
                        : 'bg-slate-950/75 text-white/75 border-white/20 hover:text-white'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                input.triggerAction('SWING_NORMAL');
              }}
              className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-b border-[3px] flex flex-col items-center justify-center active:scale-95 transition-transform cursor-pointer ${swingBtnStyle}`}
            >
              <span className="font-pixel text-[11px] sm:text-xs text-white drop-shadow">
                SWING
              </span>
              <span className="font-pixel text-[7px] text-white/85 mt-1">
                {hud.swingMode}
              </span>
            </button>
          </>
        )}

        {/* PITCHING CONTROLS (Baseball 9: 4 Pitch Pills + Big Circular PITCH Ring Button) */}
        {isAtBat && !hud.playerIsBatting && (
          <>
            <div className="flex items-center gap-1.5">
              {PITCH_BTNS.map((p) => {
                const active = hud.selectedPitch === p.type;
                return (
                  <button
                    key={p.type}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      onSetPitch(p.type);
                    }}
                    className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full font-pixel text-[9px] border-2 transition-all cursor-pointer ${
                      active
                        ? `${p.color} scale-110 shadow-lg`
                        : 'bg-slate-950/75 text-white/70 border-white/25 hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                input.triggerAction('PITCH_ACTION');
              }}
              className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-b border-[3px] flex flex-col items-center justify-center active:scale-95 transition-transform cursor-pointer ${
                hud.phase === 'PITCH_METER'
                  ? 'from-emerald-400 to-emerald-600 border-emerald-200 shadow-[0_0_26px_rgba(52,211,153,0.65)]'
                  : 'from-amber-400 to-orange-600 border-amber-200 shadow-[0_0_24px_rgba(251,191,36,0.55)]'
              }`}
            >
              <span className="font-pixel text-[11px] sm:text-xs text-white drop-shadow">
                {hud.phase === 'PITCH_METER' ? 'THROW!' : 'PITCH'}
              </span>
              <span className="font-pixel text-[7px] text-white/85 mt-1">
                {hud.phase === 'PITCH_METER' ? 'ON GREEN' : hud.selectedPitch}
              </span>
            </button>
          </>
        )}

        {/* BASERUNNING CONTROLS */}
        {isBallInPlay && hud.playerIsBatting && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                input.triggerAction('RETREAT_ALL');
              }}
              className="px-4 py-4 rounded-2xl bg-amber-500/90 border-2 border-amber-200 font-pixel text-[9px] text-slate-950 active:scale-95 cursor-pointer"
            >
              &lt;&lt; BACK
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                input.triggerAction('ADVANCE_ALL');
              }}
              className="px-5 py-4 rounded-2xl bg-emerald-500/95 border-2 border-emerald-200 font-pixel text-[10px] text-slate-950 shadow-lg active:scale-95 cursor-pointer"
            >
              RUN &gt;&gt;
            </button>
          </div>
        )}

        {/* FIELDING CONTROLS (Baseball 9 Diamond Throw Pad + Dive) */}
        {isBallInPlay && !hud.playerIsBatting && (
          <div className="flex items-end gap-3">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                input.triggerAction('DIVE');
              }}
              className="px-3.5 py-3 rounded-xl bg-amber-500/90 border-2 border-amber-200 font-pixel text-[9px] text-slate-950 active:scale-95 cursor-pointer"
            >
              DIVE
            </button>

            <div className="grid grid-cols-3 gap-1 w-32 h-32">
              <div />
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  input.triggerAction('THROW_2');
                }}
                className="rounded-lg bg-slate-900/90 border-2 border-sky-400 font-pixel text-[9px] text-white active:bg-sky-500 cursor-pointer"
              >
                2B
              </button>
              <div />
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  input.triggerAction('THROW_3');
                }}
                className="rounded-lg bg-slate-900/90 border-2 border-sky-400 font-pixel text-[9px] text-white active:bg-sky-500 cursor-pointer"
              >
                3B
              </button>
              <div className="flex items-center justify-center font-pixel text-[7px] text-white/50">
                THROW
              </div>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  input.triggerAction('THROW_1');
                }}
                className="rounded-lg bg-slate-900/90 border-2 border-sky-400 font-pixel text-[9px] text-white active:bg-sky-500 cursor-pointer"
              >
                1B
              </button>
              <div />
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  input.triggerAction('THROW_HOME');
                }}
                className="rounded-lg bg-rose-600/90 border-2 border-rose-300 font-pixel text-[8px] text-white active:bg-rose-500 cursor-pointer"
              >
                HOME
              </button>
              <div />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
