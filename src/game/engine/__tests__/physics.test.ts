import { describe, expect, it } from 'vitest';
import { WORLD, type BallState } from '../../types';
import { SeededRNG } from '../../rng';
import {
  createPitchBall,
  fenceDistanceAtAngle,
  isPointFoul,
  predictLanding,
  stepBall,
} from '../BallPhysics';
import { applyBattedBall } from '../BatCollision';

function simulatePitchToPlate(ball: BallState): BallState {
  for (let i = 0; i < 180; i++) {
    stepBall(ball, WORLD.DT);
    if (ball.pos.y <= 0) break;
  }
  return ball;
}

describe('BallPhysics & BatCollision', () => {
  it('4-seam fastball arrives higher than curveball at home plate (Magnus break)', () => {
    const rng1 = new SeededRNG(42);
    const rng2 = new SeededRNG(42);

    const fastball = createPitchBall('4F', 97, 0.9, 0, 0, 0.5, 100, rng1);
    const curveball = createPitchBall('CB', 97, 0.9, 0, 0, 0.5, 100, rng2);

    simulatePitchToPlate(fastball);
    simulatePitchToPlate(curveball);

    expect(fastball.pos.y).toBeLessThanOrEqual(0);
    expect(curveball.pos.y).toBeLessThanOrEqual(0);
    expect(fastball.pos.z).toBeGreaterThan(curveball.pos.z + 0.5);
  });

  it('slider breaks laterally compared to straight 4-seam fastball', () => {
    const rng1 = new SeededRNG(101);
    const rng2 = new SeededRNG(101);

    const fastball = createPitchBall('4F', 96, 0.85, 0, 0, 0.5, 100, rng1);
    const slider = createPitchBall('SL', 96, 0.85, 0, 0, 0.5, 100, rng2);

    simulatePitchToPlate(fastball);
    simulatePitchToPlate(slider);

    expect(Math.abs(slider.pos.x - fastball.pos.x)).toBeGreaterThan(0.35);
  });

  it('105 mph / 28° dead-center hit clears 400 ft wall as a Home Run', () => {
    const ball = createPitchBall('4F', 95, 0.8, 0, 0, 0.5, 100, new SeededRNG(7));
    ball.pos = { x: 0, y: 0.5, z: 2.8 };

    applyBattedBall(ball, 105, 28, 0);

    let isHR = false;
    for (let i = 0; i < 540; i++) {
      const res = stepBall(ball, WORLD.DT);
      if (res.homeRun) {
        isHR = true;
        break;
      }
      if (res.bouncedNow) break;
    }

    expect(fenceDistanceAtAngle(0)).toBeCloseTo(400, 3);
    expect(isHR).toBe(true);
    expect(ball.isHomeRun).toBe(true);
    expect(Math.hypot(ball.pos.x, ball.pos.y)).toBeGreaterThanOrEqual(400);
  });

  it('predictLanding() matches actual stepBall() landing position within < 1.0 ft', () => {
    const ball = createPitchBall('4F', 94, 0.8, 0, 0, 0.5, 100, new SeededRNG(19));
    ball.pos = { x: 0, y: 1, z: 2.6 };
    applyBattedBall(ball, 88, 22, 18);

    const prediction = predictLanding(ball);

    let actualX = ball.pos.x;
    let actualY = ball.pos.y;
    for (let i = 0; i < 540; i++) {
      const res = stepBall(ball, WORLD.DT);
      if (res.bouncedNow || res.homeRun || res.groundRuleDouble) {
        actualX = ball.pos.x;
        actualY = ball.pos.y;
        break;
      }
    }

    const errFt = Math.hypot(prediction.landX - actualX, prediction.landY - actualY);
    expect(errFt).toBeLessThan(1.0);
    expect(prediction.samples.length).toBeGreaterThan(5);
  });

  it('isPointFoul() accurately distinguishes fair vs foul territory', () => {
    // Fair territory
    expect(isPointFoul(0, 100)).toBe(false);
    expect(isPointFoul(63.6, 63.6)).toBe(false); // 1B line
    expect(isPointFoul(-63.6, 63.6)).toBe(false); // 3B line
    expect(isPointFoul(120, 250)).toBe(false);

    // Foul territory
    expect(isPointFoul(0, -1)).toBe(true);
    expect(isPointFoul(10, 5)).toBe(true);
    expect(isPointFoul(-50, 40)).toBe(true);
    expect(isPointFoul(200, 180)).toBe(true);
  });
});
