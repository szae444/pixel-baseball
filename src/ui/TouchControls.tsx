import React, { useRef, useState } from 'react';
import type { BaseIndex, HudSnapshot, PitchType, SwingMode } from '../game/types';
import type { InputManager } from '../game/input/InputManager';

export interface TouchControlsProps {
  hud: HudSnapshot;
  input: InputManager;
  visible: boolean;
  onSetSwingMode: (mode: SwingMode) => void;
  onSetPitch: (pitch: PitchType) => void;
  onDragAim: (dx: number, dy: number) => void;
}

interface PitchBtnMeta {
  type: PitchType;
  label: string;
  activeClass: string;
  inactiveBorder: string;
  inactiveArrow: string;
  arcOffset: string;
}

const PITCH_BTNS: PitchBtnMeta[] = [
  {
    type: '4F',
    label: 'FB',
    activeClass:
      'from-rose-500 via-red-600 to-rose-800 border-rose-200 text-white shadow-[0_0_18px_rgba(244,63,94,0.65)]',
    inactiveBorder: 'border-rose-400/45 hover:border-rose-300/80',
    inactiveArrow: 'text-rose-400',
    arcOffset: 'translate-y-2.5',
  },
  {
    type: 'SL',
    label: 'SL',
    activeClass:
      'from-sky-400 via-sky-500 to-blue-700 border-sky-200 text-white shadow-[0_0_18px_rgba(56,189,248,0.65)]',
    inactiveBorder: 'border-sky-400/45 hover:border-sky-300/80',
    inactiveArrow: 'text-sky-400',
    arcOffset: 'translate-y-0.5',
  },
  {
    type: 'CB',
    label: 'CB',
    activeClass:
      'from-amber-400 via-amber-500 to-orange-600 border-amber-200 text-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.65)]',
    inactiveBorder: 'border-amber-400/45 hover:border-amber-300/80',
    inactiveArrow: 'text-amber-400',
    arcOffset: 'translate-y-0',
  },
  {
    type: 'CH',
    label: 'CH',
    activeClass:
      'from-emerald-400 via-emerald-500 to-teal-700 border-emerald-200 text-white shadow-[0_0_18px_rgba(52,211,153,0.65)]',
    inactiveBorder: 'border-emerald-400/45 hover:border-emerald-300/80',
    inactiveArrow: 'text-emerald-400',
    arcOffset: 'translate-y-1.5',
  },
];

const PITCH_LABEL_MAP: Record<PitchType, string> = {
  '4F': 'FB',
  SL: 'SL',
  CB: 'CB',
  CH: 'CH',
};

const BaseballSeamsSvg: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 100 100"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none absolute inset-0 w-full h-full ${className ?? ''}`}
  >
    {/* Left & right curved baseball seam arcs */}
    <path
      d="M 22 14 C 35 34 35 66 22 86"
      stroke="rgba(255,255,255,0.28)"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M 78 14 C 65 34 65 66 78 86"
      stroke="rgba(255,255,255,0.28)"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    {/* Left stitch ticks */}
    <g stroke="rgba(255,255,255,0.48)" strokeWidth="1.5" strokeLinecap="round">
      <line x1="23" y1="22" x2="28" y2="20" />
      <line x1="27" y1="32" x2="32" y2="30" />
      <line x1="29" y1="43" x2="34" y2="42" />
      <line x1="29" y1="57" x2="34" y2="58" />
      <line x1="27" y1="68" x2="32" y2="70" />
      <line x1="23" y1="78" x2="28" y2="80" />
    </g>
    {/* Right stitch ticks */}
    <g stroke="rgba(255,255,255,0.48)" strokeWidth="1.5" strokeLinecap="round">
      <line x1="77" y1="22" x2="72" y2="20" />
      <line x1="73" y1="32" x2="68" y2="30" />
      <line x1="71" y1="43" x2="66" y2="42" />
      <line x1="71" y1="57" x2="66" y2="58" />
      <line x1="73" y1="68" x2="68" y2="70" />
      <line x1="77" y1="78" x2="72" y2="80" />
    </g>
  </svg>
);

const FlameIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 16 16"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M8.6 1.2c.2 1.8-.8 3-1.7 4-1 1.1-1.7 2.1-1.7 3.6 0 1.4.8 2.6 2 3.2-.5-.8-.5-1.9.2-2.7.5-.6 1.1-1.1 1.3-1.9.8.9 1.6 2.1 1.6 3.5 0 .4-.1.8-.2 1.1 1.4-.8 2.3-2.3 2.3-4.1 0-2.7-1.7-4.8-3.8-6.7z" />
    <path d="M8 14.8c2.9 0 5-2.1 5-4.9 0-3.1-2-5.7-4.6-8.1-.1 1.6-.9 2.8-1.9 3.9-1.1 1.2-2 2.4-2 4.1 0 2.8 1.5 5 3.5 5z" fillOpacity="0.35" />
  </svg>
);

const PitchBreakArrow: React.FC<{ type: PitchType; className?: string }> = ({
  type,
  className,
}) => {
  switch (type) {
    case '4F':
      // Straight up (fastball)
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
          <path
            d="M10 16.5V4M6 8L10 4L14 8"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'SL':
      // Sweeping right (slider)
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
          <path
            d="M4.5 15.5C5.5 9.5 9 7.5 16 7.5M12.5 4.2L16 7.5L12.5 10.8"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'CB':
      // Curving down (curveball)
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
          <path
            d="M5.5 5C10.8 5 13.2 8.2 12.8 16M9.5 12.8L12.8 16L16 12.6"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'CH':
      // Fading down-left (changeup)
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
          <path
            d="M14.8 4.8C13.6 10 10.6 12.8 5 15.2M5.2 11.2L5 15.2L9 15.4"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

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
  const [isDragging, setIsDragging] = useState(false);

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
  const isPitchMeter = hud.phase === 'PITCH_METER';

  const handlePadDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture errors
    }
    pointerIdRef.current = e.pointerId;
    lastPosRef.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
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
      // Baseball 9 1:1 responsive cursor drag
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
    setIsDragging(false);
    input.setTouchAxis(0, 0);
  };

  const handlePrimaryPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    cb: () => void,
  ) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    cb();
  };

  const swingTheme =
    hud.swingMode === 'POWER'
      ? {
          btn: 'from-red-500 via-rose-600 to-red-800 border-amber-300/95 shadow-[0_0_28px_rgba(239,68,68,0.6),inset_0_2px_8px_rgba(255,255,255,0.45)]',
          ring: 'ring-red-400/40',
          subBg: 'bg-red-950/60 text-amber-200 border-amber-300/40',
        }
      : hud.swingMode === 'BUNT'
        ? {
            btn: 'from-amber-300 via-amber-500 to-orange-600 border-amber-100/95 shadow-[0_0_24px_rgba(245,158,11,0.55),inset_0_2px_8px_rgba(255,255,255,0.55)]',
            ring: 'ring-amber-300/40',
            subBg: 'bg-amber-950/55 text-amber-100 border-amber-200/40',
          }
        : {
            btn: 'from-sky-400 via-sky-500 to-blue-700 border-sky-200/95 shadow-[0_0_28px_rgba(56,189,248,0.58),inset_0_2px_8px_rgba(255,255,255,0.5)]',
            ring: 'ring-sky-300/40',
            subBg: 'bg-sky-950/55 text-sky-100 border-sky-200/40',
          };

  const renderThrowBaseButton = (
    base: BaseIndex,
    label: string,
    action: 'THROW_1' | 'THROW_2' | 'THROW_3' | 'THROW_HOME',
    isHome = false,
  ) => {
    const queued = hud.queuedThrowBase === base;
    return (
      <button
        type="button"
        onPointerDown={(e) =>
          handlePrimaryPointerDown(e, () => input.triggerAction(action))
        }
        style={{ touchAction: 'none' }}
        className={`relative flex items-center justify-center rounded-xl border-2 font-['Russo_One',sans-serif] tracking-wide transition-all duration-100 active:scale-90 cursor-pointer select-none ${
          isHome
            ? queued
              ? 'bg-gradient-to-b from-rose-400 to-red-600 border-white text-white shadow-[0_0_18px_rgba(244,63,94,0.85)] scale-105'
              : 'bg-gradient-to-b from-rose-600/90 to-rose-800/90 border-rose-300/80 text-white hover:brightness-110 shadow-md'
            : queued
              ? 'bg-gradient-to-b from-sky-400 to-blue-600 border-white text-white shadow-[0_0_18px_rgba(56,189,248,0.85)] scale-105'
              : 'bg-slate-900/85 backdrop-blur-md border-sky-400/75 text-white hover:bg-slate-800/90 hover:border-sky-300 shadow-md'
        } ${isHome ? 'text-[10px] sm:text-[11px]' : 'text-xs sm:text-sm'}`}
      >
        <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">{label}</span>
      </button>
    );
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-7 sm:pb-6 flex items-end justify-between gap-4 select-none">
      {/* LEFT THUMB ZONE: Baseball 9 Sports-Glass Drag Aim / Move Pad */}
      <div className="pointer-events-auto flex flex-col items-center gap-2">
        <div
          ref={padRef}
          onPointerDown={handlePadDown}
          onPointerMove={handlePadMove}
          onPointerUp={handlePadUp}
          onPointerCancel={handlePadUp}
          style={{ touchAction: 'none' }}
          aria-label={isAtBat ? 'Aim cursor' : 'Move fielder'}
          className={`relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-slate-950/55 backdrop-blur-md border-2 flex items-center justify-center cursor-grab active:cursor-grabbing transition-[border-color,box-shadow] duration-150 ${
            isDragging
              ? isAtBat
                ? 'border-sky-300/80 shadow-[0_0_26px_rgba(56,189,248,0.42),inset_0_0_22px_rgba(56,189,248,0.18)]'
                : 'border-emerald-300/80 shadow-[0_0_26px_rgba(52,211,153,0.42),inset_0_0_22px_rgba(52,211,153,0.18)]'
              : 'border-white/25 hover:border-white/40 shadow-[0_8px_28px_rgba(0,0,0,0.55),inset_0_1px_12px_rgba(255,255,255,0.08)]'
          }`}
        >
          {/* Subtle crosshair rings & cardinal ticks */}
          <svg
            viewBox="0 0 120 120"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full"
          >
            <circle
              cx="60"
              cy="60"
              r="46"
              stroke="rgba(255,255,255,0.13)"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
            <circle
              cx="60"
              cy="60"
              r="26"
              stroke={
                isAtBat ? 'rgba(56,189,248,0.28)' : 'rgba(52,211,153,0.28)'
              }
              strokeWidth="1.2"
            />
            <line
              x1="60"
              y1="8"
              x2="60"
              y2="18"
              stroke="rgba(255,255,255,0.3)"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <line
              x1="60"
              y1="102"
              x2="60"
              y2="112"
              stroke="rgba(255,255,255,0.3)"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <line
              x1="8"
              y1="60"
              x2="18"
              y2="60"
              stroke="rgba(255,255,255,0.3)"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <line
              x1="102"
              y1="60"
              x2="112"
              y2="60"
              stroke="rgba(255,255,255,0.3)"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>

          {/* Tactile Thumb Puck */}
          <div
            className={`pointer-events-none absolute w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 flex items-center justify-center bg-gradient-to-b from-white via-slate-100 to-slate-300 shadow-[0_4px_14px_rgba(0,0,0,0.55)] ${
              isAtBat ? 'border-sky-400' : 'border-emerald-400'
            } ${isDragging ? 'transition-none scale-105' : 'transition-transform duration-150 ease-out'}`}
            style={{
              transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
            }}
          >
            <div
              className={`w-3 h-3 rounded-full border ${
                isAtBat
                  ? 'bg-sky-400/25 border-sky-500/70'
                  : 'bg-emerald-400/25 border-emerald-500/70'
              }`}
            />
          </div>
        </div>

        <span className="-skew-x-6 px-2.5 py-0.5 rounded-sm bg-slate-950/75 border border-white/15 backdrop-blur-sm shadow-sm">
          <span className="block skew-x-6 font-['Chakra_Petch',sans-serif] font-bold text-[10px] sm:text-[11px] tracking-[0.14em] text-white/85 uppercase">
            {isAtBat ? 'AIM CURSOR' : 'MOVE FIELDER'}
          </span>
        </span>
      </div>

      {/* RIGHT THUMB ZONE: Baseball 9 Signature Action Cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-2.5">
        {/* BATTING: Curved Angled Sports Pills + Iconic Circular Baseball SWING */}
        {isAtBat && hud.playerIsBatting && (
          <div className="flex flex-col items-end gap-2">
            {/* Curving Arc of Mode Pills (+ STEAL when runners on base) */}
            <div className="flex items-end gap-1.5 sm:gap-2 pr-1">
              {hasRunners && hud.phase === 'PRE_PITCH' && (
                <button
                  type="button"
                  onPointerDown={(e) =>
                    handlePrimaryPointerDown(e, () => input.triggerAction('STEAL'))
                  }
                  style={{ touchAction: 'none' }}
                  className={`translate-y-3 -skew-x-10 px-2.5 sm:px-3 py-1.5 rounded-md border text-[10px] sm:text-[11px] font-['Chakra_Petch',sans-serif] font-bold tracking-wider uppercase transition-all duration-100 active:scale-95 cursor-pointer ${
                    hud.stealArmed
                      ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.7)] scale-105'
                      : 'bg-slate-950/80 backdrop-blur-md text-amber-300 border-amber-400/55 hover:border-amber-300 hover:bg-slate-900/90'
                  }`}
                >
                  <span className="block skew-x-10">
                    {hud.stealArmed ? 'STEAL ON' : 'STEAL'}
                  </span>
                </button>
              )}

              {(
                [
                  {
                    mode: 'CONTACT' as SwingMode,
                    arc: 'translate-y-2',
                    activeCls:
                      'bg-gradient-to-b from-sky-400 to-blue-600 text-white border-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.65)] scale-105',
                    inactiveCls:
                      'bg-slate-950/75 text-sky-200/80 border-sky-400/35 hover:border-sky-300/75 hover:text-white',
                  },
                  {
                    mode: 'POWER' as SwingMode,
                    arc: 'translate-y-0',
                    activeCls:
                      'bg-gradient-to-b from-red-500 to-rose-700 text-white border-red-200 shadow-[0_0_16px_rgba(239,68,68,0.7)] scale-105',
                    inactiveCls:
                      'bg-slate-950/75 text-rose-200/80 border-rose-400/35 hover:border-rose-300/75 hover:text-white',
                  },
                  {
                    mode: 'BUNT' as SwingMode,
                    arc: 'translate-y-1.5',
                    activeCls:
                      'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.65)] scale-105',
                    inactiveCls:
                      'bg-slate-950/75 text-amber-200/80 border-amber-400/35 hover:border-amber-300/75 hover:text-white',
                  },
                ] as const
              ).map(({ mode, arc, activeCls, inactiveCls }) => {
                const active = hud.swingMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onPointerDown={(e) =>
                      handlePrimaryPointerDown(e, () => onSetSwingMode(mode))
                    }
                    style={{ touchAction: 'none' }}
                    className={`${arc} -skew-x-10 px-2.5 sm:px-3.5 py-1.5 rounded-md border backdrop-blur-md font-['Chakra_Petch',sans-serif] font-bold text-[10px] sm:text-[11px] tracking-wider uppercase transition-all duration-100 active:scale-95 cursor-pointer ${
                      active ? activeCls : inactiveCls
                    }`}
                  >
                    <span className="flex items-center gap-1 skew-x-10">
                      {mode === 'POWER' && (
                        <FlameIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                      )}
                      {mode}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Iconic Circular Baseball SWING Button */}
            <button
              type="button"
              onPointerDown={(e) =>
                handlePrimaryPointerDown(e, () =>
                  input.triggerAction('SWING_NORMAL'),
                )
              }
              style={{ touchAction: 'none' }}
              className={`relative overflow-hidden w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-b border-[3px] ring-4 ${swingTheme.ring} ${swingTheme.btn} flex flex-col items-center justify-center active:scale-95 hover:brightness-110 transition-all duration-100 cursor-pointer`}
            >
              {/* Top specular sports-gloss sheen */}
              <div className="pointer-events-none absolute inset-x-3 top-1 h-1/3 rounded-full bg-gradient-to-b from-white/35 to-transparent" />
              {/* Baseball stitching arcs */}
              <BaseballSeamsSvg />
              <span className="relative z-10 font-['Russo_One',sans-serif] text-xl sm:text-2xl tracking-wider text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)] leading-none">
                SWING
              </span>
              <span
                className={`relative z-10 mt-1.5 px-2 py-0.5 rounded-full border font-['Chakra_Petch',sans-serif] font-bold text-[9px] sm:text-[10px] tracking-[0.14em] leading-none uppercase ${swingTheme.subBg}`}
              >
                {hud.swingMode}
              </span>
            </button>
          </div>
        )}

        {/* PITCHING: 4 Circular Repertoire Buttons w/ Break Arrows + Circular PITCH / LOCK! */}
        {isAtBat && !hud.playerIsBatting && (
          <div className="flex flex-col items-end gap-2">
            {/* Curving Arc of 4 Pitch Repertoire Buttons */}
            <div className="flex items-end gap-1.5 sm:gap-2 pr-0.5">
              {PITCH_BTNS.map((p) => {
                const active = hud.selectedPitch === p.type;
                return (
                  <button
                    key={p.type}
                    type="button"
                    onPointerDown={(e) =>
                      handlePrimaryPointerDown(e, () => onSetPitch(p.type))
                    }
                    style={{ touchAction: 'none' }}
                    aria-label={`Select ${p.label} pitch`}
                    className={`${p.arcOffset} relative w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 flex flex-col items-center justify-center transition-all duration-100 active:scale-90 cursor-pointer ${
                      active
                        ? `bg-gradient-to-b ${p.activeClass} scale-110`
                        : `bg-slate-950/75 backdrop-blur-md text-white/80 ${p.inactiveBorder} hover:bg-slate-900/90 hover:text-white`
                    }`}
                  >
                    <PitchBreakArrow
                      type={p.type}
                      className={`w-4 h-4 sm:w-[18px] sm:h-[18px] ${
                        active ? 'text-current' : p.inactiveArrow
                      }`}
                    />
                    <span className="font-['Russo_One',sans-serif] text-[10px] sm:text-[11px] leading-none tracking-wide mt-0.5">
                      {p.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Iconic Circular PITCH / LOCK! Button */}
            <button
              type="button"
              onPointerDown={(e) =>
                handlePrimaryPointerDown(e, () =>
                  input.triggerAction('PITCH_ACTION'),
                )
              }
              style={{ touchAction: 'none' }}
              className={`relative overflow-hidden w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-b border-[3px] ring-4 flex flex-col items-center justify-center active:scale-95 hover:brightness-110 transition-all duration-100 cursor-pointer ${
                isPitchMeter
                  ? 'from-emerald-400 via-emerald-500 to-teal-700 border-emerald-100 ring-emerald-300/55 shadow-[0_0_32px_rgba(52,211,153,0.8),inset_0_2px_10px_rgba(255,255,255,0.55)]'
                  : 'from-amber-400 via-orange-500 to-orange-700 border-amber-200 ring-amber-400/35 shadow-[0_0_26px_rgba(251,146,60,0.55),inset_0_2px_8px_rgba(255,255,255,0.45)]'
              }`}
            >
              {/* Pulsing lock-in halo during PITCH_METER */}
              {isPitchMeter && (
                <span className="pointer-events-none absolute inset-1.5 rounded-full border-2 border-white/75 animate-pulse" />
              )}
              <div className="pointer-events-none absolute inset-x-3 top-1 h-1/3 rounded-full bg-gradient-to-b from-white/35 to-transparent" />
              <BaseballSeamsSvg />
              <span className="relative z-10 font-['Russo_One',sans-serif] text-xl sm:text-2xl tracking-wider text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)] leading-none">
                {isPitchMeter ? 'LOCK!' : 'PITCH'}
              </span>
              <span
                className={`relative z-10 mt-1.5 px-2 py-0.5 rounded-full border font-['Chakra_Petch',sans-serif] font-bold text-[9px] sm:text-[10px] tracking-[0.14em] leading-none uppercase ${
                  isPitchMeter
                    ? 'bg-emerald-950/55 text-emerald-100 border-emerald-200/50'
                    : 'bg-orange-950/55 text-amber-100 border-amber-200/40'
                }`}
              >
                {isPitchMeter ? 'BULLSEYE' : PITCH_LABEL_MAP[hud.selectedPitch]}
              </span>
            </button>
          </div>
        )}

        {/* BASERUNNING: High-Contrast RUN ALL >> & BACK << Sports Buttons */}
        {isBallInPlay && hud.playerIsBatting && (
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onPointerDown={(e) =>
                handlePrimaryPointerDown(e, () =>
                  input.triggerAction('RETREAT_ALL'),
                )
              }
              style={{ touchAction: 'none' }}
              className="relative overflow-hidden -skew-x-6 px-4 sm:px-5 py-3.5 sm:py-4 rounded-xl bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 border-2 border-amber-100 text-slate-950 shadow-[0_6px_22px_rgba(245,158,11,0.45),inset_0_2px_6px_rgba(255,255,255,0.5)] hover:brightness-110 active:scale-95 transition-all duration-100 cursor-pointer"
            >
              <span className="block skew-x-6 font-['Russo_One',sans-serif] text-sm sm:text-base tracking-wide">
                BACK &lt;&lt;
              </span>
            </button>

            <button
              type="button"
              onPointerDown={(e) =>
                handlePrimaryPointerDown(e, () =>
                  input.triggerAction('ADVANCE_ALL'),
                )
              }
              style={{ touchAction: 'none' }}
              className="relative overflow-hidden -skew-x-6 px-5 sm:px-6 py-3.5 sm:py-4 rounded-xl bg-gradient-to-b from-emerald-400 via-emerald-500 to-teal-700 border-2 border-emerald-100 text-white shadow-[0_6px_24px_rgba(16,185,129,0.55),inset_0_2px_6px_rgba(255,255,255,0.45)] hover:brightness-110 active:scale-95 transition-all duration-100 cursor-pointer"
            >
              <span className="block skew-x-6 font-['Russo_One',sans-serif] text-sm sm:text-base tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                RUN ALL &gt;&gt;
              </span>
            </button>
          </div>
        )}

        {/* FIELDING: 4-Base Diamond Throw Pad (2B, 1B, 3B, HOME) + DIVE Button */}
        {isBallInPlay && !hud.playerIsBatting && (
          <div className="flex items-end gap-3 sm:gap-4">
            {/* Tactile DIVE Button */}
            <button
              type="button"
              onPointerDown={(e) =>
                handlePrimaryPointerDown(e, () => input.triggerAction('DIVE'))
              }
              style={{ touchAction: 'none' }}
              className="relative overflow-hidden w-16 h-16 sm:w-[4.5rem] sm:h-[4.5rem] rounded-full bg-gradient-to-b from-amber-300 via-amber-500 to-orange-600 border-2 border-amber-100 ring-2 ring-amber-400/35 text-slate-950 shadow-[0_6px_22px_rgba(245,158,11,0.5),inset_0_2px_6px_rgba(255,255,255,0.55)] flex flex-col items-center justify-center hover:brightness-110 active:scale-90 transition-all duration-100 cursor-pointer"
            >
              <div className="pointer-events-none absolute inset-x-2 top-1 h-1/3 rounded-full bg-gradient-to-b from-white/40 to-transparent" />
              <span className="relative z-10 font-['Russo_One',sans-serif] text-xs sm:text-sm tracking-wider leading-none">
                DIVE
              </span>
              <span className="relative z-10 font-['Chakra_Petch',sans-serif] font-bold text-[8px] tracking-widest uppercase text-slate-900/80 mt-0.5">
                JUMP
              </span>
            </button>

            {/* 4-Base Diamond Throw Pad */}
            <div className="relative w-36 h-36 sm:w-40 sm:h-40 p-1.5 rounded-2xl bg-slate-950/60 backdrop-blur-md border border-white/20 shadow-[0_8px_28px_rgba(0,0,0,0.55)]">
              {/* Subtle infield diamond basepaths */}
              <svg
                viewBox="0 0 100 100"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full"
              >
                <polygon
                  points="50,18 82,50 50,82 18,50"
                  stroke="rgba(255,255,255,0.2)"
                  strokeWidth="1.8"
                  fill="rgba(56,189,248,0.06)"
                />
              </svg>

              <div className="relative z-10 grid grid-cols-3 grid-rows-3 gap-1.5 w-full h-full">
                <div />
                {renderThrowBaseButton(2, '2B', 'THROW_2')}
                <div />
                {renderThrowBaseButton(3, '3B', 'THROW_3')}
                <div className="flex items-center justify-center font-['Chakra_Petch',sans-serif] font-bold text-[9px] tracking-[0.14em] text-white/60 uppercase">
                  THROW
                </div>
                {renderThrowBaseButton(1, '1B', 'THROW_1')}
                <div />
                {renderThrowBaseButton(0, 'HOME', 'THROW_HOME', true)}
                <div />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
