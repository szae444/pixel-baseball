import { WORLD, type BallState, type PlayerStats, type SwingType } from '../types';
import type { SeededRNG } from '../rng';
import { MPH_TO_FTS } from './BallPhysics';

export type ContactQuality = 'BARREL' | 'SOLID' | 'WEAK' | 'FOUL' | 'WHIFF' | 'BUNT';

export interface SwingEvaluation {
  contact: boolean;
  quality: ContactQuality;
  feedback: string;
  exitMph: number;
  launchDeg: number;
  sprayDeg: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Evaluates a batter's swing against the incoming pitch, mapping timing to spray angle
 * and vertical PCI alignment to launch angle.
 */
export function evaluateSwing(
  ball: BallState,
  batter: PlayerStats,
  swingType: SwingType,
  pciX: number,
  pciZ: number,
  timingDeltaSec: number,
  difficulty: 'ARCADE' | 'PRO',
  rng: SeededRNG,
): SwingEvaluation {
  const ballZoneX = ball.pos.x / WORLD.STRIKE_ZONE_HALF_W;
  const zoneHeight = WORLD.STRIKE_ZONE_TOP - WORLD.STRIKE_ZONE_BOTTOM;
  const ballZoneZ = (ball.pos.z - WORLD.STRIKE_ZONE_BOTTOM) / zoneHeight;

  const dx = pciX - ballZoneX;
  const dz = pciZ - ballZoneZ;
  const pciDist = Math.hypot(dx, dz);

  const contactNorm = clamp(batter.contact / 100, 0.2, 1);
  const diffScale = difficulty === 'ARCADE' ? 1.25 : 0.92;

  const maxTiming = (0.125 + contactNorm * 0.025) * (difficulty === 'ARCADE' ? 1.15 : 0.95);
  let maxPciDist = (0.62 + contactNorm * 0.28) * diffScale;

  if (swingType === 'POWER') {
    maxPciDist *= 0.82;
  } else if (swingType === 'BUNT') {
    maxPciDist *= 1.35;
  }

  const absTiming = Math.abs(timingDeltaSec);
  const timingFeedback =
    absTiming <= 0.032 ? 'PERFECT' : timingDeltaSec < 0 ? 'EARLY' : 'LATE';

  // Whiff check
  if (absTiming > maxTiming || pciDist > maxPciDist) {
    return {
      contact: false,
      quality: 'WHIFF',
      feedback: absTiming > maxTiming ? timingFeedback : 'MISS',
      exitMph: 0,
      launchDeg: 0,
      sprayDeg: 0,
    };
  }

  // Bunt contact: deaden velocity downward along 1B or 3B line
  if (swingType === 'BUNT') {
    const exitMph = rng.range(25, 42);
    const launchDeg = rng.range(-18, -4);
    const buntSide = pciX < -0.08 ? -1 : pciX > 0.08 ? 1 : rng.next() < 0.5 ? -1 : 1;
    const sprayDeg = buntSide * rng.range(28, 41);

    return {
      contact: true,
      quality: 'BUNT',
      feedback: timingFeedback,
      exitMph,
      launchDeg,
      sprayDeg,
    };
  }

  // Spray angle from timing (-0.14s early -> +0.14s late)
  // RHH pulls early to LF (-sprayDeg) and pushes late to RF (+sprayDeg).
  // LHH pulls early to RF (+sprayDeg) and pushes late to LF (-sprayDeg).
  const normTiming = clamp(timingDeltaSec / 0.14, -1, 1);
  const pullSign = batter.bats === 'R' ? 1 : -1;
  let sprayDeg = pullSign * normTiming * 52 + rng.gaussian() * 3.5;

  // Launch angle from vertical PCI alignment (dz = pciZ - ballZoneZ)
  // Under the ball (dz < 0) -> high fly / HR; center (dz ~ 0) -> line drive; above (dz > 0) -> grounder.
  const launchDeg = clamp(15 - dz * 46 + rng.gaussian() * 3.0, -24, 68);

  const timingScore = clamp(1 - absTiming / maxTiming, 0, 1);
  const pciScore = clamp(1 - pciDist / maxPciDist, 0, 1);
  const overallScore = timingScore * 0.52 + pciScore * 0.48;

  // Foul ball check: way outside fair lines or very late/early glancing contact
  const isFoulTiming = absTiming > maxTiming * 0.8 && rng.next() < 0.72;
  if (Math.abs(sprayDeg) > 45 || isFoulTiming) {
    const foulSign = sprayDeg === 0 ? (rng.next() < 0.5 ? -1 : 1) : Math.sign(sprayDeg);
    sprayDeg = foulSign * clamp(Math.max(47, Math.abs(sprayDeg)), 47, 82);
    const exitMph = rng.range(58, 88);
    return {
      contact: true,
      quality: 'FOUL',
      feedback: timingFeedback,
      exitMph,
      launchDeg: clamp(launchDeg + rng.range(5, 22), -10, 72),
      sprayDeg,
    };
  }

  const powerNorm = clamp(batter.power / 100, 0.2, 1);
  const pitchBonus = (ball.pitchMph - 85) * 0.22;
  const swingBonus = swingType === 'POWER' ? 7.5 : 0;
  const maxExitMph = 76 + powerNorm * 31 + swingBonus + pitchBonus;

  const exitMph = clamp(
    maxExitMph * (0.56 + overallScore * 0.46) + rng.gaussian() * 2.5,
    48,
    116,
  );

  let quality: ContactQuality;
  if (overallScore >= 0.76 && launchDeg >= 10 && launchDeg <= 38 && exitMph >= 92) {
    quality = 'BARREL';
  } else if (overallScore >= 0.46) {
    quality = 'SOLID';
  } else {
    quality = 'WEAK';
  }

  return {
    contact: true,
    quality,
    feedback: timingFeedback,
    exitMph,
    launchDeg,
    sprayDeg,
  };
}

/**
 * Applies batted-ball 3D velocity and realistic backspin/sidespin to BallState.
 */
export function applyBattedBall(
  ball: BallState,
  exitMph: number,
  launchDeg: number,
  sprayDeg: number,
): void {
  const speedFtS = exitMph * MPH_TO_FTS;
  const launchRad = (launchDeg * Math.PI) / 180;
  const sprayRad = (sprayDeg * Math.PI) / 180;

  const horizSpeed = speedFtS * Math.cos(launchRad);
  ball.vel.x = horizSpeed * Math.sin(sprayRad);
  ball.vel.y = horizSpeed * Math.cos(sprayRad);
  ball.vel.z = speedFtS * Math.sin(launchRad);

  // For batted balls moving in +y, spin.x > 0 produces upward Magnus lift ((spin x vel)_z = spin.x * vel.y > 0)
  const backspin =
    launchDeg >= 0
      ? clamp(135 + launchDeg * 3.1, 135, 255)
      : clamp(launchDeg * 4.5, -120, 0);

  // Pulled/pushed balls slice toward the foul lines
  const sidespin = -Math.sin(sprayRad) * 65;

  ball.spin = { x: backspin, y: 0, z: sidespin };

  ball.active = true;
  ball.isPitch = false;
  ball.isThrown = false;
  ball.bounced = false;
  ball.bounceCount = 0;
  ball.caught = false;
  ball.isHomeRun = false;
  ball.isFoul = false;
  ball.isGroundRuleDouble = false;
  ball.throwTargetBase = null;
  ball.trail = [{ x: ball.pos.x, y: ball.pos.y, z: ball.pos.z }];
}
