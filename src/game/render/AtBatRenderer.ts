import type {
  BallState,
  BatterAnimState,
  CalloutBanner,
  PitcherAnimState,
  PitchMeterState,
  PitchType,
  PlayerStats,
  TeamPalette,
} from '../types';
import { SpriteCache } from '../sprites/PixelSprites';
import type { ParticleSystem } from './ParticleSystem';

export const AT_BAT_W = 480;
export const AT_BAT_H = 270;

export const STRIKE_ZONE_RECT = {
  x: 221,
  y: 174,
  w: 38,
  h: 42,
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
  aimZ: number; // 0..1 (0=bottom, 1=top)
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

const CROWD_COLORS = [
  '#E05A47',
  '#F2C14E',
  '#5FAD56',
  '#4D9DE0',
  '#EFE9DC',
  '#D67AB1',
  '#F4845F',
  '#8FA6CB',
];

const SKY_BANDS = [
  { y: 0, h: 16, color: '#11162C' },
  { y: 16, h: 16, color: '#1A2347' },
  { y: 32, h: 14, color: '#26335E' },
  { y: 46, h: 12, color: '#39406E' },
  { y: 58, h: 10, color: '#584B73' },
  { y: 68, h: 8, color: '#835C6D' },
];

const PITCH_BREAK_OFFSETS: Record<PitchType, { dx: number; dy: number; label: string }> = {
  '4F': { dx: 0, dy: -6, label: '4F' },
  CB: { dx: 4, dy: 14, label: 'CB' },
  SL: { dx: 13, dy: 7, label: 'SL' },
  CH: { dx: -4, dy: 9, label: 'CH' },
};

export class AtBatRenderer {
  private sprites: SpriteCache;

  constructor(sprites?: SpriteCache) {
    this.sprites = sprites ?? new SpriteCache();
  }

  public render(ctx: CanvasRenderingContext2D, state: AtBatRenderState): void {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const shakeX = Math.round(state.screenShake?.x ?? 0);
    const shakeY = Math.round(state.screenShake?.y ?? 0);
    if (shakeX !== 0 || shakeY !== 0) {
      ctx.translate(shakeX, shakeY);
    }

    this.drawSkyAndLights(ctx, state.time);
    this.drawScoreboard(ctx, state);
    this.drawCrowdStands(ctx, state.time);
    this.drawOutfieldWall(ctx);
    this.drawFieldAndMound(ctx);
    this.drawPitcher(ctx, state);
    this.drawHomePlateArea(ctx);
    this.drawStrikeZoneAndReticle(ctx, state);

    // Draw ball behind batter if still far, or in front if close
    const ballNearPlate =
      state.ball.active && (!state.ball.isPitch || state.ball.pitchProgress >= 0.78);

    if (state.ball.active && !ballNearPlate) {
      this.drawBall(ctx, state);
    }

    this.drawBatter(ctx, state);

    if (state.ball.active && ballNearPlate) {
      this.drawBall(ctx, state);
    }

    this.drawCatcherAndUmpire(ctx, state);

    if (state.pitchMeter.active) {
      this.drawPitchMeter(ctx, state.pitchMeter);
    }

    if (state.particles) {
      state.particles.render(ctx);
    }

    if (state.hitFlash && state.hitFlash > 0) {
      ctx.fillStyle = `rgba(255, 250, 224, ${Math.min(0.45, state.hitFlash * 0.45).toFixed(2)})`;
      ctx.fillRect(0, 0, AT_BAT_W, AT_BAT_H);
    }

    this.drawTimingBadge(ctx, state);

    if (state.callout && state.callout.timer > 0) {
      this.drawCalloutBanner(ctx, state.callout);
    }

    ctx.restore();
  }

  private drawSkyAndLights(ctx: CanvasRenderingContext2D, time: number): void {
    for (const band of SKY_BANDS) {
      ctx.fillStyle = band.color;
      ctx.fillRect(0, band.y, AT_BAT_W, band.h);
    }

    // Subtle twinkling pixel stars
    const stars = [
      [28, 12],
      [74, 22],
      [136, 9],
      [158, 28],
      [332, 14],
      [392, 8],
      [444, 21],
      [418, 30],
    ];
    for (let i = 0; i < stars.length; i++) {
      const [sx, sy] = stars[i];
      const twinkle = Math.floor(time * 2 + i) % 3 === 0;
      ctx.fillStyle = twinkle ? '#FFF9D6' : '#9AAAD6';
      ctx.fillRect(sx, sy, 1, 1);
    }

    // Floodlight towers (left & right)
    const towers = [54, 426];
    for (const tx of towers) {
      // Soft light cone
      ctx.fillStyle = 'rgba(255, 246, 200, 0.08)';
      ctx.beginPath();
      ctx.moveTo(tx - 16, 20);
      ctx.lineTo(tx + 16, 20);
      ctx.lineTo(tx + (tx < 240 ? 96 : 36), 110);
      ctx.lineTo(tx - (tx < 240 ? 36 : 96), 110);
      ctx.closePath();
      ctx.fill();

      // Tower pole
      ctx.fillStyle = '#2A3045';
      ctx.fillRect(tx - 2, 22, 4, 54);
      ctx.fillStyle = '#404866';
      ctx.fillRect(tx - 1, 22, 1, 54);

      // Light bank housing
      ctx.fillStyle = '#1B2030';
      ctx.fillRect(tx - 16, 12, 32, 12);
      ctx.fillStyle = '#3B425C';
      ctx.fillRect(tx - 15, 13, 30, 10);

      // Bulbs
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 6; col++) {
          ctx.fillStyle = (row + col) % 2 === 0 ? '#FFFDF0' : '#FFE88A';
          ctx.fillRect(tx - 13 + col * 5, 14 + row * 4, 3, 2);
        }
      }
    }
  }

  private drawScoreboard(ctx: CanvasRenderingContext2D, state: AtBatRenderState): void {
    const sx = 176;
    const sy = 16;
    const sw = 128;
    const sh = 42;

    // Supports
    ctx.fillStyle = '#1A202C';
    ctx.fillRect(sx + 16, sy + sh, 4, 18);
    ctx.fillRect(sx + sw - 20, sy + sh, 4, 18);

    // Outer frame
    ctx.fillStyle = '#141923';
    ctx.fillRect(sx - 2, sy - 2, sw + 4, sh + 4);
    ctx.fillStyle = '#233D32';
    ctx.fillRect(sx, sy, sw, sh);
    ctx.fillStyle = '#182C24';
    ctx.fillRect(sx + 2, sy + 2, sw - 4, sh - 4);

    // Gold top trim
    ctx.fillStyle = '#F2C14E';
    ctx.fillRect(sx, sy, sw, 2);

    // Text
    ctx.font = 'bold 8px monospace';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    // Away row
    ctx.fillStyle = '#EFE9DC';
    ctx.fillText(state.awayAbbr.slice(0, 3), sx + 6, sy + 6);
    ctx.fillStyle = '#FFE45E';
    ctx.textAlign = 'right';
    ctx.fillText(String(state.awayScore), sx + 48, sy + 6);

    // Home row
    ctx.textAlign = 'left';
    ctx.fillStyle = '#EFE9DC';
    ctx.fillText(state.homeAbbr.slice(0, 3), sx + 6, sy + 18);
    ctx.fillStyle = '#FFE45E';
    ctx.textAlign = 'right';
    ctx.fillText(String(state.homeScore), sx + 48, sy + 18);

    // Vertical divider
    ctx.fillStyle = '#33594A';
    ctx.fillRect(sx + 56, sy + 5, 1, sh - 10);

    // Inning
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7CE0A3';
    ctx.fillText(`${state.isTop ? '▲' : '▼'}${state.inning}`, sx + 74, sy + 6);

    // B-S-O lights
    const drawLights = (
      label: string,
      lx: number,
      ly: number,
      count: number,
      max: number,
      activeColor: string
    ) => {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#A8C4B8';
      ctx.fillText(label, lx, ly);
      for (let i = 0; i < max; i++) {
        ctx.fillStyle = i < count ? activeColor : '#294238';
        ctx.fillRect(lx + 10 + i * 6, ly + 2, 4, 4);
      }
    };

    drawLights('B', sx + 88, sy + 5, state.balls, 3, '#5CE66D');
    drawLights('S', sx + 88, sy + 15, state.strikes, 2, '#FFCA3A');
    drawLights('O', sx + 88, sy + 25, state.outs, 2, '#FF595E');

    // Bottom ticker line
    ctx.fillStyle = '#F2C14E';
    ctx.fillRect(sx + 6, sy + 30, 44, 1);
    ctx.fillStyle = '#8FB8A8';
    ctx.textAlign = 'center';
    ctx.fillText('STADIUM', sx + 28, sy + 32);
  }

  private drawCrowdStands(ctx: CanvasRenderingContext2D, time: number): void {
    // Upper deck concrete base
    ctx.fillStyle = '#252B3B';
    ctx.fillRect(0, 62, AT_BAT_W, 24);
    ctx.fillStyle = '#31384D';
    ctx.fillRect(0, 62, AT_BAT_W, 2);

    // Animated 2-frame crowd heads
    const animFrame = Math.floor(time * 2.5) % 2;
    for (let row = 0; row < 4; row++) {
      const baseY = 66 + row * 5;
      for (let x = 2; x < AT_BAT_W; x += 5) {
        // Leave gap behind centerfield scoreboard lower columns
        if (row === 0 && x > 176 && x < 304) continue;
        const hash = (x * 13 + row * 29) & 0xff;
        const bob = ((hash + animFrame) % 4 === 0) ? -1 : 0;
        const shirt = CROWD_COLORS[hash % CROWD_COLORS.length];

        // Shirt
        ctx.fillStyle = shirt;
        ctx.fillRect(x, baseY + 2 + bob, 3, 2);
        // Head
        ctx.fillStyle = hash % 3 === 0 ? '#E8B892' : '#C9956D';
        ctx.fillRect(x + 1, baseY + bob, 2, 2);
      }
    }
  }

  private drawOutfieldWall(ctx: CanvasRenderingContext2D): void {
    // Wall top yellow HR rail
    ctx.fillStyle = '#F2D03B';
    ctx.fillRect(0, 84, AT_BAT_W, 2);

    // Classic green padded wall
    ctx.fillStyle = '#1D5E3A';
    ctx.fillRect(0, 86, AT_BAT_W, 14);
    ctx.fillStyle = '#164A2D';
    ctx.fillRect(0, 96, AT_BAT_W, 4);

    // Wall panel seams
    ctx.fillStyle = '#123D24';
    for (let x = 24; x < AT_BAT_W; x += 28) {
      ctx.fillRect(x, 86, 1, 14);
    }

    // Distance markers: 330 / 400 / 330
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFF3B0';
    ctx.fillText('330', 34, 88);
    ctx.fillText('400', 240, 88);
    ctx.fillText('330', 446, 88);

    // Warning track
    ctx.fillStyle = '#9C633B';
    ctx.fillRect(0, 100, AT_BAT_W, 4);
  }

  private drawFieldAndMound(ctx: CanvasRenderingContext2D): void {
    // Base mowed grass from y=104 to bottom
    ctx.fillStyle = '#2E7D32';
    ctx.fillRect(0, 104, AT_BAT_W, AT_BAT_H - 104);

    // Alternating perspective mowed grass stripes
    const stripeCount = 9;
    for (let i = 0; i < stripeCount; i += 2) {
      const t0 = i / stripeCount;
      const t1 = (i + 1) / stripeCount;
      const topX0 = 30 + t0 * 420;
      const topX1 = 30 + t1 * 420;
      const botX0 = -120 + t0 * 720;
      const botX1 = -120 + t1 * 720;

      ctx.fillStyle = '#388E3C';
      ctx.beginPath();
      ctx.moveTo(Math.round(topX0), 104);
      ctx.lineTo(Math.round(topX1), 104);
      ctx.lineTo(Math.round(botX1), AT_BAT_H);
      ctx.lineTo(Math.round(botX0), AT_BAT_H);
      ctx.closePath();
      ctx.fill();
    }

    // Horizontal mowing bands for crisp 16-bit depth
    ctx.fillStyle = 'rgba(20, 60, 24, 0.14)';
    for (let y = 108; y < 185; y += 10) {
      ctx.fillRect(0, y, AT_BAT_W, 4);
    }

    // Infield dirt arc
    ctx.fillStyle = '#B87C4B';
    ctx.beginPath();
    ctx.ellipse(240, 148, 220, 38, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(460, 152);
    ctx.ellipse(240, 156, 178, 26, 0, 0, Math.PI, true);
    ctx.closePath();
    ctx.fill();

    // Inner grass diamond cutout
    ctx.fillStyle = '#338437';
    ctx.beginPath();
    ctx.ellipse(240, 156, 164, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pitcher's mound
    ctx.fillStyle = '#9D6438';
    ctx.beginPath();
    ctx.ellipse(240, 121, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#C48856';
    ctx.beginPath();
    ctx.ellipse(240, 118, 28, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mound highlight & pitching rubber
    ctx.fillStyle = '#D49B6A';
    ctx.fillRect(226, 114, 28, 3);
    ctx.fillStyle = '#F2F2EC';
    ctx.fillRect(233, 115, 14, 2);
  }

  private drawPitcher(ctx: CanvasRenderingContext2D, state: AtBatRenderState): void {
    let frame: string = 'set';
    switch (state.pitcherAnim.phase) {
      case 'WINDUP':
        frame = 'windup';
        break;
      case 'RELEASE':
        frame = 'release';
        break;
      case 'FOLLOW':
        frame = 'follow';
        break;
      default:
        frame = 'set';
        break;
    }

    // Pitcher ground shadow
    ctx.fillStyle = 'rgba(20, 20, 28, 0.35)';
    ctx.fillRect(233, 115, 14, 3);

    this.sprites.drawSprite(ctx, 'PITCHER', state.fieldingTeam, frame, 240, 116, 1, false);
  }

  private drawHomePlateArea(ctx: CanvasRenderingContext2D): void {
    // Large home plate dirt circle
    ctx.fillStyle = '#B87C4B';
    ctx.beginPath();
    ctx.ellipse(240, 232, 168, 52, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle dirt rim shadow
    ctx.fillStyle = '#9E663A';
    ctx.beginPath();
    ctx.ellipse(240, 234, 140, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C08351';
    ctx.beginPath();
    ctx.ellipse(240, 232, 134, 37, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dirt speckles
    ctx.fillStyle = '#965F35';
    const speckles = [
      [150, 220],
      [172, 238],
      [212, 245],
      [274, 241],
      [318, 224],
      [338, 246],
      [195, 214],
      [295, 212],
    ];
    for (const [dx, dy] of speckles) {
      ctx.fillRect(dx, dy, 2, 1);
    }

    // Foul lines radiating forward from home plate
    ctx.strokeStyle = '#ECECE4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(240, 229);
    ctx.lineTo(0, 146);
    ctx.moveTo(240, 229);
    ctx.lineTo(AT_BAT_W, 146);
    ctx.stroke();

    // Chalk batter's boxes (left & right)
    ctx.strokeStyle = '#E8E6DA';
    ctx.lineWidth = 1;
    // Left box
    ctx.beginPath();
    ctx.moveTo(164, 212);
    ctx.lineTo(212, 212);
    ctx.lineTo(206, 248);
    ctx.lineTo(148, 248);
    ctx.closePath();
    ctx.stroke();

    // Right box
    ctx.beginPath();
    ctx.moveTo(268, 212);
    ctx.lineTo(316, 212);
    ctx.lineTo(332, 248);
    ctx.lineTo(274, 248);
    ctx.closePath();
    ctx.stroke();

    // Crisp pentagon home plate centered at x=240, y=224
    ctx.fillStyle = '#14141C';
    ctx.beginPath();
    ctx.moveTo(229, 221);
    ctx.lineTo(251, 221);
    ctx.lineTo(251, 227);
    ctx.lineTo(240, 232);
    ctx.lineTo(229, 227);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#F8F8F2';
    ctx.beginPath();
    ctx.moveTo(230, 222);
    ctx.lineTo(250, 222);
    ctx.lineTo(250, 226);
    ctx.lineTo(240, 230);
    ctx.lineTo(230, 226);
    ctx.closePath();
    ctx.fill();
  }

  private drawStrikeZoneAndReticle(ctx: CanvasRenderingContext2D, state: AtBatRenderState): void {
    const { x, y, w, h } = STRIKE_ZONE_RECT;

    // Translucent interior tint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(x, y, w, h);

    // Dotted pixel border
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    for (let px = x; px <= x + w; px += 4) {
      ctx.fillRect(px, y, 2, 1);
      ctx.fillRect(px, y + h, 2, 1);
    }
    for (let py = y; py <= y + h; py += 4) {
      ctx.fillRect(x, py, 1, 2);
      ctx.fillRect(x + w, py, 1, 2);
    }

    // Subtle 3x3 inner zone grid
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(x + Math.round(w / 3), y + 1, 1, h - 1);
    ctx.fillRect(x + Math.round((w * 2) / 3), y + 1, 1, h - 1);
    ctx.fillRect(x + 1, y + Math.round(h / 3), w - 1, 1);
    ctx.fillRect(x + 1, y + Math.round((h * 2) / 3), w - 1, 1);

    // Aiming reticle / PCI
    const aim = zoneToScreen(state.aimX, state.aimZ);

    if (state.playerIsBatting) {
      // PCI oval/brackets for batting
      const isPower = state.batterAnim.swingType === 'POWER';
      const rx = isPower ? 8 : 11;
      const ry = isPower ? 5 : 7;

      ctx.strokeStyle = isPower ? 'rgba(255, 196, 54, 0.9)' : 'rgba(130, 238, 255, 0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(aim.x, aim.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Sweet-spot center pip
      ctx.fillStyle = isPower ? '#FFE066' : '#E0FBFF';
      ctx.fillRect(aim.x - 1, aim.y - 1, 3, 3);
      ctx.fillStyle = '#14141C';
      ctx.fillRect(aim.x, aim.y, 1, 1);
    } else {
      // Pitching target crosshair
      ctx.fillStyle = '#FFDE59';
      ctx.fillRect(aim.x - 5, aim.y, 3, 1);
      ctx.fillRect(aim.x + 3, aim.y, 3, 1);
      ctx.fillRect(aim.x, aim.y - 5, 1, 3);
      ctx.fillRect(aim.x, aim.y + 3, 1, 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(aim.x, aim.y, 1, 1);

      // Pitch-type break indicator arrow
      const brk = PITCH_BREAK_OFFSETS[state.selectedPitch];
      const endX = Math.round(aim.x + brk.dx);
      const endY = Math.round(aim.y + brk.dy);

      ctx.strokeStyle = '#6FFFE9';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(aim.x, aim.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Arrowhead pixel tip
      ctx.fillStyle = '#6FFFE9';
      ctx.fillRect(endX - 1, endY - 1, 3, 3);
      ctx.fillStyle = '#14141C';
      ctx.fillRect(endX, endY, 1, 1);

      // Compact pitch code badge near arrow
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#14141C';
      ctx.fillText(brk.label, endX + 5, endY + 1);
      ctx.fillStyle = '#6FFFE9';
      ctx.fillText(brk.label, endX + 4, endY);
    }
  }

  private drawBatter(ctx: CanvasRenderingContext2D, state: AtBatRenderState): void {
    const isLefty = state.batter.bats === 'L';
    const bx = isLefty ? 286 : 194;
    const by = 238;

    let frame: string = 'idle';
    if (state.batterAnim.buntActive) {
      frame = 'load';
    } else if (state.batterAnim.swinging) {
      const p = state.batterAnim.swingProgress;
      if (p < 0.22) frame = 'load';
      else if (p < 0.58) frame = 'swing';
      else frame = 'follow';
    }

    // Batter ground shadow
    ctx.fillStyle = 'rgba(20, 20, 28, 0.38)';
    ctx.fillRect(bx - 12, by - 2, 24, 4);

    // Draw at 2x scale for chunky Neo Geo feel!
    this.sprites.drawSprite(ctx, 'BATTER', state.battingTeam, frame, bx, by, 2, isLefty);
  }

  private drawCatcherAndUmpire(ctx: CanvasRenderingContext2D, state: AtBatRenderState): void {
    const catcherFrame =
      state.ball.active && state.ball.isPitch && state.ball.pitchProgress > 0.82
        ? 'pop'
        : 'crouch';

    // Catcher shadow
    ctx.fillStyle = 'rgba(20, 20, 28, 0.35)';
    ctx.fillRect(228, 254, 24, 4);

    this.sprites.drawSprite(ctx, 'CATCHER', state.fieldingTeam, catcherFrame, 240, 256, 2, false);

    // Umpire behind catcher
    const umpCalling =
      state.callout !== null &&
      state.callout.timer > 0 &&
      (state.callout.text.includes('STRIKE') || state.callout.text.includes('OUT'));
    const umpFrame = umpCalling ? 'call' : 'watch';

    this.sprites.drawSprite(ctx, 'UMPIRE', state.fieldingTeam, umpFrame, 248, 270, 2, false);
  }

  private drawBall(ctx: CanvasRenderingContext2D, state: AtBatRenderState): void {
    const { ball } = state;

    if (ball.isPitch) {
      const t = Math.max(0, Math.min(1.15, ball.pitchProgress));
      const startX = 236;
      const startY = 100;
      const target = zoneToScreen(ball.targetZoneX, ball.targetZoneZ);

      // Smooth late-breaking pitch curve
      const brk = PITCH_BREAK_OFFSETS[ball.pitchType];
      const breakCurve = t * t * t;
      const arcLift = Math.sin(Math.min(1, t) * Math.PI) * -7;

      const bx = Math.round(startX + (target.x - startX) * t + brk.dx * 0.25 * (breakCurve - t));
      const by = Math.round(startY + (target.y - startY) * t + arcLift);

      // Ground shadow directly beneath ball on the turf/dirt plane
      const groundY = Math.round(118 + (224 - 118) * Math.min(1.08, t));
      const shadowW = Math.round(4 + t * 5);
      const shadowH = Math.round(2 + t * 1.5);
      ctx.fillStyle = 'rgba(15, 18, 24, 0.42)';
      ctx.fillRect(bx - Math.floor(shadowW / 2), groundY, shadowW, shadowH);

      // 3D foreshortened baseball: radius 2px -> 5px
      const radius = Math.max(2, Math.min(5, Math.round(2 + t * 3)));
      this.drawPixelBaseball(ctx, bx, by, radius);
    } else {
      // Ball just hit off the bat during brief HIT_STOP / launch frames
      const sx = Math.round(240 + ball.pos.x * 2.2);
      const sy = Math.round(200 - ball.pos.y * 1.3 - ball.pos.z * 2.4);
      const scaleDrop = Math.max(2, Math.round(5 - ball.pos.y * 0.04));
      this.drawPixelBaseball(ctx, sx, sy, scaleDrop);
    }
  }

  private drawPixelBaseball(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number
  ): void {
    const r = Math.max(2, radius);
    // Dark pixel outline
    ctx.fillStyle = '#14141C';
    ctx.fillRect(cx - r, cy - r + 1, r * 2, r * 2 - 2);
    ctx.fillRect(cx - r + 1, cy - r, r * 2 - 2, r * 2);

    // Bright pearl white core
    ctx.fillStyle = '#FAF9F2';
    ctx.fillRect(cx - r + 1, cy - r + 1, Math.max(1, r * 2 - 2), Math.max(1, r * 2 - 2));

    // Red seam pixels when close enough
    if (r >= 3) {
      ctx.fillStyle = '#D93838';
      ctx.fillRect(cx - 1, cy - r + 2, 1, Math.max(1, r - 1));
      ctx.fillRect(cx + 1, cy - 1, 1, Math.max(1, r - 1));
    }
  }

  private drawPitchMeter(ctx: CanvasRenderingContext2D, meter: PitchMeterState): void {
    const mx = 290;
    const my = 96;
    const mw = 14;
    const mh = 76;

    // Outer shadow & dark frame
    ctx.fillStyle = '#14141C';
    ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 4);
    ctx.fillStyle = '#22283A';
    ctx.fillRect(mx, my, mw, mh);

    if (meter.stage === 'POWER') {
      // Bottom-to-top power bar with red max-power zone at top
      const redH = 14;
      const yellowH = 16;
      ctx.fillStyle = '#D93838';
      ctx.fillRect(mx + 2, my + 2, mw - 4, redH);
      ctx.fillStyle = '#F2C14E';
      ctx.fillRect(mx + 2, my + 2 + redH, mw - 4, yellowH);
      ctx.fillStyle = '#38B064';
      ctx.fillRect(mx + 2, my + 2 + redH + yellowH, mw - 4, mh - 4 - redH - yellowH);

      // Filled power level
      const fillH = Math.round(meter.powerValue * (mh - 4));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(mx + 2, my + mh - 2 - fillH, mw - 4, fillH);

      // Moving marker
      const markerY = Math.round(my + mh - 3 - meter.powerValue * (mh - 6));
      ctx.fillStyle = '#14141C';
      ctx.fillRect(mx - 3, markerY - 2, mw + 6, 5);
      ctx.fillStyle = '#FFFDF0';
      ctx.fillRect(mx - 2, markerY - 1, mw + 4, 3);
    } else {
      // Accuracy stage: center green sweet spot, yellow flanks, red edges
      const innerH = mh - 4;
      const midY = my + 2 + Math.floor(innerH / 2);

      // Red background
      ctx.fillStyle = '#C93636';
      ctx.fillRect(mx + 2, my + 2, mw - 4, innerH);
      // Yellow medium band
      ctx.fillStyle = '#EAB839';
      ctx.fillRect(mx + 2, midY - 16, mw - 4, 32);
      // Green accuracy sweet spot
      ctx.fillStyle = '#36C968';
      ctx.fillRect(mx + 2, midY - 7, mw - 4, 14);
      // Exact center line
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(mx + 2, midY, mw - 4, 1);

      // Moving accuracy cursor (-1..1)
      const norm = (meter.accuracyValue + 1) / 2; // 0..1
      const markerY = Math.round(my + 3 + norm * (mh - 6));
      ctx.fillStyle = '#14141C';
      ctx.fillRect(mx - 3, markerY - 2, mw + 6, 5);
      ctx.fillStyle = '#FFFDF0';
      ctx.fillRect(mx - 2, markerY - 1, mw + 4, 3);
    }

    // Label below bar
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#14141C';
    ctx.fillText(meter.stage === 'POWER' ? 'PWR' : 'ACC', mx + mw / 2 + 1, my + mh + 5);
    ctx.fillStyle = meter.stage === 'POWER' ? '#FFCA3A' : '#5CE66D';
    ctx.fillText(meter.stage === 'POWER' ? 'PWR' : 'ACC', mx + mw / 2, my + mh + 4);
  }

  private drawTimingBadge(ctx: CanvasRenderingContext2D, state: AtBatRenderState): void {
    const text = state.batterAnim.timingFeedback;
    if (!text || (!state.batterAnim.swinging && state.batterAnim.swingTimer <= 0)) return;

    const isLefty = state.batter.bats === 'L';
    const bx = isLefty ? 318 : 162;
    const by = 182;

    let color = '#FFE066';
    if (text.includes('PERFECT')) color = '#5CE66D';
    else if (text.includes('MISS')) color = '#FF6B6B';

    const w = Math.max(46, text.length * 6 + 10);
    const x = Math.round(bx - w / 2);

    ctx.fillStyle = '#14141C';
    ctx.fillRect(x, by, w, 13);
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, by + 1, w - 2, 1);

    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text, bx, by + 7);
  }

  private drawCalloutBanner(ctx: CanvasRenderingContext2D, callout: CalloutBanner): void {
    const t = Math.max(0, Math.min(1, callout.timer / Math.max(0.01, callout.maxTimer)));
    const popOffset = t > 0.85 ? Math.round((t - 0.85) * 40) : 0;

    const bw = Math.max(116, callout.text.length * 10 + 28);
    const bh = callout.subtext ? 34 : 24;
    const bx = Math.round((AT_BAT_W - bw) / 2);
    const by = 68 - popOffset;

    // Chunky 16-bit drop shadow
    ctx.fillStyle = 'rgba(10, 12, 20, 0.72)';
    ctx.fillRect(bx + 3, by + 3, bw, bh);

    // Outer border & background
    ctx.fillStyle = '#14141C';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = callout.color;
    ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
    ctx.fillStyle = '#181E2E';
    ctx.fillRect(bx + 4, by + 4, bw - 8, bh - 8);

    // Main text
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#14141C';
    ctx.fillText(callout.text, AT_BAT_W / 2 + 1, by + (callout.subtext ? 14 : bh / 2) + 1);
    ctx.fillStyle = callout.color;
    ctx.fillText(callout.text, AT_BAT_W / 2, by + (callout.subtext ? 14 : bh / 2));

    // Optional subtext
    if (callout.subtext) {
      ctx.font = 'bold 8px monospace';
      ctx.fillStyle = '#F2EFE4';
      ctx.fillText(callout.subtext, AT_BAT_W / 2, by + 25);
    }
  }
}
