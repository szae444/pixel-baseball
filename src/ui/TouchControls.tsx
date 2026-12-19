import React, { useRef, useState } from 'react';
import type { HudSnapshot, PitchType } from '../game/types';
import type { InputAction, InputManager } from '../game/input/InputManager';

export interface TouchControlsProps {
  hud: HudSnapshot;
  input: InputManager;
  visible: boolean;
}

const PITCH_OPTIONS: Array<{
  type: PitchType;
  label: string;
  action: InputAction;
}> = [
  { type: '4F', label: '4F', action: 'PITCH_SELECT_1' },
  { type: 'CB', label: 'CB', action: 'PITCH_SELECT_2' },
  { type: 'SL', label: 'SL', action: 'PITCH_SELECT_3' },
  { type: 'CH', label: 'CH', action: 'PITCH_SELECT_4' },
];

const STICK_MAX_RADIUS = 38;
const STICK_DEADZONE = 0.08;

export const TouchControls: React.FC<TouchControlsProps> = ({
  hud,
  input,
  visible,
}) => {
  const stickRef = useRef<HTMLDivElement | null>(null);
  const stickPointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);

  const [powerPitchOn, setPowerPitchOn] = useState(false);
  const [powerSwingHeld, setPowerSwingHeld] = useState(false);
  const [buntHeld, setBuntHeld] = useState(false);

  if (
    !visible ||
    hud.phase === 'TITLE' ||
    hud.phase === 'GAME_OVER' ||
    hud.phase === 'HALF_INNING_OVER'
  ) {
    return null;
  }

  const updateStickFromPointer = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rawX = clientX - cx;
    const rawY = clientY - cy;
    const dist = Math.hypot(rawX, rawY);

    if (dist === 0) {
      setKnobOffset({ x: 0, y: 0 });
      input.setTouchAxis(0, 0);
      return;
    }

    const clamped = Math.min(dist, STICK_MAX_RADIUS);
    const nx = (rawX / dist) * clamped;
    const ny = (rawY / dist) * clamped;
    setKnobOffset({ x: nx, y: ny });

    const normMag = clamped / STICK_MAX_RADIUS;
    if (normMag < STICK_DEADZONE) {
      input.setTouchAxis(0, 0);
    } else {
      input.setTouchAxis(nx / STICK_MAX_RADIUS, ny / STICK_MAX_RADIUS);
    }
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (stickPointerId.current !== null) return;
    stickPointerId.current = e.pointerId;
    setStickActive(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== stickPointerId.current) return;
    e.preventDefault();
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== stickPointerId.current) return;
    e.preventDefault();
    stickPointerId.current = null;
    setStickActive(false);
    setKnobOffset({ x: 0, y: 0 });
    input.setTouchAxis(0, 0);
  };

  const isPitchingMode =
    !hud.playerIsBatting &&
    (hud.phase === 'PRE_PITCH' ||
      hud.phase === 'PITCH_METER' ||
      hud.phase === 'PITCH_WINDUP' ||
      hud.phase === 'PITCH_FLIGHT');

  const isBattingMode =
    hud.playerIsBatting &&
    (hud.phase === 'PRE_PITCH' ||
      hud.phase === 'PITCH_WINDUP' ||
      hud.phase === 'PITCH_FLIGHT');

  const isBaserunningMode =
    hud.playerIsBatting &&
    (hud.phase === 'BALL_IN_PLAY' || hud.phase === 'HIT_STOP');

  const isFieldingMode =
    !hud.playerIsBatting &&
    (hud.phase === 'BALL_IN_PLAY' || hud.phase === 'HIT_STOP');

  const hasRunnersOnBase = hud.bases[0] || hud.bases[1] || hud.bases[2];

  const stickLabel = isPitchingMode
    ? 'AIM PITCH'
    : isBattingMode
      ? 'AIM PCI'
      : isFieldingMode
        ? 'MOVE FIELDER'
        : 'DIR';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between px-3 pb-3 sm:px-5 sm:pb-5 select-none">
      {/* LEFT: Virtual Thumbstick */}
      <div className="pointer-events-auto flex flex-col items-center gap-1.5">
        <div
          ref={stickRef}
          onPointerDown={handleStickDown}
          onPointerMove={handleStickMove}
          onPointerUp={handleStickUp}
          onPointerCancel={handleStickUp}
          style={{ touchAction: 'none' }}
          className={`relative w-28 h-28 sm:w-32 sm:h-32 rounded-full border-2 transition-colors flex items-center justify-center ${
            stickActive
              ? 'bg-slate-900/80 border-sky-400/90 shadow-[0_0_18px_rgba(56,189,248,0.35)]'
              : 'bg-slate-950/65 border-slate-500/70'
          }`}
        >
          {/* Subtle 4-way D-pad guide ticks */}
          <span className="absolute top-2 left-1/2 -translate-x-1/2 w-1.5 h-2.5 bg-slate-500/50 pointer-events-none" />
          <span className="absolute bottom-2 left-1/2 -translate-x-1/2 w-1.5 h-2.5 bg-slate-500/50 pointer-events-none" />
          <span className="absolute left-2 top-1/2 -translate-y-1/2 w-2.5 h-1.5 bg-slate-500/50 pointer-events-none" />
          <span className="absolute right-2 top-1/2 -translate-y-1/2 w-2.5 h-1.5 bg-slate-500/50 pointer-events-none" />

          {/* Tactile thumb puck */}
          <div
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
            className={`w-12 h-12 rounded-full border-2 pointer-events-none transition-shadow ${
              stickActive
                ? 'bg-sky-400/90 border-white shadow-[0_0_14px_rgba(56,189,248,0.85)]'
                : 'bg-slate-700/90 border-slate-300/80 shadow-md'
            }`}
          />
        </div>
        <span className="font-pixel text-[8px] text-slate-300/90 bg-slate-950/75 px-2 py-0.5 border border-slate-700/80">
          {stickLabel}
        </span>
      </div>

      {/* RIGHT: Context-Sensitive Action Cluster */}
      <div
        className="pointer-events-auto flex flex-col items-end gap-2"
        style={{ touchAction: 'none' }}
      >
        {/* PITCHING CONTROLS */}
        {isPitchingMode && (
          <div className="flex flex-col items-end gap-2">
            {/* Pitch Type Selector Pills */}
            <div className="grid grid-cols-4 gap-1.5">
              {PITCH_OPTIONS.map((p) => {
                const selected = hud.selectedPitch === p.type;
                return (
                  <button
                    key={p.type}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      input.triggerAction(p.action);
                    }}
                    className={`pixel-border px-2.5 py-2 font-pixel text-[10px] active:scale-95 transition-all cursor-pointer ${
                      selected
                        ? 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.7)]'
                        : 'bg-slate-900/88 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {/* PWR Toggle + Big PITCH Button */}
            <div className="flex items-end gap-2">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  const next = !powerPitchOn;
                  setPowerPitchOn(next);
                  input.setActionHeld('SWING_POWER_START', next);
                  input.triggerAction('PITCH_POWER_TOGGLE');
                }}
                className={`pixel-border h-14 px-3.5 font-pixel text-[10px] active:scale-95 transition-all cursor-pointer ${
                  powerPitchOn
                    ? 'bg-rose-600 text-white shadow-[0_0_14px_rgba(225,29,72,0.8)]'
                    : 'bg-slate-900/88 text-rose-300 hover:bg-slate-800'
                }`}
              >
                PWR
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  input.triggerAction('PITCH_ACTION');
                }}
                className="pixel-border w-28 h-20 sm:w-32 sm:h-22 bg-emerald-600 hover:bg-emerald-500 active:scale-95 active:bg-emerald-400 text-white font-pixel text-xs sm:text-sm shadow-[0_0_16px_rgba(16,185,129,0.5)] transition-all cursor-pointer flex flex-col items-center justify-center gap-1"
              >
                <span>{hud.phase === 'PITCH_METER' ? 'LOCK!' : 'PITCH'}</span>
                <span className="font-retro text-xs text-emerald-100/90 leading-none">
                  {hud.phase === 'PITCH_METER' ? 'TAP METER' : hud.selectedPitch}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* BATTING CONTROLS */}
        {isBattingMode && (
          <div className="flex flex-col items-end gap-2">
            {/* Top row: STEAL (if runners) + BUNT */}
            <div className="flex items-center gap-2">
              {hasRunnersOnBase && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    input.triggerAction('STEAL');
                  }}
                  className={`pixel-border px-3 py-2 font-pixel text-[9px] active:scale-95 transition-all cursor-pointer ${
                    hud.stealArmed
                      ? 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.8)]'
                      : 'bg-slate-900/88 text-amber-300 hover:bg-slate-800'
                  }`}
                >
                  {hud.stealArmed ? 'STEAL ON' : 'STEAL'}
                </button>
              )}

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setBuntHeld(true);
                  input.setActionHeld('BUNT_HOLD', true);
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  setBuntHeld(false);
                  input.setActionHeld('BUNT_HOLD', false);
                }}
                onPointerCancel={() => {
                  setBuntHeld(false);
                  input.setActionHeld('BUNT_HOLD', false);
                }}
                onPointerLeave={() => {
                  if (buntHeld) {
                    setBuntHeld(false);
                    input.setActionHeld('BUNT_HOLD', false);
                  }
                }}
                className={`pixel-border px-3.5 py-2 font-pixel text-[9px] active:scale-95 transition-all cursor-pointer ${
                  buntHeld
                    ? 'bg-sky-400 text-slate-950 shadow-[0_0_12px_rgba(56,189,248,0.85)]'
                    : 'bg-slate-900/88 text-sky-300 hover:bg-slate-800'
                }`}
              >
                BUNT
              </button>
            </div>

            {/* Bottom row: POWER (hold/release) + BIG SWING */}
            <div className="flex items-end gap-2">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setPowerSwingHeld(true);
                  input.setActionHeld('SWING_POWER_START', true);
                  input.triggerAction('SWING_POWER_START');
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  if (!powerSwingHeld) return;
                  setPowerSwingHeld(false);
                  input.setActionHeld('SWING_POWER_START', false);
                  input.triggerAction('SWING_POWER_RELEASE');
                }}
                onPointerCancel={() => {
                  if (!powerSwingHeld) return;
                  setPowerSwingHeld(false);
                  input.setActionHeld('SWING_POWER_START', false);
                  input.triggerAction('SWING_POWER_RELEASE');
                }}
                className={`pixel-border w-22 h-16 sm:w-24 sm:h-18 font-pixel text-[10px] active:scale-95 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                  powerSwingHeld
                    ? 'bg-rose-500 text-white shadow-[0_0_18px_rgba(244,63,94,0.9)]'
                    : 'bg-rose-950/90 text-rose-200 hover:bg-rose-900'
                }`}
              >
                <span>POWER</span>
                <span className="font-retro text-xs text-rose-200/80 leading-none">
                  HOLD
                </span>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  input.triggerAction('SWING_NORMAL');
                }}
                className="pixel-border w-28 h-20 sm:w-32 sm:h-22 bg-amber-500 hover:bg-amber-400 active:scale-95 active:bg-amber-300 text-slate-950 font-pixel text-xs sm:text-sm shadow-[0_0_18px_rgba(245,158,11,0.55)] transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5"
              >
                <span>SWING</span>
                <span className="font-retro text-xs text-slate-900/80 leading-none">
                  CONTACT
                </span>
              </button>
            </div>
          </div>
        )}

        {/* BASERUNNING CONTROLS */}
        {isBaserunningMode && (
          <div className="flex items-end gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                input.triggerAction('RETREAT_ALL');
              }}
              className="pixel-border w-26 h-18 sm:w-30 sm:h-20 bg-rose-700 hover:bg-rose-600 active:scale-95 text-white font-pixel text-[10px] sm:text-[11px] shadow-[0_0_14px_rgba(225,29,72,0.45)] cursor-pointer flex flex-col items-center justify-center gap-1"
            >
              <span>RETREAT</span>
              <span className="font-retro text-xs text-rose-100/85 leading-none">
                ALL BACK
              </span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                input.triggerAction('ADVANCE_ALL');
              }}
              className="pixel-border w-28 h-20 sm:w-32 sm:h-22 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-pixel text-[10px] sm:text-xs shadow-[0_0_16px_rgba(16,185,129,0.55)] cursor-pointer flex flex-col items-center justify-center gap-1"
            >
              <span>ADVANCE</span>
              <span className="font-retro text-xs text-emerald-100/90 leading-none">
                RUN ALL
              </span>
            </button>
          </div>
        )}

        {/* FIELDING CONTROLS */}
        {isFieldingMode && (
          <div className="flex items-end gap-2.5">
            {/* Utility column: SWITCH, CUT, DIVE */}
            <div className="flex flex-col gap-1.5">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    input.triggerAction('SWITCH_FIELDER');
                  }}
                  className="pixel-border px-2.5 py-2 bg-slate-900/90 hover:bg-slate-800 active:scale-95 text-sky-300 font-pixel text-[8px] cursor-pointer"
                >
                  SWITCH
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    input.triggerAction('THROW_RELAY');
                  }}
                  className="pixel-border px-2.5 py-2 bg-slate-900/90 hover:bg-slate-800 active:scale-95 text-amber-300 font-pixel text-[8px] cursor-pointer"
                >
                  CUT
                </button>
              </div>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  input.triggerAction('DIVE');
                }}
                className="pixel-border h-14 px-4 bg-sky-600 hover:bg-sky-500 active:scale-95 text-white font-pixel text-[10px] shadow-[0_0_14px_rgba(2,132,199,0.5)] cursor-pointer"
              >
                DIVE / JUMP
              </button>
            </div>

            {/* Spatial 4-Base Diamond Throw Pad */}
            <div className="relative w-32 h-32 sm:w-36 sm:h-36">
              {/* 2B (Top) */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  input.triggerAction('THROW_2');
                }}
                className={`pixel-border absolute top-0 left-1/2 -translate-x-1/2 w-12 h-11 font-pixel text-[10px] active:scale-95 cursor-pointer ${
                  hud.queuedThrowBase === 2
                    ? 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.9)]'
                    : 'bg-slate-900/92 text-white hover:bg-slate-800'
                }`}
              >
                2B
              </button>

              {/* 3B (Left) */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  input.triggerAction('THROW_3');
                }}
                className={`pixel-border absolute left-0 top-1/2 -translate-y-1/2 w-12 h-11 font-pixel text-[10px] active:scale-95 cursor-pointer ${
                  hud.queuedThrowBase === 3
                    ? 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.9)]'
                    : 'bg-slate-900/92 text-white hover:bg-slate-800'
                }`}
              >
                3B
              </button>

              {/* 1B (Right) */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  input.triggerAction('THROW_1');
                }}
                className={`pixel-border absolute right-0 top-1/2 -translate-y-1/2 w-12 h-11 font-pixel text-[10px] active:scale-95 cursor-pointer ${
                  hud.queuedThrowBase === 1
                    ? 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.9)]'
                    : 'bg-slate-900/92 text-white hover:bg-slate-800'
                }`}
              >
                1B
              </button>

              {/* HOME (Bottom) */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  input.triggerAction('THROW_HOME');
                }}
                className={`pixel-border absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-11 font-pixel text-[9px] active:scale-95 cursor-pointer ${
                  hud.queuedThrowBase === 0
                    ? 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.9)]'
                    : 'bg-rose-950/92 text-rose-200 hover:bg-rose-900'
                }`}
              >
                HOME
              </button>

              {/* Center decorative diamond */}
              <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rotate-45 border border-emerald-400/50 bg-emerald-500/20" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
