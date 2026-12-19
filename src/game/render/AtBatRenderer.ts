import {
  WORLD,
  type BallState,
  type BatterAnimState,
  type CalloutBanner,
  type PitcherAnimState,
  type PitchMeterState,
  type PitchType,
  type PlayerStats,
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
  x: 436,
  y: 374,
  w: 88,
  h: 94,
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

const PITCH_BREAK_OFFSETS: Record<PitchType, { dx: number; dy: number; label: string }> = {
  '4F': { dx: 0, dy: -10, label: '4-SEAM' },
  CB: { dx: 8, dy: 26, label: 'CURVE' },
  SL: { dx: 24, dy: 12, label: 'SLIDER' },
  CH: { dx: -8, dy: 18, label: 'CHANGE' },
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

    // 2. Live numbers on the stadium's centerfield scoreboard
    this.drawCenterfieldScoreboardOverlay(ctx, state);

    // 3. Pitcher on the raised clay mound (center x=480, y=384)
    this.drawPitcher(ctx, state);

    // 4. Translucent Strike Zone & Aim Reticle / Timing Ring
    this.drawStrikeZoneAndReticle(ctx, state);

    // 5. Catcher & Umpire behind home plate
    this.drawShadow(ctx, 480, 526, 36, 9);
    drawImgAnchored(ctx, this.assets.catcher, 478, 534, 0.92, false);
    drawImgAnchored(ctx, this.assets.umpire, 526, 538, 0.95, false);

    // 6. Batter in left or right batter's box (drawn in crisp Neo Geo scale)
    this.drawBatter(ctx, state);

    // 7. 3D Foreshortened Baseball & Ground Shadow
    if (state.ball.active && state.ball.isPitch) {
      this.drawPitchBall(ctx, state);
    }

    // 8. Pitch Velocity/Accuracy Meter (when player is pitching)
    if (state.pitchMeter.active) {
      this.drawPitchMeter(ctx, state.pitchMeter);
    }

    // 9. Action hint bar at bottom-left when waiting for pitch/swing
    this.drawQuickPrompt(ctx, state);

    // 10. Particles & Hit Flash
    state.particles?.render(ctx);

    if (state.hitFlash && state.hitFlash > 0.05) {
      ctx.fillStyle = `rgba(255, 250, 220, ${Math.min(0.45, state.hitFlash * 0.5)})`;
      ctx.fillRect(0, 0, AT_BAT_W, AT_BAT_H);
    }

    // 11. Timing Feedback Badge & Callout Banner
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

    // Subtle team accent indicator dot under pitcher
    ctx.fillStyle = state.fieldingTeam.accent;
    ctx.fillRect(466, 388, 28, 3);
  }

  private drawBatter(ctx: CanvasRenderingContext2D, state: AtBatRenderState): void {
    const isLefty = state.batter.bats === 'L';
    const x = isLefty ? 560 : 400;
    const y = 516;

    let frame = 0;
    const b = state.batterAnim;
    if (b.swinging) {
      if (b.swingProgress < 0.22) frame = 1;
      else if (b.swingProgress < 0.62) frame = 2;
      else frame = 3;
    } else if (b.buntActive) {
      frame = 1;
    } else if (Math.sin(state.time * 4.5) > 0.72) {
      frame = 1;
    }

    this.drawShadow(ctx, x, y - 4, 34, 9);
    drawImgAnchored(ctx, this.assets.batter[frame], x, y, 1.08, isLefty);

    // Team accent underline beneath batter
    ctx.fillStyle = state.battingTeam.accent;
    ctx.fillRect(x - 20, y + 2, 40, 3);
  }

  private drawStrikeZoneAndReticle(
    ctx: CanvasRenderingContext2D,
    state: AtBatRenderState,
  ): void {
    const { x, y, w, h } = STRIKE_ZONE_RECT;

    // Subtle dark backing inside zone for crisp contrast
    ctx.fillStyle = 'rgba(10, 16, 30, 0.24)';
    ctx.fillRect(x, y, w, h);

    // Clean 3x3 dotted strike zone border
    ctx.strokeStyle = 'rgba(244, 244, 236, 0.72)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);

    // Inner 3x3 faint grid
    ctx.strokeStyle = 'rgba(244, 244, 236, 0.22)';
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

    // Aiming reticle / PCI
    const aimPt = zoneToScreen(state.aimX, state.aimZ);
    if (state.playerIsBatting) {
      // Translucent PCI oval for crisp batting aim
      ctx.strokeStyle = '#F2C94C';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(aimPt.x, aimPt.y, 18, 12, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(242, 201, 76, 0.22)';
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(aimPt.x - 2, aimPt.y - 2, 4, 4);
    } else {
      // Pitch target reticle + break arrow preview
      ctx.strokeStyle = '#56CCF2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(aimPt.x, aimPt.y, 11, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#56CCF2';
      ctx.fillRect(aimPt.x - 2, aimPt.y - 2, 4, 4);

      const brk = PITCH_BREAK_OFFSETS[state.selectedPitch];
      ctx.strokeStyle = '#F2C94C';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(aimPt.x, aimPt.y);
      ctx.lineTo(aimPt.x + brk.dx, aimPt.y + brk.dy);
      ctx.stroke();
    }
  }

  private drawPitchBall(ctx: CanvasRenderingContext2D, state: AtBatRenderState): void {
    const b = state.ball;
    const t = Math.max(0, Math.min(1.12, b.pitchProgress));

    // Map 3D ball pos into At-Bat perspective between mound (480, 322) and plate strike zone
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

    // Shrinking Timing Ring at plate destination so player can time swings accurately!
    if (state.playerIsBatting && t > 0.12 && t < 1.06) {
      const targetPt = zoneToScreen(b.targetZoneX, b.targetZoneZ);
      const ringRadius = Math.max(6, Math.round((1 - Math.min(1, t)) * 34 + 6));
      const inSweetSpot = t >= 0.8 && t <= 1.02;
      ctx.strokeStyle = inSweetSpot ? '#4ADE80' : 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = inSweetSpot ? 3 : 2;
      ctx.beginPath();
      ctx.arc(targetPt.x, targetPt.y, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ground shadow directly beneath ball
    const groundY = Math.round(384 + (486 - 384) * t);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(sx, groundY, Math.round(3 + t * 5), Math.round(1.5 + t * 2), 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp baseball with red stitching
    const r = Math.max(3, Math.round(3.5 + t * 6.5));
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1A1A24';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (r >= 6) {
      ctx.fillStyle = '#D61F1F';
      ctx.fillRect(sx - 2, sy - 2, 2, 2);
      ctx.fillRect(sx + 1, sy, 2, 2);
    }
  }

  private drawPitchMeter(ctx: CanvasRenderingContext2D, meter: PitchMeterState): void {
    const mx = 556;
    const my = 276;
    const mw = 22;
    const mh = 112;

    // Backing panel
    ctx.fillStyle = 'rgba(11, 16, 32, 0.9)';
    ctx.fillRect(mx - 6, my - 22, mw + 12, mh + 34);
    ctx.strokeStyle = '#F2C94C';
    ctx.lineWidth = 2;
    ctx.strokeRect(mx - 6, my - 22, mw + 12, mh + 34);

    // Label
    ctx.font = 'bold 9px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = meter.stage === 'POWER' ? '#F2C94C' : '#4ADE80';
    ctx.fillText(meter.stage === 'POWER' ? 'PWR' : 'ACC', mx + mw / 2, my - 8);

    // Bar background
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(mx, my, mw, mh);

    if (meter.stage === 'POWER') {
      // Red overcharge top + gold power bar
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(mx, my, mw, 18);
      const fillH = Math.round(meter.powerValue * mh);
      ctx.fillStyle = meter.powerValue > 0.85 ? '#F97316' : '#F2C94C';
      ctx.fillRect(mx, my + mh - fillH, mw, fillH);
    } else {
      // Green sweet spot in middle
      const sweetY = my + mh / 2 - 14;
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(mx, sweetY, mw, 28);
      const cursorY = Math.round(my + ((meter.accuracyValue + 1) / 2) * mh);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(mx - 4, cursorY - 3, mw + 8, 6);
    }
  }

  private drawQuickPrompt(ctx: CanvasRenderingContext2D, state: AtBatRenderState): void {
    if (state.callout) return;
    let msg = '';
    if (state.playerIsBatting) {
      msg = 'AIM PCI + TAP SPACE / SWING WHEN RING CLOSES';
    } else if (state.pitchMeter.active) {
      msg =
        state.pitchMeter.stage === 'POWER'
          ? 'TAP SPACE / PITCH TO LOCK POWER!'
          : 'TAP SPACE / PITCH IN THE GREEN ZONE!';
    } else {
      msg = 'PICK PITCH (1-4), AIM & TAP SPACE / PITCH';
    }

    ctx.save();
    ctx.font = 'bold 10px "Press Start 2P", monospace';
    const textW = ctx.measureText(msg).width;
    const bw = textW + 24;
    const bx = Math.round((AT_BAT_W - bw) / 2);
    const by = 14;
    ctx.fillStyle = 'rgba(11, 16, 32, 0.72)';
    ctx.fillRect(bx, by, bw, 22);
    ctx.fillStyle = '#F4F4EC';
    ctx.textAlign = 'center';
    ctx.fillText(msg, AT_BAT_W / 2, by + 15);
    ctx.restore();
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
          : '#F2C94C';
    ctx.fillStyle = 'rgba(11, 16, 32, 0.85)';
    ctx.fillRect(410, 336, 140, 24);
    ctx.fillStyle = color;
    ctx.fillText(text, 480, 353);
    ctx.restore();
  }

  private drawCallout(ctx: CanvasRenderingContext2D, callout: CalloutBanner): void {
    ctx.save();
    const progress = 1 - callout.timer / Math.max(0.01, callout.maxTimer);
    const scale = progress < 0.12 ? 1.25 - (progress / 0.12) * 0.25 : 1;

    ctx.translate(AT_BAT_W / 2, 232);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';

    ctx.font = 'bold 28px "Press Start 2P", monospace';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#0B1020';
    ctx.strokeText(callout.text, 0, 0);
    ctx.fillStyle = callout.color;
    ctx.fillText(callout.text, 0, 0);

    if (callout.subtext) {
      ctx.font = 'bold 13px "Press Start 2P", monospace';
      ctx.lineWidth = 4;
      ctx.strokeText(callout.subtext, 0, 26);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(callout.subtext, 0, 26);
    }
    ctx.restore();
  }
}
