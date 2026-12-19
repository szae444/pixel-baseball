import {
  WORLD,
  type BallState,
  type BatterAnimState,
  type CalloutBanner,
  type PitcherAnimState,
  type PitchMeterState,
  type PitchType,
  type PlayerStats,
  type SwingMode,
  type TeamPalette,
} from '../types';
import {
  drawImgAnchored,
  type BaseballAssets,
} from '../sprites/AssetLoader';
import type { ParticleSystem } from './ParticleSystem';

export const AT_BAT_W = 960;
export const AT_BAT_H = 540;

export const STRIKE_ZONE_RECT = {
  x: 426,
  y: 356,
  w: 108,
  h: 112,
} as const;

export interface AtBatRenderState {
  ball: BallState;
  batter: PlayerStats;
  battingTeam: TeamPalette;
  fieldingTeam: TeamPalette;
  batterAnim: BatterAnimState;
  pitcherAnim: PitcherAnimState;
  pitchMeter: PitchMeterState;
  playerIsBatting: boolean;
  swingMode: SwingMode;
  aimX: number; // -1..1
  aimZ: number; // 0..1
  selectedPitch: PitchType;
  inning: number;
  isTop: boolean;
  awayScore: number;
  homeScore: number;
  awayAbbr: string;
  homeAbbr: string;
  balls: number;
  strikes: number;
  outs: number;
  callout: CalloutBanner | null;
  time: number;
  screenShake?: { x: number; y: number };
  hitFlash?: number;
  particles?: ParticleSystem;
}

export function zoneToScreen(aimX: number, aimZ: number): { x: number; y: number } {
  const cx = STRIKE_ZONE_RECT.x + STRIKE_ZONE_RECT.w / 2;
  const x = cx + aimX * (STRIKE_ZONE_RECT.w / 2);
  const y = STRIKE_ZONE_RECT.y + (1 - aimZ) * STRIKE_ZONE_RECT.h;
  return { x: Math.round(x), y: Math.round(y) };
}

export function screenToZone(
  sx: number,
  sy: number,
): { aimX: number; aimZ: number } {
  const cx = STRIKE_ZONE_RECT.x + STRIKE_ZONE_RECT.w / 2;
  const aimX = (sx - cx) / (STRIKE_ZONE_RECT.w / 2);
  const aimZ = 1 - (sy - STRIKE_ZONE_RECT.y) / STRIKE_ZONE_RECT.h;
  return {
    aimX: Math.max(-1.35, Math.min(1.35, aimX)),
    aimZ: Math.max(-0.25, Math.min(1.25, aimZ)),
  };
}

const PITCH_BREAK_OFFSETS: Record<PitchType, { dx: number; dy: number }> = {
  '4F': { dx: 0, dy: -8 },
  CB: { dx: 10, dy: 30 },
  SL: { dx: 28, dy: 14 },
  CH: { dx: -10, dy: 20 },
};

export class AtBatRenderer {
  private assets: BaseballAssets;

  constructor(assets: BaseballAssets) {
    this.assets = assets;
  }

  public render(ctx: CanvasRenderingContext2D, state: AtBatRenderState): void {
    ctx.imageSmoothingEnabled = false;
    ctx.save();

    if (state.screenShake && (state.screenShake.x !== 0 || state.screenShake.y !== 0)) {
      ctx.translate(Math.round(state.screenShake.x * 2), Math.round(state.screenShake.y * 2));
    }

    // 1. Lush 16-bit Dusk Stadium Backdrop (960x540)
    if (this.assets.stadiumAtBat.complete && this.assets.stadiumAtBat.naturalWidth > 0) {
      ctx.drawImage(this.assets.stadiumAtBat, 0, 0, AT_BAT_W, AT_BAT_H);
    } else {
      ctx.fillStyle = '#141B34';
      ctx.fillRect(0, 0, AT_BAT_W, AT_BAT_H);
    }

    // 2. Live numbers on centerfield stadium scoreboard
    this.drawCenterfieldScoreboardOverlay(ctx, state);

    // 3. Pitcher on mound
    this.drawPitcher(ctx, state);

    // 4. Baseball 9 Style Translucent Strike Zone, Batting Cursor & Pitching Circle
    this.drawStrikeZoneAndReticle(ctx, state);

    // 5. Catcher & Umpire behind home plate
    this.drawShadow(ctx, 480, 526, 36, 9);
    drawImgAnchored(ctx, this.assets.catcher, 478, 534, 0.92, false);
    drawImgAnchored(ctx, this.assets.umpire, 528, 538, 0.94, false);

    // 6. Batter in batter's box
    this.drawBatter(ctx, state);

    // 7. 3D Foreshortened Baseball + Pitch Predictor Ring
    if (state.ball.active && state.ball.isPitch) {
      this.drawPitchBall(ctx, state);
    }

    // 8. Particles & Hit Flash
    state.particles?.render(ctx);

    if (state.hitFlash && state.hitFlash > 0.05) {
      ctx.fillStyle = `rgba(255, 250, 220, ${Math.min(0.45, state.hitFlash * 0.5)})`;
      ctx.fillRect(0, 0, AT_BAT_W, AT_BAT_H);
    }

    // 9. Timing Feedback & Callout Banner
    if (state.batterAnim.timingFeedback && state.batterAnim.swinging) {
      this.drawTimingBadge(ctx, state.batterAnim.timingFeedback);
    }
    if (state.callout) {
      this.drawCallout(ctx, state.callout);
    }

    ctx.restore();
  }

  private drawShadow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    rx: number,
    ry: number,
  ): void {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawCenterfieldScoreboardOverlay(
    ctx: CanvasRenderingContext2D,
    state: AtBatRenderState,
  ): void {
    ctx.save();
    ctx.font = 'bold 11px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F2C94C';
    ctx.fillText(String(state.awayScore), 528, 166);
    ctx.fillText(String(state.homeScore), 528, 179);
    ctx.restore();
  }

  private drawPitcher(ctx: CanvasRenderingContext2D, state: AtBatRenderState): void {
    let frame = 0;
    const p = state.pitcherAnim;
    if (p.phase === 'WINDUP') frame = p.timer > 0.16 ? 1 : 0;
    else if (p.phase === 'RELEASE') frame = 2;
    else if (p.phase === 'FOLLOW') frame = 3;

    const bob = p.phase === 'IDLE' ? Math.round(Math.sin(state.time * 3) * 1) : 0;
    this.drawShadow(ctx, 480, 384, 22, 6);
    drawImgAnchored(ctx, this.assets.pitcher[frame], 480, 386 + bob, 1.0, false);
  }

  private drawBatter(ctx: CanvasRenderingContext2D, state: AtBatRenderState): void {
    const isLefty = state.batter.bats === 'L';
    const x = isLefty ? 574 : 386;
    const y = 516;

    let frame = 0;
    const b = state.batterAnim;
    if (b.swinging) {
      if (b.swingProgress < 0.2) frame = 1;
      else if (b.swingProgress < 0.62) frame = 2;
      else frame = 3;
    } else if (state.swingMode === 'BUNT' || b.buntActive) {
      frame = 1;
    } else if (Math.sin(state.time * 4.5) > 0.72) {
      frame = 1;
    }

    this.drawShadow(ctx, x, y - 4, 34, 9);
    drawImgAnchored(ctx, this.assets.batter[frame], x, y, 1.1, isLefty);
  }

  private drawStrikeZoneAndReticle(
    ctx: CanvasRenderingContext2D,
    state: AtBatRenderState,
  ): void {
    const { x, y, w, h } = STRIKE_ZONE_RECT;

    // Baseball 9 clean translucent white strike zone box
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    // Subtle 3x3 inner grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + w / 3, y);
    ctx.lineTo(x + w / 3, y + h);
    ctx.moveTo(x + (2 * w) / 3, y);
    ctx.lineTo(x + (2 * w) / 3, y + h);
    ctx.moveTo(x, y + h / 3);
    ctx.lineTo(x + w, y + h / 3);
    ctx.moveTo(x, y + (2 * h) / 3);
    ctx.lineTo(x + w, y + (2 * h) / 3);
    ctx.stroke();

    const aimPt = zoneToScreen(state.aimX, state.aimZ);

    if (state.playerIsBatting) {
      // BASEBALL 9 BATTING CURSOR:
      // CONTACT = larger cyan-white precision ring; POWER = tighter glowing crimson/gold ring; BUNT = amber bar
      const isPower = state.swingMode === 'POWER';
      const isBunt = state.swingMode === 'BUNT';

      if (isBunt) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
        ctx.fillRect(aimPt.x - 28, aimPt.y - 8, 56, 16);
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(aimPt.x - 28, aimPt.y - 8, 56, 16);
      } else {
        const rx = isPower ? 15 : 24;
        const ry = isPower ? 15 : 22;
        ctx.fillStyle = isPower
          ? 'rgba(239, 68, 68, 0.22)'
          : 'rgba(56, 189, 248, 0.20)';
        ctx.beginPath();
        ctx.ellipse(aimPt.x, aimPt.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isPower ? '#EF4444' : '#38BDF8';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Inner sweet-spot dot
        ctx.fillStyle = isPower ? '#FDE047' : '#FFFFFF';
        ctx.beginPath();
        ctx.arc(aimPt.x, aimPt.y, isPower ? 3.5 : 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // BASEBALL 9 PITCHING CONTROL CIRCLE:
      // Outer control spread circle widens when pitcher stamina drops!
      const staminaPenalty = state.pitcherAnim.stamina < 35 ? 10 : 0;
      const spreadR = 18 + staminaPenalty;

      // Dotted break trajectory curve from target
      const brk = PITCH_BREAK_OFFSETS[state.selectedPitch];
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.8)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(aimPt.x - brk.dx * 0.4, aimPt.y - brk.dy * 0.4);
      ctx.quadraticCurveTo(aimPt.x, aimPt.y, aimPt.x + brk.dx, aimPt.y + brk.dy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Outer control ring
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.beginPath();
      ctx.arc(aimPt.x, aimPt.y, spreadR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner bullseye
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(aimPt.x, aimPt.y, 4, 0, Math.PI * 2);
      ctx.fill();

      // BASEBALL 9 SHRINKING ACCURACY RING when holding PITCH!
      if (state.pitchMeter.active) {
        const ringR = Math.max(4, Math.round((1 - state.pitchMeter.powerValue) * 44 + 4));
        const inPerfect = ringR <= 13 && ringR >= 5;
        ctx.strokeStyle = inPerfect ? '#4ADE80' : '#FACC15';
        ctx.lineWidth = inPerfect ? 3.5 : 2.5;
        ctx.beginPath();
        ctx.arc(aimPt.x, aimPt.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  private drawPitchBall(ctx: CanvasRenderingContext2D, state: AtBatRenderState): void {
    const b = state.ball;
    const t = Math.max(0, Math.min(1.12, b.pitchProgress));

    const startX = 480;
    const startY = 324;
    const zoneHeight = WORLD.STRIKE_ZONE_TOP - WORLD.STRIKE_ZONE_BOTTOM;
    const plateX =
      STRIKE_ZONE_RECT.x +
      STRIKE_ZONE_RECT.w / 2 +
      (b.pos.x / WORLD.STRIKE_ZONE_HALF_W) * (STRIKE_ZONE_RECT.w / 2);
    const plateY =
      STRIKE_ZONE_RECT.y +
      (1 - (b.pos.z - WORLD.STRIKE_ZONE_BOTTOM) / zoneHeight) * STRIKE_ZONE_RECT.h;

    const sx = Math.round(startX + (plateX - startX) * t);
    const sy = Math.round(startY + (plateY - startY) * t);

    // BASEBALL 9 PITCH PREDICTOR CIRCLE ("Batting Eye"):
    // Shows where the pitch is heading so you can drag your cursor onto it & time your tap!
    if (state.playerIsBatting && t > 0.08 && t < 1.06) {
      const targetPt = zoneToScreen(b.targetZoneX, b.targetZoneZ);
      // Static destination circle
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(targetPt.x, targetPt.y, 10, 0, Math.PI * 2);
      ctx.stroke();

      // Shrinking timing ring converging onto the 10px circle
      const ringRadius = Math.max(8, Math.round((1 - Math.min(1, t)) * 38 + 8));
      const inSweetSpot = t >= 0.78 && t <= 1.04;
      ctx.strokeStyle = inSweetSpot ? '#4ADE80' : 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = inSweetSpot ? 3.5 : 2;
      ctx.beginPath();
      ctx.arc(targetPt.x, targetPt.y, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ground shadow
    const groundY = Math.round(384 + (488 - 384) * t);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(sx, groundY, Math.round(3 + t * 5), Math.round(1.5 + t * 2), 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp baseball with red seams
    const r = Math.max(3.5, Math.round(3.5 + t * 7));
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1A1A24';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (r >= 6) {
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(sx - 2, sy - 2, 2, 2);
      ctx.fillRect(sx + 1, sy, 2, 2);
    }
  }

  private drawTimingBadge(ctx: CanvasRenderingContext2D, text: string): void {
    ctx.save();
    ctx.font = 'bold 12px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    const color =
      text === 'PERFECT'
        ? '#4ADE80'
        : text === 'MISS'
          ? '#F87171'
          : '#FACC15';
    ctx.fillStyle = 'rgba(11, 16, 32, 0.85)';
    ctx.fillRect(408, 316, 144, 24);
    ctx.fillStyle = color;
    ctx.fillText(text, 480, 333);
    ctx.restore();
  }

  private drawCallout(ctx: CanvasRenderingContext2D, callout: CalloutBanner): void {
    ctx.save();
    const progress = 1 - callout.timer / Math.max(0.01, callout.maxTimer);
    const scale = progress < 0.12 ? 1.22 - (progress / 0.12) * 0.22 : 1;

    ctx.translate(AT_BAT_W / 2, 224);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';

    ctx.font = 'bold 28px "Press Start 2P", monospace';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#0B1020';
    ctx.strokeText(callout.text, 0, 0);
    ctx.fillStyle = callout.color;
    ctx.fillText(callout.text, 0, 0);

    if (callout.subtext) {
      ctx.font = 'bold 12px "Press Start 2P", monospace';
      ctx.lineWidth = 4;
      ctx.strokeText(callout.subtext, 0, 26);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(callout.subtext, 0, 26);
    }
    ctx.restore();
  }
}
