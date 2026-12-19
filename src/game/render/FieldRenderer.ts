import {
  BASE_COORDS,
  WORLD,
  type BallPrediction,
  type BallState,
  type CalloutBanner,
  type FielderEntity,
  type FieldPosition,
  type RunnerEntity,
  type TeamPalette,
} from '../types';
import { SpriteCache } from '../sprites/PixelSprites';
import type { ParticleSystem } from './ParticleSystem';

export const FIELD_W = 480;
export const FIELD_H = 270;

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
 * Projects world coordinates in feet (Home=(0,0), +y=centerfield, +x=right field)
 * into 480x270 2.5D angled overhead screen coordinates with integer snapping.
 */
export function worldToScreen(
  wx: number,
  wy: number,
  camX: number,
  camY: number
): ScreenPoint {
  const dx = wx - camX;
  const dy = wy - camY;
  // Subtle 2.5D perspective taper toward the outfield
  const persp = Math.max(0.66, Math.min(1.28, 1 - dy * 0.00085));
  const scaleX = 0.86 * persp;
  const scaleY = 0.58 * persp;

  const sx = Math.round(FIELD_W * 0.5 + dx * scaleX);
  const sy = Math.round(FIELD_H * 0.56 - dy * scaleY);
  return { sx, sy, scale: persp };
}

function getFencePoint(theta: number, radiusOffset = 0): { x: number; y: number } {
  const centerFactor = Math.cos(theta * 2); // 1 at dead center, 0 at foul poles
  const dist =
    WORLD.FENCE_CORNER +
    (WORLD.FENCE_CENTER - WORLD.FENCE_CORNER) * centerFactor +
    radiusOffset;
  return {
    x: Math.sin(theta) * dist,
    y: Math.cos(theta) * dist,
  };
}

const CROWD_DOT_COLORS = [
  '#E05A47',
  '#F2C14E',
  '#5FAD56',
  '#4D9DE0',
  '#EFE9DC',
  '#D67AB1',
];

export class FieldRenderer {
  private sprites: SpriteCache;

  constructor(sprites?: SpriteCache) {
    this.sprites = sprites ?? new SpriteCache();
  }

  public worldToScreen(wx: number, wy: number, camX: number, camY: number): ScreenPoint {
    return worldToScreen(wx, wy, camX, camY);
  }

  public render(ctx: CanvasRenderingContext2D, state: FieldRenderState): void {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const shakeX = Math.round(state.screenShake?.x ?? 0);
    const shakeY = Math.round(state.screenShake?.y ?? 0);
    if (shakeX !== 0 || shakeY !== 0) {
      ctx.translate(shakeX, shakeY);
    }

    const { camX, camY } = state;

    this.drawBackdropAndStands(ctx, camX, camY, state.time);
    this.drawOutfieldTurfAndStripes(ctx, camX, camY);
    this.drawWarningTrackAndWall(ctx, camX, camY);
    this.drawInfieldAndBases(ctx, camX, camY);
    this.drawLandingTarget(ctx, state);
    this.drawEntities(ctx, state);
    this.drawBallAndTrail(ctx, state);

    if (state.particles) {
      state.particles.render(ctx);
    }

    if (state.callout && state.callout.timer > 0) {
      this.drawCalloutBanner(ctx, state.callout);
    }

    ctx.restore();
  }

  private drawBackdropAndStands(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    time: number
  ): void {
    // Deep stadium exterior concrete / dusk turf surround
    ctx.fillStyle = '#1E2436';
    ctx.fillRect(0, 0, FIELD_W, FIELD_H);

    // Outfield bleacher concrete rim
    const outerSteps = 24;
    ctx.fillStyle = '#2C344A';
    ctx.beginPath();
    for (let i = 0; i <= outerSteps; i++) {
      const theta = -Math.PI * 0.34 + (Math.PI * 0.68 * i) / outerSteps;
      const p = getFencePoint(theta, 58);
      const sp = worldToScreen(p.x, p.y, camX, camY);
      if (i === 0) ctx.moveTo(sp.sx, sp.sy);
      else ctx.lineTo(sp.sx, sp.sy);
    }
    const homeBackRight = worldToScreen(110, -45, camX, camY);
    const homeBackLeft = worldToScreen(-110, -45, camX, camY);
    ctx.lineTo(homeBackRight.sx, homeBackRight.sy);
    ctx.lineTo(homeBackLeft.sx, homeBackLeft.sy);
    ctx.closePath();
    ctx.fill();

    // Animated 2-frame crowd dots in outfield bleachers
    const animFrame = Math.floor(time * 2.5) % 2;
    for (let ring = 0; ring < 3; ring++) {
      const rOffset = 18 + ring * 13;
      for (let i = 0; i <= 32; i++) {
        const theta = -Math.PI * 0.28 + (Math.PI * 0.56 * i) / 32;
        const p = getFencePoint(theta, rOffset);
        const sp = worldToScreen(p.x, p.y, camX, camY);
        if (sp.sx < -4 || sp.sx > FIELD_W + 4 || sp.sy < -4 || sp.sy > FIELD_H + 4) continue;
        const hash = (i * 17 + ring * 31) & 0xff;
        const bob = (hash + animFrame) % 4 === 0 ? -1 : 0;
        ctx.fillStyle = CROWD_DOT_COLORS[hash % CROWD_DOT_COLORS.length];
        ctx.fillRect(sp.sx - 1, sp.sy + bob, 3, 2);
      }
    }
  }

  private drawOutfieldTurfAndStripes(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number
  ): void {
    const steps = 28;
    const buildFieldClip = () => {
      ctx.beginPath();
      const home = worldToScreen(0, -24, camX, camY);
      const leftFoul = worldToScreen(-250, 210, camX, camY);
      const rightFoul = worldToScreen(250, 210, camX, camY);
      ctx.moveTo(home.sx, home.sy);
      ctx.lineTo(leftFoul.sx, leftFoul.sy);
      for (let i = 0; i <= steps; i++) {
        const theta = -Math.PI * 0.25 + (Math.PI * 0.5 * i) / steps;
        const p = getFencePoint(theta, 0);
        const sp = worldToScreen(p.x, p.y, camX, camY);
        ctx.lineTo(sp.sx, sp.sy);
      }
      ctx.lineTo(rightFoul.sx, rightFoul.sy);
      ctx.closePath();
    };

    ctx.save();
    buildFieldClip();
    ctx.clip();

    // Base outfield grass
    ctx.fillStyle = '#2E7D32';
    ctx.fillRect(0, 0, FIELD_W, FIELD_H);

    // Mowed alternating grass stripes (world-space vertical stripes projected cleanly)
    ctx.fillStyle = '#388E3C';
    for (let wx = -260; wx <= 260; wx += 44) {
      const p0 = worldToScreen(wx, -30, camX, camY);
      const p1 = worldToScreen(wx + 22, -30, camX, camY);
      const p2 = worldToScreen(wx + 22, 420, camX, camY);
      const p3 = worldToScreen(wx, 420, camX, camY);

      ctx.beginPath();
      ctx.moveTo(p0.sx, p0.sy);
      ctx.lineTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.lineTo(p3.sx, p3.sy);
      ctx.closePath();
      ctx.fill();
    }

    // Subtle cross-cut mow bands
    ctx.fillStyle = 'rgba(20, 62, 24, 0.12)';
    for (let wy = 40; wy < 400; wy += 44) {
      const left = worldToScreen(-280, wy, camX, camY);
      const right = worldToScreen(280, wy, camX, camY);
      const leftTop = worldToScreen(-280, wy + 22, camX, camY);
      const rightTop = worldToScreen(280, wy + 22, camX, camY);

      ctx.beginPath();
      ctx.moveTo(left.sx, left.sy);
      ctx.lineTo(right.sx, right.sy);
      ctx.lineTo(rightTop.sx, rightTop.sy);
      ctx.lineTo(leftTop.sx, leftTop.sy);
      ctx.closePath();
      ctx.fill();
    }

    // Warning track hugging the inside of the outfield wall
    ctx.fillStyle = '#9E633C';
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const theta = -Math.PI * 0.25 + (Math.PI * 0.5 * i) / steps;
      const outer = getFencePoint(theta, 2);
      const sp = worldToScreen(outer.x, outer.y, camX, camY);
      if (i === 0) ctx.moveTo(sp.sx, sp.sy);
      else ctx.lineTo(sp.sx, sp.sy);
    }
    for (let i = steps; i >= 0; i--) {
      const theta = -Math.PI * 0.25 + (Math.PI * 0.5 * i) / steps;
      const inner = getFencePoint(theta, -18);
      const sp = worldToScreen(inner.x, inner.y, camX, camY);
      ctx.lineTo(sp.sx, sp.sy);
    }
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  private drawWarningTrackAndWall(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number
  ): void {
    const steps = 28;
    const wallHeightPx = 9;

    // Curved green outfield wall face
    ctx.fillStyle = '#1B5A37';
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const theta = -Math.PI * 0.25 + (Math.PI * 0.5 * i) / steps;
      const p = getFencePoint(theta, 0);
      const sp = worldToScreen(p.x, p.y, camX, camY);
      if (i === 0) ctx.moveTo(sp.sx, sp.sy - wallHeightPx);
      else ctx.lineTo(sp.sx, sp.sy - wallHeightPx);
    }
    for (let i = steps; i >= 0; i--) {
      const theta = -Math.PI * 0.25 + (Math.PI * 0.5 * i) / steps;
      const p = getFencePoint(theta, 0);
      const sp = worldToScreen(p.x, p.y, camX, camY);
      ctx.lineTo(sp.sx, sp.sy);
    }
    ctx.closePath();
    ctx.fill();

    // Bright yellow top HR rail
    ctx.strokeStyle = '#F2D03B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const theta = -Math.PI * 0.25 + (Math.PI * 0.5 * i) / steps;
      const p = getFencePoint(theta, 0);
      const sp = worldToScreen(p.x, p.y, camX, camY);
      if (i === 0) ctx.moveTo(sp.sx, sp.sy - wallHeightPx);
      else ctx.lineTo(sp.sx, sp.sy - wallHeightPx);
    }
    ctx.stroke();

    // Distance markers along wall
    const cf = worldToScreen(0, WORLD.FENCE_CENTER, camX, camY);
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFF3B0';
    ctx.fillText('400', cf.sx, cf.sy - 4);

    // Foul poles at LF & RF corners
    const lfCorner = getFencePoint(-Math.PI * 0.25, 0);
    const rfCorner = getFencePoint(Math.PI * 0.25, 0);
    for (const corner of [lfCorner, rfCorner]) {
      const sp = worldToScreen(corner.x, corner.y, camX, camY);
      ctx.fillStyle = '#14141C';
      ctx.fillRect(sp.sx - 2, sp.sy - 30, 4, 30);
      ctx.fillStyle = '#FFE047';
      ctx.fillRect(sp.sx - 1, sp.sy - 29, 2, 29);
    }
  }

  private drawInfieldAndBases(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number
  ): void {
    // Infield dirt arc (centered around pitcher's mound)
    const moundCenter = worldToScreen(0, 68, camX, camY);
    const arcRx = Math.round(96 * moundCenter.scale);
    const arcRy = Math.round(62 * moundCenter.scale);

    ctx.fillStyle = '#B87C4B';
    ctx.beginPath();
    ctx.ellipse(moundCenter.sx, moundCenter.sy, arcRx, arcRy, 0, Math.PI, Math.PI * 2);
    // Extend down to home plate dirt circle
    const b1Outer = worldToScreen(BASE_COORDS[1].x + 14, BASE_COORDS[1].y - 6, camX, camY);
    const homeBottom = worldToScreen(0, -14, camX, camY);
    const b3Outer = worldToScreen(BASE_COORDS[3].x - 14, BASE_COORDS[3].y - 6, camX, camY);
    ctx.lineTo(b1Outer.sx, b1Outer.sy);
    ctx.lineTo(homeBottom.sx, homeBottom.sy);
    ctx.lineTo(b3Outer.sx, b3Outer.sy);
    ctx.closePath();
    ctx.fill();

    // Inner infield grass diamond cutout
    const in0 = worldToScreen(0, 14, camX, camY);
    const in1 = worldToScreen(BASE_COORDS[1].x - 12, BASE_COORDS[1].y, camX, camY);
    const in2 = worldToScreen(0, BASE_COORDS[2].y - 14, camX, camY);
    const in3 = worldToScreen(BASE_COORDS[3].x + 12, BASE_COORDS[3].y, camX, camY);

    ctx.fillStyle = '#338437';
    ctx.beginPath();
    ctx.moveTo(in0.sx, in0.sy);
    ctx.lineTo(in1.sx, in1.sy);
    ctx.lineTo(in2.sx, in2.sy);
    ctx.lineTo(in3.sx, in3.sy);
    ctx.closePath();
    ctx.fill();

    // Basepath cutouts (home plate & 1B/2B/3B circles)
    const homeSp = worldToScreen(0, 0, camX, camY);
    ctx.fillStyle = '#C08351';
    ctx.beginPath();
    ctx.ellipse(
      homeSp.sx,
      homeSp.sy,
      Math.round(14 * homeSp.scale),
      Math.round(9 * homeSp.scale),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Pitcher's mound
    const moundSp = worldToScreen(0, WORLD.MOUND_Y, camX, camY);
    ctx.fillStyle = '#9D6438';
    ctx.beginPath();
    ctx.ellipse(
      moundSp.sx,
      moundSp.sy + 1,
      Math.round(10 * moundSp.scale),
      Math.round(6 * moundSp.scale),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.fillStyle = '#C78C5A';
    ctx.beginPath();
    ctx.ellipse(
      moundSp.sx,
      moundSp.sy,
      Math.round(8 * moundSp.scale),
      Math.round(5 * moundSp.scale),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    // Pitching rubber
    ctx.fillStyle = '#F5F5EE';
    ctx.fillRect(moundSp.sx - 3, moundSp.sy - 1, 6, 2);

    // Chalk foul lines from home plate to foul poles
    const lfCorner = getFencePoint(-Math.PI * 0.25, 0);
    const rfCorner = getFencePoint(Math.PI * 0.25, 0);
    const lfSp = worldToScreen(lfCorner.x, lfCorner.y, camX, camY);
    const rfSp = worldToScreen(rfCorner.x, rfCorner.y, camX, camY);

    ctx.strokeStyle = '#F0EFE6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(homeSp.sx, homeSp.sy);
    ctx.lineTo(lfSp.sx, lfSp.sy);
    ctx.moveTo(homeSp.sx, homeSp.sy);
    ctx.lineTo(rfSp.sx, rfSp.sy);
    ctx.stroke();

    // Crisp white bases (1B, 2B, 3B)
    for (const idx of [1, 2, 3] as const) {
      const b = BASE_COORDS[idx];
      const sp = worldToScreen(b.x, b.y, camX, camY);
      ctx.fillStyle = '#14141C';
      ctx.fillRect(sp.sx - 4, sp.sy - 3, 8, 6);
      ctx.fillStyle = '#FAF9F2';
      ctx.fillRect(sp.sx - 3, sp.sy - 2, 6, 4);
    }

    // Crisp Home Plate pentagon
    ctx.fillStyle = '#14141C';
    ctx.fillRect(homeSp.sx - 4, homeSp.sy - 3, 8, 6);
    ctx.fillStyle = '#FAF9F2';
    ctx.fillRect(homeSp.sx - 3, homeSp.sy - 2, 6, 4);
    ctx.fillRect(homeSp.sx - 1, homeSp.sy + 2, 2, 1);
  }

  private drawLandingTarget(ctx: CanvasRenderingContext2D, state: FieldRenderState): void {
    const { ball, prediction, camX, camY, time } = state;
    if (!prediction || ball.bounced || ball.pos.z <= 6 || !ball.active) return;

    const sp = worldToScreen(prediction.landX, prediction.landY, camX, camY);
    const pulse = 0.5 + 0.5 * Math.sin(time * 12);
    const rx = Math.round(7 + pulse * 4);
    const ry = Math.round(4 + pulse * 2.5);

    // Outer pulsing pixel ring
    ctx.strokeStyle = prediction.isHomeRun ? '#FF6B6B' : '#FFE066';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(sp.sx, sp.sy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner crosshair dot
    ctx.fillStyle = '#14141C';
    ctx.fillRect(sp.sx - 2, sp.sy - 1, 5, 3);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(sp.sx - 1, sp.sy, 3, 1);
  }

  private drawEntities(ctx: CanvasRenderingContext2D, state: FieldRenderState): void {
    const { fielders, runners, camX, camY, time } = state;

    type DrawableEntity = {
      sortY: number;
      draw: () => void;
    };

    const list: DrawableEntity[] = [];

    // Fielders
    for (const f of fielders) {
      const sp = worldToScreen(f.pos.x, f.pos.y, camX, camY);
      const speedSq = f.vel.x * f.vel.x + f.vel.y * f.vel.y;
      let frame: string = 'idle';
      if (f.diving) {
        frame = 'dive';
      } else if (speedSq > 2) {
        frame = Math.floor(f.runCycle * 8) % 2 === 0 ? 'run1' : 'run2';
      }
      const isControlled = f.id === state.controlledFielderId;

      list.push({
        sortY: sp.sy,
        draw: () => {
          // Ground shadow
          ctx.fillStyle = 'rgba(15, 18, 24, 0.4)';
          ctx.fillRect(sp.sx - 4, sp.sy - 1, 8, 3);

          // Highlight ring under ball carrier or controlled fielder
          if (isControlled) {
            ctx.strokeStyle = '#FFE047';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(sp.sx, sp.sy, 7, 3, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          this.sprites.drawSprite(
            ctx,
            'FIELDER',
            state.fieldingTeam,
            frame,
            sp.sx,
            sp.sy,
            1,
            f.facingLeft
          );

          // Bright bouncing yellow marker triangle over currently controlled fielder
          if (isControlled) {
            const bounce = Math.round(Math.sin(time * 10) * 2);
            const ty = sp.sy - 17 + bounce;
            ctx.fillStyle = '#14141C';
            ctx.fillRect(sp.sx - 4, ty - 4, 9, 2);
            ctx.fillRect(sp.sx - 3, ty - 2, 7, 2);
            ctx.fillRect(sp.sx - 1, ty, 3, 2);
            ctx.fillStyle = '#FFE047';
            ctx.fillRect(sp.sx - 3, ty - 3, 7, 1);
            ctx.fillRect(sp.sx - 2, ty - 2, 5, 1);
            ctx.fillRect(sp.sx - 1, ty - 1, 3, 1);
            ctx.fillRect(sp.sx, ty, 1, 1);
          }
        },
      });
    }

    // Active baserunners
    for (const r of runners) {
      if (r.out || r.scored) continue;
      const sp = worldToScreen(r.pos.x, r.pos.y, camX, camY);
      const isMoving = r.advancing || r.retreating || r.stealing;
      const frame = isMoving
        ? Math.floor(r.runCycle * 10) % 2 === 0
          ? 'run1'
          : 'run2'
        : 'idle';
      const targetBase = BASE_COORDS[r.baseTo];
      const facingLeft = targetBase.x < r.pos.x;

      list.push({
        sortY: sp.sy + 0.5,
        draw: () => {
          // Dust trail behind sprinting baserunner cleats
          if (isMoving) {
            const dir = facingLeft ? 1 : -1;
            const flick = Math.floor(time * 16) % 2;
            ctx.fillStyle = '#D4A06A';
            ctx.fillRect(sp.sx + dir * 4, sp.sy - 2 - flick, 2, 2);
            ctx.fillStyle = '#B87C4B';
            ctx.fillRect(sp.sx + dir * 7, sp.sy - 1, 2, 2);
          }

          // Shadow
          ctx.fillStyle = 'rgba(15, 18, 24, 0.42)';
          ctx.fillRect(sp.sx - 4, sp.sy - 1, 8, 3);

          this.sprites.drawSprite(
            ctx,
            'FIELDER',
            state.battingTeam,
            frame,
            sp.sx,
            sp.sy,
            1,
            facingLeft
          );
        },
      });
    }

    // Painter's algorithm sort (top-to-bottom screen Y)
    list.sort((a, b) => a.sortY - b.sortY);
    for (const item of list) {
      item.draw();
    }
  }

  private drawBallAndTrail(ctx: CanvasRenderingContext2D, state: FieldRenderState): void {
    const { ball, camX, camY } = state;
    if (!ball.active) return;

    const zScale = 0.85;
    const speedSq = ball.vel.x * ball.vel.x + ball.vel.y * ball.vel.y + ball.vel.z * ball.vel.z;

    // 4-dot motion trail on hard hits or fast throws
    if (ball.trail.length > 0 && speedSq > 1600) {
      const start = Math.max(0, ball.trail.length - 4);
      for (let i = start; i < ball.trail.length; i++) {
        const tp = ball.trail[i];
        const tsp = worldToScreen(tp.x, tp.y, camX, camY);
        const ty = Math.round(tsp.sy - Math.max(0, tp.z) * zScale * tsp.scale);
        const alpha = 0.25 + ((i - start + 1) / 5) * 0.55;
        ctx.fillStyle = `rgba(255, 248, 210, ${alpha.toFixed(2)})`;
        ctx.fillRect(tsp.sx - 1, ty - 1, 2, 2);
      }
    }

    const sp = worldToScreen(ball.pos.x, ball.pos.y, camX, camY);
    const heightPx = Math.round(Math.max(0, ball.pos.z) * zScale * sp.scale);
    const ballY = sp.sy - heightPx;

    // Ground shadow at (sx, sy)
    const shadowSize = Math.max(2, Math.round(5 - Math.min(3, ball.pos.z * 0.04)));
    ctx.fillStyle = 'rgba(15, 18, 24, 0.48)';
    ctx.fillRect(
      sp.sx - Math.floor(shadowSize / 2),
      sp.sy - 1,
      shadowSize,
      Math.max(2, Math.floor(shadowSize * 0.6))
    );

    // Elevated baseball with dark outline (grows slightly at high apex for 2.5D pop!)
    const radius = ball.pos.z > 28 ? 3 : 2;
    ctx.fillStyle = '#14141C';
    ctx.fillRect(sp.sx - radius, ballY - radius, radius * 2 + 1, radius * 2 + 1);
    ctx.fillStyle = '#FAF9F2';
    ctx.fillRect(sp.sx - radius + 1, ballY - radius + 1, radius * 2 - 1, radius * 2 - 1);
    ctx.fillStyle = '#D93838';
    ctx.fillRect(sp.sx, ballY, 1, 1);
  }

  private drawCalloutBanner(ctx: CanvasRenderingContext2D, callout: CalloutBanner): void {
    const t = Math.max(0, Math.min(1, callout.timer / Math.max(0.01, callout.maxTimer)));
    const popOffset = t > 0.85 ? Math.round((t - 0.85) * 36) : 0;

    const bw = Math.max(128, callout.text.length * 10 + 28);
    const bh = callout.subtext ? 34 : 24;
    const bx = Math.round((FIELD_W - bw) / 2);
    const by = 46 - popOffset;

    // Shadow
    ctx.fillStyle = 'rgba(10, 12, 20, 0.72)';
    ctx.fillRect(bx + 3, by + 3, bw, bh);

    // Border + fill
    ctx.fillStyle = '#14141C';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = callout.color;
    ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
    ctx.fillStyle = '#181E2E';
    ctx.fillRect(bx + 4, by + 4, bw - 8, bh - 8);

    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#14141C';
    ctx.fillText(callout.text, FIELD_W / 2 + 1, by + (callout.subtext ? 14 : bh / 2) + 1);
    ctx.fillStyle = callout.color;
    ctx.fillText(callout.text, FIELD_W / 2, by + (callout.subtext ? 14 : bh / 2));

    if (callout.subtext) {
      ctx.font = 'bold 8px monospace';
      ctx.fillStyle = '#F2EFE4';
      ctx.fillText(callout.subtext, FIELD_W / 2, by + 25);
    }
  }
}
