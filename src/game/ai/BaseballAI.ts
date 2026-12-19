import {
  BASE_COORDS,
  WORLD,
  type BallPrediction,
  type BallState,
  type BaseIndex,
  type FielderEntity,
  type FieldPosition,
  type PitchType,
  type PlayerStats,
  type RunnerEntity,
  type SwingType,
  type TeamConfig,
} from '../types';
import type { SeededRNG } from '../rng';

const DEFAULT_POSITIONS: Record<FieldPosition, { x: number; y: number }> = {
  P: { x: 0, y: WORLD.MOUND_Y },
  C: { x: 0, y: -5 },
  '1B': { x: 64, y: 78 },
  '2B': { x: 38, y: 122 },
  '3B': { x: -64, y: 78 },
  SS: { x: -38, y: 122 },
  LF: { x: -155, y: 245 },
  CF: { x: 0, y: 295 },
  RF: { x: 155, y: 245 },
};

const FIELD_ORDER: FieldPosition[] = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Spawns the 9 standard defensive fielders in diamond-rotated feet using team player stats.
 */
export function createDefaultFielders(team: TeamConfig): FielderEntity[] {
  return FIELD_ORDER.map((posId) => {
    const home = DEFAULT_POSITIONS[posId];
    const player = team.lineup.find((p) => p.pos === posId);
    const speedStat = player?.speed ?? 75;
    const armStat = player?.arm ?? 80;

    return {
      id: posId,
      pos: { x: home.x, y: home.y },
      homePos: { x: home.x, y: home.y },
      vel: { x: 0, y: 0 },
      speedFtS: 18 + (speedStat / 100) * 12,
      armFtS: 85 + (armStat / 100) * 50,
      hasBall: false,
      diving: false,
      diveTimer: 0,
      diveDir: { x: 0, y: 0 },
      throwAnimTimer: 0,
      runCycle: 0,
      facingLeft: home.x > 0,
      role: 'IDLE',
      coverTarget: null,
    };
  });
}

/**
 * Selects a CPU pitch type, target location, power, and accuracy based on count and stamina.
 */
export function chooseCpuPitch(
  balls: number,
  strikes: number,
  outs: number,
  stamina: number,
  rng: SeededRNG,
): {
  pitchType: PitchType;
  targetZoneX: number;
  targetZoneZ: number;
  powerVal: number;
  accuracyErr: number;
} {
  const roll = rng.next();
  let pitchType: PitchType;
  let targetZoneX: number;
  let targetZoneZ: number;

  const behindInCount = balls >= 2 && balls > strikes;
  const aheadInCount = strikes === 2 && balls <= 1;

  if (behindInCount || balls === 3) {
    // Need a strike: favor 4-seam fastball closer to the heart of the plate
    pitchType = roll < 0.65 ? '4F' : roll < 0.85 ? 'CH' : 'SL';
    targetZoneX = rng.range(-0.55, 0.55);
    targetZoneZ = rng.range(0.28, 0.72);
  } else if (aheadInCount) {
    // Put-away pitch on the edges/corners
    if (roll < 0.35) pitchType = 'SL';
    else if (roll < 0.62) pitchType = 'CB';
    else if (roll < 0.82) pitchType = '4F';
    else pitchType = 'CH';

    const side = rng.next() < 0.5 ? -1 : 1;
    if (pitchType === '4F') {
      targetZoneX = side * rng.range(0.55, 0.95);
      targetZoneZ = rng.range(0.75, 1.05); // elevated fastball
    } else {
      targetZoneX = side * rng.range(0.6, 1.05);
      targetZoneZ = rng.range(-0.05, 0.32); // low chase breaking/offspeed
    }
  } else {
    // Neutral count: balanced mix with slight extra aggressiveness with 2 outs
    if (roll < 0.42) pitchType = '4F';
    else if (roll < 0.67) pitchType = 'SL';
    else if (roll < 0.84) pitchType = 'CB';
    else pitchType = 'CH';

    const edgeBias = outs === 2 ? 0.85 : 0.75;
    targetZoneX = rng.range(-edgeBias, edgeBias);
    targetZoneZ = rng.range(0.15, 0.85);
  }

  const fatigue = stamina < 35 ? (35 - Math.max(0, stamina)) / 35 : 0;
  const powerVal = clamp(rng.range(0.76, 0.97) - fatigue * 0.12, 0.55, 1);
  const accuracyErr = clamp(rng.gaussian() * (0.16 + fatigue * 0.25), -1, 1);

  return {
    pitchType,
    targetZoneX,
    targetZoneZ,
    powerVal,
    accuracyErr,
  };
}

/**
 * Decides whether the CPU batter swings, which swing type to use, and timing/PCI placement.
 */
export function decideCpuSwing(
  ball: BallState,
  batter: PlayerStats,
  balls: number,
  strikes: number,
  rng: SeededRNG,
): {
  shouldSwing: boolean;
  swingType: SwingType;
  timingOffsetSec: number;
  pciX: number;
  pciZ: number;
} {
  const inZone =
    Math.abs(ball.targetZoneX) <= 1.0 &&
    ball.targetZoneZ >= 0.0 &&
    ball.targetZoneZ <= 1.0;

  const borderline =
    Math.abs(ball.targetZoneX) <= 1.28 &&
    ball.targetZoneZ >= -0.22 &&
    ball.targetZoneZ <= 1.22;

  let swingProb: number;
  if (inZone) {
    swingProb = strikes === 2 ? 0.92 : balls === 3 && strikes === 0 ? 0.45 : 0.78;
  } else if (borderline) {
    const breakingChase = ball.pitchType === 'SL' || ball.pitchType === 'CB' ? 0.1 : 0;
    swingProb = (strikes === 2 ? 0.58 : balls === 3 ? 0.12 : 0.3) + breakingChase;
  } else {
    swingProb = ball.pitchType === 'SL' || ball.pitchType === 'CB' ? 0.1 : 0.05;
  }

  const shouldSwing = rng.next() < swingProb;

  const contactNorm = clamp(batter.contact / 100, 0.2, 1);
  const swingType: SwingType =
    batter.power >= 84 && strikes < 2 && rng.next() < 0.35 ? 'POWER' : 'NORMAL';

  const timingSigma = 0.095 - contactNorm * 0.055;
  const timingOffsetSec = clamp(rng.gaussian() * timingSigma, -0.14, 0.14);

  const pciSigma = 0.45 - contactNorm * 0.26;
  const pciX = clamp(ball.targetZoneX + rng.gaussian() * pciSigma, -1.3, 1.3);
  const pciZ = clamp(ball.targetZoneZ + rng.gaussian() * pciSigma, -0.2, 1.2);

  return {
    shouldSwing,
    swingType,
    timingOffsetSec,
    pciX,
    pciZ,
  };
}

/**
 * Computes ETA for all 9 fielders to the predicted intercept point, assigns
 * PURSUIT, BACKUP, COVER, and IDLE roles, and returns the best controlled fielder ID.
 */
export function assignFielderRoles(
  fielders: FielderEntity[],
  prediction: BallPrediction,
  ball: BallState,
): FieldPosition {
  const target = !ball.bounced
    ? { x: prediction.landX, y: prediction.landY }
    : {
        x: ball.pos.x + ball.vel.x * 0.35,
        y: ball.pos.y + ball.vel.y * 0.35,
      };

  const ranked = fielders
    .map((f) => {
      const dist = Math.hypot(target.x - f.pos.x, target.y - f.pos.y);
      // Slight penalty for pitcher/catcher chasing deep balls so infielders/outfielders take priority
      const posPenalty = (f.id === 'P' || f.id === 'C') && Math.hypot(target.x, target.y) > 95 ? 1.5 : 0;
      return { fielder: f, eta: dist / Math.max(10, f.speedFtS) + posPenalty };
    })
    .sort((a, b) => a.eta - b.eta);

  const pursuer = ranked[0].fielder;
  const backup = ranked[1]?.fielder ?? null;

  // Reset all roles first
  for (const f of fielders) {
    f.role = 'IDLE';
    f.coverTarget = null;
  }

  pursuer.role = 'PURSUIT';
  pursuer.coverTarget = { ...target };

  if (backup) {
    backup.role = 'BACKUP';
    const r = Math.hypot(target.x, target.y);
    const nx = r > 1 ? target.x / r : 0;
    const ny = r > 1 ? target.y / r : 1;
    backup.coverTarget = { x: target.x + nx * 24, y: target.y + ny * 24 };
  }

  // Assign base coverage for fielders not pursuing or backing up
  const assignedBases = new Set<BaseIndex>();
  const tryCover = (id: FieldPosition, base: BaseIndex): void => {
    if (assignedBases.has(base)) return;
    const f = fielders.find((fld) => fld.id === id);
    if (f && f.role === 'IDLE') {
      f.role = 'COVER';
      f.coverTarget = { ...BASE_COORDS[base] };
      assignedBases.add(base);
    }
  };

  tryCover('1B', 1);
  tryCover('P', 1); // Pitcher covers 1B if 1B is pursuing
  tryCover('2B', 2);
  tryCover('SS', 2);
  tryCover('3B', 3);
  tryCover('C', 0);

  return pursuer.id;
}

function chooseSmartThrowBase(runners: RunnerEntity[]): BaseIndex | null {
  const active = runners.filter((r) => !r.out && !r.scored);
  if (active.length === 0) return null;

  // Prioritize lead runner actively advancing or forced: Home (0) > 3B (3) > 2B (2) > 1B (1)
  const priorityOrder: BaseIndex[] = [0, 3, 2, 1];
  for (const base of priorityOrder) {
    const match = active.find(
      (r) => r.baseTo === base && (r.advancing || r.isForced || r.stealing),
    );
    if (match) {
      return base;
    }
  }

  // Fallback: throw to 1B if a runner is still between home and 1B
  const batterRunner = active.find((r) => r.baseFrom === 0 && r.baseTo === 1 && r.progress < 1);
  if (batterRunner) return 1;

  return null;
}

function moveFielderToward(
  fielder: FielderEntity,
  target: { x: number; y: number },
  speedScale: number,
  dt: number,
): void {
  const dx = target.x - fielder.pos.x;
  const dy = target.y - fielder.pos.y;
  const dist = Math.hypot(dx, dy);

  if (dist < 0.35) {
    fielder.vel.x = 0;
    fielder.vel.y = 0;
    return;
  }

  const maxSpeed = fielder.speedFtS * speedScale;
  const step = Math.min(dist, maxSpeed * dt);
  const ux = dx / dist;
  const uy = dy / dist;

  fielder.pos.x += ux * step;
  fielder.pos.y += uy * step;
  fielder.vel.x = ux * (step / dt);
  fielder.vel.y = uy * (step / dt);
  fielder.runCycle += dt * 10 * speedScale;
  fielder.facingLeft = dx < 0;
}

/**
 * Smoothly moves AI-controlled fielders toward their intercept/cover/backup targets
 * and chooses a smart throw target when an AI fielder possesses the ball.
 */
export function updateFielderAI(
  fielders: FielderEntity[],
  controlledId: FieldPosition,
  autoFielding: boolean,
  ball: BallState,
  prediction: BallPrediction | null,
  runners: RunnerEntity[],
  dt: number,
): { throwBase: BaseIndex | null } {
  let throwBase: BaseIndex | null = null;

  for (const fielder of fielders) {
    if (fielder.throwAnimTimer > 0) {
      fielder.throwAnimTimer = Math.max(0, fielder.throwAnimTimer - dt);
    }

    if (fielder.diving) {
      fielder.diveTimer -= dt;
      const diveSpeed = fielder.speedFtS * 1.15;
      fielder.pos.x += fielder.diveDir.x * diveSpeed * dt;
      fielder.pos.y += fielder.diveDir.y * diveSpeed * dt;
      fielder.vel.x = fielder.diveDir.x * diveSpeed;
      fielder.vel.y = fielder.diveDir.y * diveSpeed;
      if (fielder.diveTimer <= 0) {
        fielder.diving = false;
        fielder.diveTimer = 0;
      }
      continue;
    }

    const isAiControlled = autoFielding || fielder.id !== controlledId;

    if (fielder.hasBall) {
      fielder.vel.x = 0;
      fielder.vel.y = 0;
      if (isAiControlled && throwBase === null) {
        throwBase = chooseSmartThrowBase(runners);
      }
      continue;
    }

    if (!isAiControlled) {
      continue;
    }

    if (fielder.role === 'PURSUIT') {
      let target: { x: number; y: number };
      if (!ball.bounced && prediction) {
        target = { x: prediction.landX, y: prediction.landY };
      } else {
        const horizSpeed = Math.hypot(ball.vel.x, ball.vel.y);
        const leadTime = horizSpeed > 15 ? 0.25 : 0;
        target = {
          x: ball.pos.x + ball.vel.x * leadTime,
          y: ball.pos.y + ball.vel.y * leadTime,
        };
      }
      moveFielderToward(fielder, target, 1.0, dt);
    } else if (fielder.role === 'BACKUP' && fielder.coverTarget) {
      moveFielderToward(fielder, fielder.coverTarget, 0.9, dt);
    } else if (fielder.role === 'COVER' && fielder.coverTarget) {
      moveFielderToward(fielder, fielder.coverTarget, 0.88, dt);
    } else {
      moveFielderToward(fielder, fielder.homePos, 0.65, dt);
    }
  }

  return { throwBase };
}
