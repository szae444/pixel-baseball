import {
  BASE_COORDS,
  WORLD,
  type BallPrediction,
  type BallState,
  type BaseIndex,
  type PitchType,
  type Vec3,
} from '../types';
import type { SeededRNG } from '../rng';

export const MPH_TO_FTS = 5280 / 3600; // 1.4666667 ft/s per mph
const K_DRAG = 0.00175;
const K_MAGNUS = 0.00055;
const INFIELD_DIRT_RADIUS = 145;
const MAX_TRAIL_POINTS = 10;

export interface StepBallResult {
  hitWall: boolean;
  homeRun: boolean;
  groundRuleDouble: boolean;
  bouncedNow: boolean;
  foulCrossed: boolean;
}

/**
 * Smooth outfield fence distance (in feet) as a function of spray angle
 * thetaRad = atan2(x, y), where 0 is dead center and +/-pi/4 are the foul poles.
 */
export function fenceDistanceAtAngle(thetaRad: number): number {
  const t = Math.min(1, Math.abs(thetaRad) / (Math.PI / 4));
  const blend = Math.cos(t * Math.PI * 0.5);
  return WORLD.FENCE_CORNER + (WORLD.FENCE_CENTER - WORLD.FENCE_CORNER) * blend;
}

/**
 * True if (x, y) in diamond-rotated feet lies in foul territory.
 */
export function isPointFoul(x: number, y: number): boolean {
  return y < 0 || Math.abs(x) > y + 0.5;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Creates a pitched ball released from the mound toward the strike zone target,
 * with realistic pitch-type velocity, Magnus spin, and stamina degradation.
 */
export function createPitchBall(
  pitchType: PitchType,
  maxMph: number,
  powerVal: number,
  accuracyErr: number,
  targetZoneX: number,
  targetZoneZ: number,
  stamina: number,
  rng: SeededRNG,
): BallState {
  const clampedPower = clamp(powerVal, 0, 1);
  const clampedStamina = clamp(stamina, 0, 100);
  const fatigue = clampedStamina < 35 ? (35 - clampedStamina) / 35 : 0;

  let speedFracMin: number;
  let speedFracMax: number;
  let spin: Vec3;

  switch (pitchType) {
    case '4F':
      speedFracMin = 0.96;
      speedFracMax = 1.0;
      // Backspin (spin.x < 0 with vel.y < 0 => upward Magnus force)
      spin = { x: -235, y: 0, z: 0 };
      break;
    case 'CB':
      speedFracMin = 0.74;
      speedFracMax = 0.8;
      // Heavy topspin (spin.x > 0 with vel.y < 0 => sharp 12-to-6 drop)
      spin = { x: 270, y: 0, z: 0 };
      break;
    case 'SL':
      speedFracMin = 0.84;
      speedFracMax = 0.89;
      // Sharp lateral sidespin + slight drop
      spin = { x: 75, y: 0, z: 265 };
      break;
    case 'CH':
      speedFracMin = 0.78;
      speedFracMax = 0.84;
      // Late downward fade + mild arm-side fade
      spin = { x: 125, y: 0, z: -85 };
      break;
  }

  const speedFrac = speedFracMin + (speedFracMax - speedFracMin) * clampedPower;
  const fatigueSpeedScale = 1 - fatigue * 0.07;
  const pitchMph = maxMph * speedFrac * fatigueSpeedScale;
  const speedFtS = pitchMph * MPH_TO_FTS;

  // Command error degrades when accuracyErr is off-center or stamina < 35
  const errScale = 0.55 + fatigue * 0.65;
  const scatterX = accuracyErr * errScale + rng.gaussian() * (0.06 + fatigue * 0.22);
  const scatterZ = Math.abs(accuracyErr) * 0.25 * (rng.next() < 0.5 ? -1 : 1) + rng.gaussian() * (0.06 + fatigue * 0.22);

  const aimX = targetZoneX * WORLD.STRIKE_ZONE_HALF_W + scatterX;
  const aimZ =
    WORLD.STRIKE_ZONE_BOTTOM +
    targetZoneZ * (WORLD.STRIKE_ZONE_TOP - WORLD.STRIKE_ZONE_BOTTOM) +
    scatterZ;

  const startPos: Vec3 = { x: 0, y: WORLD.MOUND_Y, z: WORLD.MOUND_Z };
  const distY = WORLD.MOUND_Y; // travel from y=60.5 to y=0

  // Estimate flight time accounting for quadratic air drag
  const avgSpeed = speedFtS * (1 - 0.5 * K_DRAG * distY);
  const flightTime = distY / Math.max(40, avgSpeed);

  // Average velocity for estimating Magnus acceleration during flight
  const avgVy = -distY / flightTime;
  const avgMagAx = K_MAGNUS * (-spin.z * avgVy);
  const avgMagAz = K_MAGNUS * (spin.x * avgVy);

  // Pitcher pre-compensates gravity and ~70% of Magnus break so pitches aimed
  // at the middle of the zone still finish near the zone while exhibiting real break.
  const magnusComp = 0.7;
  const vx = (aimX - startPos.x - 0.5 * magnusComp * avgMagAx * flightTime * flightTime) / flightTime;
  const vz =
    (aimZ - startPos.z + 0.5 * WORLD.GRAVITY * flightTime * flightTime - 0.5 * magnusComp * avgMagAz * flightTime * flightTime) /
    flightTime;

  const remSq = Math.max(100, speedFtS * speedFtS - vx * vx - vz * vz);
  const vy = -Math.sqrt(remSq);

  return {
    pos: { ...startPos },
    vel: { x: vx, y: vy, z: vz },
    spin,
    active: true,
    isPitch: true,
    isThrown: false,
    bounced: false,
    bounceCount: 0,
    caught: false,
    isHomeRun: false,
    isFoul: false,
    isGroundRuleDouble: false,
    trail: [{ ...startPos }],
    throwTargetBase: null,
    pitchType,
    pitchMph,
    pitchProgress: 0,
    targetZoneX,
    targetZoneZ,
  };
}

/**
 * Advances the ball by dt seconds using 3D gravity, quadratic air drag,
 * Magnus force (k_magnus * (spin x vel)), ground bounce/rolling, and outfield wall physics.
 */
export function stepBall(ball: BallState, dt: number): StepBallResult {
  const result: StepBallResult = {
    hitWall: false,
    homeRun: false,
    groundRuleDouble: false,
    bouncedNow: false,
    foulCrossed: false,
  };

  if (!ball.active) {
    return result;
  }

  const { pos, vel, spin } = ball;
  const onGroundRolling = pos.z <= 0.01 && Math.abs(vel.z) < 4 && ball.bounced;

  if (onGroundRolling) {
    pos.z = 0;
    vel.z = 0;

    const r = Math.hypot(pos.x, pos.y);
    const decel = r < INFIELD_DIRT_RADIUS ? 9 : 14;
    const horizSpeed = Math.hypot(vel.x, vel.y);

    if (horizSpeed <= decel * dt) {
      vel.x = 0;
      vel.y = 0;
    } else {
      const nextSpeed = horizSpeed - decel * dt;
      const scale = nextSpeed / horizSpeed;
      vel.x *= scale;
      vel.y *= scale;
    }

    pos.x += vel.x * dt;
    pos.y += vel.y * dt;
  } else {
    const speed = Math.hypot(vel.x, vel.y, vel.z);

    // Quadratic air drag: a_drag = -k_drag * |v| * v
    const dragFactor = -K_DRAG * speed;
    const axDrag = dragFactor * vel.x;
    const ayDrag = dragFactor * vel.y;
    const azDrag = dragFactor * vel.z;

    // Magnus acceleration: k_magnus * (spin x vel)
    const axMag = K_MAGNUS * (spin.y * vel.z - spin.z * vel.y);
    const ayMag = K_MAGNUS * (spin.z * vel.x - spin.x * vel.z);
    const azMag = K_MAGNUS * (spin.x * vel.y - spin.y * vel.x);

    const ax = axDrag + axMag;
    const ay = ayDrag + ayMag;
    const az = -WORLD.GRAVITY + azDrag + azMag;

    vel.x += ax * dt;
    vel.y += ay * dt;
    vel.z += az * dt;

    pos.x += vel.x * dt;
    pos.y += vel.y * dt;
    pos.z += vel.z * dt;

    // Ground bounce check
    if (pos.z <= 0 && vel.z < 0) {
      pos.z = 0;
      const r = Math.hypot(pos.x, pos.y);
      const restitution = r < INFIELD_DIRT_RADIUS ? 0.58 : 0.48;

      result.bouncedNow = true;
      ball.bounced = true;
      ball.bounceCount += 1;

      if (Math.abs(vel.z) < 4) {
        vel.z = 0;
      } else {
        vel.z = -vel.z * restitution;
        vel.x *= 0.78;
        vel.y *= 0.78;
      }

      spin.x *= 0.5;
      spin.y *= 0.5;
      spin.z *= 0.5;
    }
  }

  // Update pitch progress
  if (ball.isPitch) {
    ball.pitchProgress = clamp((WORLD.MOUND_Y - pos.y) / WORLD.MOUND_Y, 0, 1.25);
  }

  // Batted-ball foul & outfield wall checks
  if (!ball.isPitch && !ball.isThrown) {
    const foulNow = isPointFoul(pos.x, pos.y);
    const r = Math.hypot(pos.x, pos.y);

    if (!ball.isFoul && foulNow) {
      // Mark foul on bounce in foul territory, behind home plate, or rolling foul before 1B/3B
      if (result.bouncedNow || pos.y < -1 || (ball.bounced && pos.y < WORLD.BASE_DIAG)) {
        ball.isFoul = true;
        result.foulCrossed = true;
      }
    }

    const theta = Math.atan2(pos.x, pos.y);
    const fenceDist = fenceDistanceAtAngle(theta);

    if (r >= fenceDist && !ball.isHomeRun && !ball.isGroundRuleDouble) {
      if (foulNow || ball.isFoul) {
        if (!ball.isFoul) {
          ball.isFoul = true;
          result.foulCrossed = true;
        }
      } else if (!ball.bounced && pos.z >= WORLD.FENCE_HEIGHT) {
        ball.isHomeRun = true;
        result.homeRun = true;
      } else if (ball.bounced && pos.z >= WORLD.FENCE_HEIGHT) {
        ball.isGroundRuleDouble = true;
        result.groundRuleDouble = true;
      } else if (pos.z < WORLD.FENCE_HEIGHT) {
        result.hitWall = true;
        const nx = pos.x / r;
        const ny = pos.y / r;
        pos.x = nx * (fenceDist - 0.5);
        pos.y = ny * (fenceDist - 0.5);

        const vRad = vel.x * nx + vel.y * ny;
        if (vRad > 0) {
          vel.x -= 1.45 * vRad * nx;
          vel.y -= 1.45 * vRad * ny;
        }
      }
    }
  }

  // Append to trail (max 10 points)
  ball.trail.push({ x: pos.x, y: pos.y, z: pos.z });
  if (ball.trail.length > MAX_TRAIL_POINTS) {
    ball.trail.shift();
  }

  return result;
}

/**
 * Deterministic ghost simulation using stepBall (max 540 ticks = 9s) to predict
 * first landing spot, apex height, HR/foul status, and trajectory samples.
 */
export function predictLanding(ball: BallState): BallPrediction {
  const ghost: BallState = {
    ...ball,
    pos: { ...ball.pos },
    vel: { ...ball.vel },
    spin: { ...ball.spin },
    trail: [],
    active: true,
  };

  const maxTicks = 540;
  let apexZ = ghost.pos.z;
  const samples: Array<{ t: number; x: number; y: number; z: number }> = [
    { t: 0, x: ghost.pos.x, y: ghost.pos.y, z: ghost.pos.z },
  ];

  let landX = ghost.pos.x;
  let landY = ghost.pos.y;
  let timeToLand = 0;
  let isHomeRun = ghost.isHomeRun;
  let isFoul = ghost.isFoul;

  for (let tick = 1; tick <= maxTicks; tick++) {
    const res = stepBall(ghost, WORLD.DT);
    if (ghost.pos.z > apexZ) {
      apexZ = ghost.pos.z;
    }

    if (tick % 4 === 0) {
      samples.push({
        t: tick * WORLD.DT,
        x: ghost.pos.x,
        y: ghost.pos.y,
        z: ghost.pos.z,
      });
    }

    if (res.homeRun || res.groundRuleDouble || res.bouncedNow) {
      landX = ghost.pos.x;
      landY = ghost.pos.y;
      timeToLand = tick * WORLD.DT;
      isHomeRun = ghost.isHomeRun;
      isFoul = ghost.isFoul || isPointFoul(ghost.pos.x, ghost.pos.y);
      if (tick % 4 !== 0) {
        samples.push({ t: timeToLand, x: landX, y: landY, z: ghost.pos.z });
      }
      break;
    }

    landX = ghost.pos.x;
    landY = ghost.pos.y;
    timeToLand = tick * WORLD.DT;
    isHomeRun = ghost.isHomeRun;
    isFoul = ghost.isFoul || isPointFoul(ghost.pos.x, ghost.pos.y);
  }

  return {
    landX,
    landY,
    timeToLand,
    apexZ,
    isHomeRun,
    isFoul,
    samples,
  };
}

/**
 * Creates a parabolic 3D thrown ball from a fielder's position to chest height (z = 4.5 ft)
 * at the destination base.
 */
export function createThrowBall(
  from: { x: number; y: number },
  toBase: BaseIndex,
  armFtS: number,
): BallState {
  const target = BASE_COORDS[toBase];
  const releaseZ = 5.2;
  const targetZ = 4.5;

  const dx = target.x - from.x;
  const dy = target.y - from.y;
  const dist = Math.hypot(dx, dy);

  const horizSpeed = Math.max(55, armFtS);
  const flightTime = Math.max(0.05, dist / horizSpeed);

  // Slight air-drag compensation so the throw arrives on target at chest height
  const dragComp = 1 + 0.5 * K_DRAG * dist;
  const vx = (dx / flightTime) * dragComp;
  const vy = (dy / flightTime) * dragComp;
  const vz = (targetZ - releaseZ) / flightTime + 0.5 * WORLD.GRAVITY * flightTime;

  const startPos: Vec3 = { x: from.x, y: from.y, z: releaseZ };

  return {
    pos: { ...startPos },
    vel: { x: vx, y: vy, z: vz },
    spin: { x: 0, y: 0, z: 0 },
    active: true,
    isPitch: false,
    isThrown: true,
    bounced: false,
    bounceCount: 0,
    caught: false,
    isHomeRun: false,
    isFoul: false,
    isGroundRuleDouble: false,
    trail: [{ ...startPos }],
    throwTargetBase: toBase,
    pitchType: '4F',
    pitchMph: horizSpeed / MPH_TO_FTS,
    pitchProgress: 0,
    targetZoneX: 0,
    targetZoneZ: 0.5,
  };
}
