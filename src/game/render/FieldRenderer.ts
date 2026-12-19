import {
  BASE_COORDS,
  type BallPrediction,
  type BallState,
  type CalloutBanner,
  type FielderEntity,
  type FieldPosition,
  type RunnerEntity,
  type TeamPalette,
} from '../types';
import { drawImgAnchored, type BaseballAssets } from '../sprites/AssetLoader';
import type { ParticleSystem } from './ParticleSystem';

export const FIELD_W = 960;
export const FIELD_H = 540;

export interface FieldRenderState {
  ball: BallState;
  prediction: BallPrediction | null;
  fielders: FielderEntity[];
  runners: RunnerEntity[];
  battingTeam: TeamPalette;
  fieldingTeam: TeamPalette;
  controlledFielderId: FieldPosition | null;
  camX: number;
  camY: number;
  callout: CalloutBanner | null;
  time: number;
  screenShake?: { x: number; y: number };
  particles?: ParticleSystem;
}

export interface ScreenPoint {
  sx: number;
  sy: number;
  scale: number;
}

/**
 * Calibrated directly to the generated 960x540 `stadium-field.png` diamond:
 * Home Plate = (480, 468), 1B = (676, 326), 2B = (480, 246), 3B = (284, 326), CF Wall = (480, 86).
 */
export function worldToScreen(
  wx: number,
  wy: number,
  _camX = 0,
  _camY = 0,
): ScreenPoint {
  const tY = Math.max(-0.1, Math.min(1.15, wy / 400));
  // Perspective horizontal narrowing toward outfield wall
  const scaleX = 3.08 * (1 - tY * 0.62);
  // Perspective vertical foreshortening
  const sy = Math.round(468 - wy * (1.78 - tY * 0.82));
  const sx = Math.round(480 + wx * scaleX);
  const scale = Math.max(0.65, 1.15 - tY * 0.48);
  return { sx, sy, scale };
}

export class FieldRenderer {
  private assets: BaseballAssets;

  constructor(assets: BaseballAssets) {
    this.assets = assets;
  }

  public render(ctx: CanvasRenderingContext2D, state: FieldRenderState): void {
    ctx.imageSmoothingEnabled = false;
    ctx.save();

    if (state.screenShake && (state.screenShake.x !== 0 || state.screenShake.y !== 0)) {
      ctx.translate(Math.round(state.screenShake.x * 2), Math.round(state.screenShake.y * 2));
    }

    // 1. Lush 16-bit Overhead Baseball Stadium (960x540)
    if (this.assets.stadiumField.complete && this.assets.stadiumField.naturalWidth > 0) {
      ctx.drawImage(this.assets.stadiumField, 0, 0, FIELD_W, FIELD_H);
    } else {
      ctx.fillStyle = '#2D7029';
      ctx.fillRect(0, 0, FIELD_W, FIELD_H);
    }

    // 2. Subtle base throw key labels when player is fielding
    if (state.controlledFielderId) {
      this.drawBaseLabels(ctx);
    }

    // 3. Pulsing Fly-Ball Landing Target Reticle
    if (state.prediction && !state.ball.bounced && state.ball.pos.z > 6 && !state.prediction.isHomeRun) {
      const lp = worldToScreen(state.prediction.landX, state.prediction.landY);
      const pulse = 10 + Math.sin(state.time * 12) * 3;
      ctx.strokeStyle = '#F2C94C';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(lp.sx, lp.sy, pulse, pulse * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lp.sx - 5, lp.sy - 3);
      ctx.lineTo(lp.sx + 5, lp.sy + 3);
      ctx.moveTo(lp.sx + 5, lp.sy - 3);
      ctx.lineTo(lp.sx - 5, lp.sy + 3);
      ctx.stroke();
    }

    // 4. Depth-sorted Fielders & Baserunners
    type DrawEntity = {
      y: number;
      draw: () => void;
    };
    const entities: DrawEntity[] = [];

    for (const f of state.fielders) {
      const sp = worldToScreen(f.pos.x, f.pos.y);
      entities.push({
        y: sp.sy,
        draw: () => this.drawFielder(ctx, f, sp, state),
      });
    }

    for (const r of state.runners) {
      if (r.out || r.scored) continue;
      const sp = worldToScreen(r.pos.x, r.pos.y);
      entities.push({
        y: sp.sy,
        draw: () => this.drawRunner(ctx, r, sp, state.battingTeam),
      });
    }

    entities.sort((a, b) => a.y - b.y);
    for (const e of entities) {
      e.draw();
    }

    // 5. Elevated Baseball with Ground Shadow & Height Line
    this.drawBallInField(ctx, state.ball);

    // 6. Particles & Callouts
    state.particles?.render(ctx);

    if (state.callout) {
      this.drawCallout(ctx, state.callout);
    }

    ctx.restore();
  }

  private drawBaseLabels(ctx: CanvasRenderingContext2D): void {
    const labels: Array<{ idx: 0 | 1 | 2 | 3; text: string; ox: number; oy: number }> = [
      { idx: 1, text: '1B', ox: 24, oy: 4 },
      { idx: 2, text: '2B', ox: 0, oy: -18 },
      { idx: 3, text: '3B', ox: -24, oy: 4 },
      { idx: 0, text: 'H', ox: 0, oy: 20 },
    ];
    ctx.save();
    ctx.font = 'bold 9px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    for (const l of labels) {
      const c = BASE_COORDS[l.idx];
      const sp = worldToScreen(c.x, c.y);
      ctx.fillStyle = 'rgba(11, 16, 32, 0.78)';
      ctx.fillRect(sp.sx + l.ox - 13, sp.sy + l.oy - 10, 26, 14);
      ctx.fillStyle = '#F2C94C';
      ctx.fillText(l.text, sp.sx + l.ox, sp.sy + l.oy + 1);
    }
    ctx.restore();
  }

  private drawFielder(
    ctx: CanvasRenderingContext2D,
    f: FielderEntity,
    sp: ScreenPoint,
    state: FieldRenderState,
  ): void {
    const isControlled = state.controlledFielderId === f.id;
    let frame = 0;
    if (f.diving) frame = 3;
    else if (Math.hypot(f.vel.x, f.vel.y) > 1 || f.runCycle > 0.1) {
      frame = Math.floor(f.runCycle) % 2 === 0 ? 1 : 2;
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(sp.sx, sp.sy, Math.round(11 * sp.scale), Math.round(4 * sp.scale), 0, 0, Math.PI * 2);
    ctx.fill();

    // Team ring under feet
    ctx.strokeStyle = isControlled ? '#F2C94C' : state.fieldingTeam.accent;
    ctx.lineWidth = isControlled ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.ellipse(sp.sx, sp.sy, Math.round(13 * sp.scale), Math.round(5.5 * sp.scale), 0, 0, Math.PI * 2);
    ctx.stroke();

    drawImgAnchored(ctx, this.assets.fielder[frame], sp.sx, sp.sy + 2, sp.scale * 1.05, f.facingLeft);

    // Bouncing yellow indicator triangle above controlled fielder
    if (isControlled) {
      const bounce = Math.round(Math.sin(state.time * 10) * 3);
      const ty = sp.sy - Math.round(48 * sp.scale) + bounce;
      ctx.fillStyle = '#F2C94C';
      ctx.beginPath();
      ctx.moveTo(sp.sx, ty + 8);
      ctx.lineTo(sp.sx - 6, ty);
      ctx.lineTo(sp.sx + 6, ty);
      ctx.closePath();
      ctx.fill();
    }
  }

  private drawRunner(
    ctx: CanvasRenderingContext2D,
    r: RunnerEntity,
    sp: ScreenPoint,
    battingTeam: TeamPalette,
  ): void {
    const frame = r.advancing || r.retreating ? (Math.floor(r.runCycle) % 2 === 0 ? 1 : 2) : 0;

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(sp.sx, sp.sy, Math.round(10 * sp.scale), Math.round(4 * sp.scale), 0, 0, Math.PI * 2);
    ctx.fill();

    // Distinct bright batting team ring so runners pop against fielders
    ctx.strokeStyle = battingTeam.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sp.sx, sp.sy, Math.round(12 * sp.scale), Math.round(5 * sp.scale), 0, 0, Math.PI * 2);
    ctx.stroke();

    const facingLeft = r.baseTo === 3 || r.baseTo === 2;
    drawImgAnchored(ctx, this.assets.fielder[frame], sp.sx, sp.sy + 2, sp.scale * 1.02, facingLeft);
  }

  private drawBallInField(ctx: CanvasRenderingContext2D, ball: BallState): void {
    const sp = worldToScreen(ball.pos.x, ball.pos.y);
    const zPx = Math.round(ball.pos.z * 2.2 * sp.scale);
    const ballY = sp.sy - zPx;

    // Motion trail
    for (let i = 0; i < ball.trail.length; i++) {
      const pt = ball.trail[i];
      const tsp = worldToScreen(pt.x, pt.y);
      const ty = tsp.sy - Math.round(pt.z * 2.2 * tsp.scale);
      const alpha = ((i + 1) / (ball.trail.length + 1)) * 0.5;
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.fillRect(tsp.sx - 2, ty - 2, 4, 4);
    }

    // Ground shadow
    const shadowR = Math.max(2.5, 6 - ball.pos.z * 0.05);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(sp.sx, sp.sy, shadowR, shadowR * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle vertical dotted height guide for high fly balls
    if (zPx > 14) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(sp.sx, sp.sy);
      ctx.lineTo(sp.sx, ballY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Ball sprite
    const r = Math.min(7, 4 + ball.pos.z * 0.04);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(sp.sx, ballY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111629';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  private drawCallout(ctx: CanvasRenderingContext2D, callout: CalloutBanner): void {
    ctx.save();
    ctx.translate(FIELD_W / 2, 168);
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
