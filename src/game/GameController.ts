import {
  BASE_COORDS,
  TEAMS,
  WORLD,
  type BallPrediction,
  type BallState,
  type BaseIndex,
  type BatterAnimState,
  type CalloutBanner,
  type FielderEntity,
  type FieldPosition,
  type GameConfig,
  type GamePhase,
  type HudSnapshot,
  type InningScore,
  type PitcherAnimState,
  type PitchMeterState,
  type PitchType,
  type PlayerStats,
  type RunnerEntity,
  type SwingType,
  type TeamConfig,
} from './types';
import { SeededRNG } from './rng';
import {
  createPitchBall,
  createThrowBall,
  isPointFoul,
  predictLanding,
  stepBall,
} from './engine/BallPhysics';
import { applyBattedBall, evaluateSwing } from './engine/BatCollision';
import {
  assignFielderRoles,
  chooseCpuPitch,
  createDefaultFielders,
  decideCpuSwing,
  updateFielderAI,
} from './ai/BaseballAI';
import {
  createBaseballAssets,
  type BaseballAssets,
} from './sprites/AssetLoader';
import {
  AT_BAT_H,
  AT_BAT_W,
  AtBatRenderer,
  STRIKE_ZONE_RECT,
  zoneToScreen,
  type LastPitchLocation,
} from './render/AtBatRenderer';
import { FieldRenderer, worldToScreen } from './render/FieldRenderer';
import { ParticleSystem } from './render/ParticleSystem';
import { SoundEngine } from './audio/SoundEngine';
import { InputManager } from './input/InputManager';

const PITCH_NAMES: Record<PitchType, string> = {
  '4F': '4-SEAM',
  CB: 'CURVE',
  SL: 'SLIDER',
  CH: 'CHANGE',
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function nextBase(b: BaseIndex): BaseIndex {
  return ((b + 1) % 4) as BaseIndex;
}

function createIdleBall(): BallState {
  return {
    pos: { x: 0, y: WORLD.MOUND_Y, z: WORLD.MOUND_Z },
    vel: { x: 0, y: 0, z: 0 },
    spin: { x: 0, y: 0, z: 0 },
    active: false,
    isPitch: false,
    isThrown: false,
    bounced: false,
    bounceCount: 0,
    caught: false,
    isHomeRun: false,
    isFoul: false,
    isGroundRuleDouble: false,
    trail: [],
    throwTargetBase: null,
    pitchType: '4F',
    pitchMph: 94,
    pitchProgress: 0,
    targetZoneX: 0,
    targetZoneZ: 0.5,
  };
}

export class GameController {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public readonly input: InputManager;
  private sound: SoundEngine;
  private assets: BaseballAssets;
  private atBatRenderer: AtBatRenderer;
  private fieldRenderer: FieldRenderer;
  private particles: ParticleSystem;
  private rng: SeededRNG;

  private onHudUpdate: (hud: HudSnapshot) => void;
  private rafId: number | null = null;
  private lastTime = 0;
  private accumulator = 0;
  private elapsedTime = 0;

  // Config & teams
  private config: GameConfig;
  private awayTeam!: TeamConfig;
  private homeTeam!: TeamConfig;
  private awayBatterIdx = 0;
  private homeBatterIdx = 0;

  // Game state
  private phase: GamePhase = 'TITLE';
  private phaseTimer = 0;
  private playWatchdog = 0;
  private settleTimer = 0;
  private inning = 1;
  private isTop = true;
  private awayScore = 0;
  private homeScore = 0;
  private awayHits = 0;
  private homeHits = 0;
  private awayErrors = 0;
  private homeErrors = 0;
  private inningScores: InningScore[] = [];
  private balls = 0;
  private strikes = 0;
  private outs = 0;
  private winnerText: string | null = null;

  // Live entities
  private ball: BallState = createIdleBall();
  private prediction: BallPrediction | null = null;
  private fielders: FielderEntity[] = [];
  private runners: RunnerEntity[] = [];
  private controlledFielderId: FieldPosition = 'SS';
  private queuedThrowBase: BaseIndex | null = null;
  private autoFielding = true;

  // At-Bat controls & anims
  private aimX = 0;
  private aimZ = 0.52;
  private selectedPitch: PitchType = '4F';
  private swingMode: 'CONTACT' | 'POWER' | 'BUNT' = 'CONTACT';
  private lastPitchText = '';
  private lastPitchLoc: LastPitchLocation | null = null;
  private lastHitExitMph = 0;
  private lastHitProjectedFt = 0;
  private stealArmed = false;
  private selectedRunnerBase: BaseIndex | null = null;
  private powerSwingHeld = false;
  private powerCharge = 0;
  private powerPitchArmed = false;

  // Direct canvas pointer drag aiming
  private canvasPointerId: number | null = null;
  private canvasDragOrigin = { x: 0, y: 0 };
  private canvasLastPointer = { x: 0, y: 0 };

  private pitchMeter: PitchMeterState = {
    active: false,
    stage: 'POWER',
    powerValue: 0,
    accuracyValue: 0,
    isPowerPitch: false,
    direction: 1,
  };

  private batterAnim: BatterAnimState = {
    swinging: false,
    swingType: 'NORMAL',
    swingTimer: 0,
    swingProgress: 0,
    hasCheckedContact: false,
    buntActive: false,
    timingFeedback: '',
  };

  private awayPitcherAnim: PitcherAnimState = {
    phase: 'IDLE',
    timer: 0,
    stamina: 100,
    pitchCount: 0,
    lastPitchTypes: [],
  };

  private homePitcherAnim: PitcherAnimState = {
    phase: 'IDLE',
    timer: 0,
    stamina: 100,
    pitchCount: 0,
    lastPitchTypes: [],
  };

  // CPU batter decision cache per pitch
  private cpuSwingPlan: {
    decided: boolean;
    shouldSwing: boolean;
    swingType: SwingType;
    triggerProgress: number;
    pciX: number;
    pciZ: number;
  } = {
    decided: false,
    shouldSwing: false,
    swingType: 'NORMAL',
    triggerProgress: 0.9,
    pciX: 0,
    pciZ: 0.5,
  };

  // Camera & Juice
  private camX = 0;
  private camY = 100;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private hitFlash = 0;
  private callout: CalloutBanner | null = null;
  private runsScoredThisPlay = 0;
  private playHadHit = false;
  private pendingFireworks = 0;
  private visibilityHandler: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    config: GameConfig,
    onHudUpdate: (hud: HudSnapshot) => void,
  ) {
    this.canvas = canvas;
    this.canvas.width = AT_BAT_W;
    this.canvas.height = AT_BAT_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D Canvas context unavailable');
    ctx.imageSmoothingEnabled = false;
    this.ctx = ctx;

    this.config = { ...config };
    this.onHudUpdate = onHudUpdate;
    this.rng = new SeededRNG();
    this.input = new InputManager();
    this.sound = new SoundEngine();
    this.assets = createBaseballAssets();
    this.atBatRenderer = new AtBatRenderer(this.assets);
    this.fieldRenderer = new FieldRenderer(this.assets);
    this.particles = new ParticleSystem();

    this.loadTeamsFromConfig();

    this.visibilityHandler = () => {
      if (document.hidden) {
        this.lastTime = 0;
      }
    };
  }

  private loadTeamsFromConfig(): void {
    // Player is AWAY team so you BAT FIRST in the Top of the 1st!
    this.awayTeam = TEAMS[this.config.playerTeamIndex % TEAMS.length];
    const cpuIdx =
      this.config.cpuTeamIndex === this.config.playerTeamIndex
        ? (this.config.playerTeamIndex + 1) % TEAMS.length
        : this.config.cpuTeamIndex % TEAMS.length;
    this.homeTeam = TEAMS[cpuIdx];
  }

  public start(): void {
    this.input.attach(window);
    this.canvas.style.touchAction = 'none';
    this.canvas.addEventListener('pointerdown', this.handleCanvasPointerDown);
    this.canvas.addEventListener('pointermove', this.handleCanvasPointerMove);
    this.canvas.addEventListener('pointerup', this.handleCanvasPointerUp);
    this.canvas.addEventListener('pointercancel', this.handleCanvasPointerUp);
    document.addEventListener('visibilitychange', this.visibilityHandler);
    this.lastTime = performance.now();
    this.emitHud();
    this.loop(this.lastTime);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.canvas.removeEventListener('pointerdown', this.handleCanvasPointerDown);
    this.canvas.removeEventListener('pointermove', this.handleCanvasPointerMove);
    this.canvas.removeEventListener('pointerup', this.handleCanvasPointerUp);
    this.canvas.removeEventListener('pointercancel', this.handleCanvasPointerUp);
    this.input.detach();
    document.removeEventListener('visibilitychange', this.visibilityHandler);
  }

  public demoFieldSnapshot(): void {
    this.startNewGame(this.config);
    this.ball = createIdleBall();
    this.ball.pos = { x: 45, y: 210, z: 32 };
    this.ball.active = true;
    this.prediction = {
      landX: 85,
      landY: 255,
      timeToLand: 1.4,
      apexZ: 48,
      isHomeRun: false,
      isFoul: false,
      samples: [],
    };
    this.runners = [
      {
        id: 'demo-r1',
        name: 'K. VERA',
        baseFrom: 1,
        baseTo: 2,
        progress: 0.35,
        pos: { x: 41.3, y: 85.9 },
        speedFtS: 26,
        isForced: false,
        advancing: true,
        retreating: false,
        needsTagUp: false,
        out: false,
        scored: false,
        stealing: false,
        runCycle: 2,
      },
    ];
    this.phase = 'BALL_IN_PLAY';
    this.callout = null;
    this.emitHud();
  }

  private handleCanvasPointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (this.canvasPointerId !== null) return;
    if (this.phase === 'TITLE' || this.phase === 'GAME_OVER') return;

    this.canvasPointerId = e.pointerId;
    this.canvasDragOrigin.x = e.clientX;
    this.canvasDragOrigin.y = e.clientY;
    this.canvasLastPointer.x = e.clientX;
    this.canvasLastPointer.y = e.clientY;
    this.sound.unlock();

    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture failures
    }
  };

  private handleCanvasPointerMove = (e: PointerEvent): void => {
    if (e.pointerId !== this.canvasPointerId) return;

    const isAtBatPhase =
      this.phase === 'PRE_PITCH' ||
      this.phase === 'PITCH_METER' ||
      this.phase === 'PITCH_WINDUP' ||
      this.phase === 'PITCH_FLIGHT';

    if (isAtBatPhase) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const dxCanvas = ((e.clientX - this.canvasLastPointer.x) / rect.width) * AT_BAT_W;
        const dyCanvas = ((e.clientY - this.canvasLastPointer.y) / rect.height) * AT_BAT_H;
        const dxZone = (dxCanvas / (STRIKE_ZONE_RECT.w / 2)) * 1.15;
        const dyZone = (dyCanvas / STRIKE_ZONE_RECT.h) * 1.15;
        this.adjustAimByDelta(dxZone, dyZone);
      }
    } else if (this.phase === 'BALL_IN_PLAY' && !this.playerIsBatting && !this.autoFielding) {
      const rawX = e.clientX - this.canvasDragOrigin.x;
      const rawY = e.clientY - this.canvasDragOrigin.y;
      const dist = Math.hypot(rawX, rawY);
      if (dist < 6) {
        this.input.setTouchAxis(0, 0);
      } else {
        const clamped = Math.min(dist, 48) / 48;
        this.input.setTouchAxis((rawX / dist) * clamped, (rawY / dist) * clamped);
      }
    }

    this.canvasLastPointer.x = e.clientX;
    this.canvasLastPointer.y = e.clientY;
  };

  private handleCanvasPointerUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.canvasPointerId) return;
    this.canvasPointerId = null;
    if (this.phase === 'BALL_IN_PLAY' && !this.playerIsBatting && !this.autoFielding) {
      this.input.setTouchAxis(0, 0);
    }
    try {
      this.canvas.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if already released
    }
  };

  public startNewGame(config: GameConfig): void {
    this.config = { ...config };
    this.loadTeamsFromConfig();
    this.sound.unlock();
    this.sound.playOrganCharge();

    this.inning = 1;
    this.isTop = true;
    this.awayScore = 0;
    this.homeScore = 0;
    this.awayHits = 0;
    this.homeHits = 0;
    this.awayErrors = 0;
    this.homeErrors = 0;
    this.awayBatterIdx = 0;
    this.homeBatterIdx = 0;
    this.winnerText = null;
    this.inningScores = Array.from({ length: config.totalInnings }, () => ({
      away: null,
      home: null,
    }));
    this.inningScores[0].away = 0;

    this.awayPitcherAnim = {
      phase: 'IDLE',
      timer: 0,
      stamina: 100,
      pitchCount: 0,
      lastPitchTypes: [],
    };
    this.homePitcherAnim = {
      phase: 'IDLE',
      timer: 0,
      stamina: 100,
      pitchCount: 0,
      lastPitchTypes: [],
    };

    this.startHalfInning();
  }

  public returnToTitle(): void {
    this.phase = 'TITLE';
    this.callout = null;
    this.lastPitchLoc = null;
    this.particles.clear();
    this.emitHud();
  }

  public toggleMute(): void {
    this.sound.toggleMute();
    this.emitHud();
  }

  public toggleAutoFielding(): void {
    this.autoFielding = !this.autoFielding;
    this.emitHud();
  }

  public setSwingMode(mode: 'CONTACT' | 'POWER' | 'BUNT'): void {
    this.swingMode = mode;
    this.emitHud();
  }

  public setSelectedPitch(pitch: PitchType): void {
    this.selectedPitch = pitch;
    this.emitHud();
  }

  public adjustAimByDelta(dx: number, dy: number): void {
    this.aimX = clamp(this.aimX + dx, -1.35, 1.35);
    this.aimZ = clamp(this.aimZ - dy, -0.25, 1.25);
  }

  public selectRunnerBase(base: BaseIndex | null): void {
    this.selectedRunnerBase = this.selectedRunnerBase === base ? null : base;
    this.emitHud();
  }

  private get playerIsBatting(): boolean {
    // Player is Away team -> bats in Top of every inning (instant hitting!)
    return this.isTop;
  }

  private get battingTeam(): TeamConfig {
    return this.isTop ? this.awayTeam : this.homeTeam;
  }

  private get fieldingTeam(): TeamConfig {
    return this.isTop ? this.homeTeam : this.awayTeam;
  }

  private get currentBatter(): PlayerStats {
    const idx = this.isTop ? this.awayBatterIdx : this.homeBatterIdx;
    return this.battingTeam.lineup[idx % this.battingTeam.lineup.length];
  }

  private get activePitcherAnim(): PitcherAnimState {
    return this.isTop ? this.homePitcherAnim : this.awayPitcherAnim;
  }

  private advanceBatterOrder(): void {
    if (this.isTop) {
      this.awayBatterIdx = (this.awayBatterIdx + 1) % this.awayTeam.lineup.length;
    } else {
      this.homeBatterIdx = (this.homeBatterIdx + 1) % this.homeTeam.lineup.length;
    }
  }

  private startHalfInning(): void {
    this.outs = 0;
    this.balls = 0;
    this.strikes = 0;
    this.lastPitchLoc = null;
    this.runners = [];
    this.fielders = createDefaultFielders(this.fieldingTeam);
    this.controlledFielderId = 'SS';
    this.ensureInningScoreSlot();
    this.preparePrePitch();
    this.showCallout(
      `${this.isTop ? 'TOP' : 'BOT'} ${this.inning}`,
      this.playerIsBatting ? 'YOUR TURN AT BAT!' : 'PLAY DEFENSE!',
      '#F2B632',
      1.5,
    );
    this.emitHud();
  }

  private ensureInningScoreSlot(): void {
    while (this.inningScores.length < this.inning) {
      this.inningScores.push({ away: null, home: null });
    }
    const slot = this.inningScores[this.inning - 1];
    if (this.isTop && slot.away === null) slot.away = 0;
    if (!this.isTop && slot.home === null) slot.home = 0;
  }

  private preparePrePitch(): void {
    this.phase = 'PRE_PITCH';
    this.phaseTimer = 0;
    this.playWatchdog = 0;
    this.settleTimer = 0;
    this.ball = createIdleBall();
    this.prediction = null;
    this.queuedThrowBase = null;
    this.stealArmed = false;
    this.selectedRunnerBase = null;
    this.powerSwingHeld = false;
    this.powerCharge = 0;
    this.powerPitchArmed = false;
    this.runsScoredThisPlay = 0;
    this.playHadHit = false;
    this.fielders = createDefaultFielders(this.fieldingTeam);
    this.controlledFielderId = 'SS';
    this.camX = 0;
    this.camY = 100;

    this.pitchMeter = {
      active: false,
      stage: 'POWER',
      powerValue: 0,
      accuracyValue: 0,
      isPowerPitch: false,
      direction: 1,
    };

    this.batterAnim = {
      swinging: false,
      swingType: 'NORMAL',
      swingTimer: 0,
      swingProgress: 0,
      hasCheckedContact: false,
      buntActive: false,
      timingFeedback: '',
    };

    this.activePitcherAnim.phase = 'IDLE';
    this.activePitcherAnim.timer = 0;

    // Reset all remaining live runners cleanly onto their safe bases
    this.runners = this.runners.filter((r) => !r.out && !r.scored);
    for (const r of this.runners) {
      r.baseTo = r.baseFrom;
      r.progress = 0;
      r.pos = { ...BASE_COORDS[r.baseFrom] };
      r.advancing = false;
      r.retreating = false;
      r.isForced = false;
      r.needsTagUp = false;
      r.stealing = false;
    }

    this.emitHud();
  }

  private showCallout(
    text: string,
    subtext: string | undefined,
    color: string,
    duration = 1.35,
  ): void {
    this.callout = { text, subtext, color, timer: duration, maxTimer: duration };
  }

  private triggerShake(intensity: number, duration: number): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    if (this.lastTime === 0) {
      this.lastTime = now;
      return;
    }
    const frameTime = Math.min((now - this.lastTime) / 1000, 0.25);
    this.lastTime = now;
    this.accumulator += frameTime;

    while (this.accumulator >= WORLD.DT) {
      this.fixedUpdate(WORLD.DT);
      this.accumulator -= WORLD.DT;
    }

    this.render();
  };

  private fixedUpdate(dt: number): void {
    this.elapsedTime += dt;
    this.particles.update(dt);

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt * 6);
    }
    if (this.lastPitchLoc) {
      this.lastPitchLoc.timer -= dt;
      if (this.lastPitchLoc.timer <= 0) {
        this.lastPitchLoc = null;
      }
    }
    if (this.callout) {
      this.callout.timer -= dt;
      if (this.callout.timer <= 0) {
        this.callout = null;
        this.emitHud();
      }
    }
    if (this.pendingFireworks > 0 && Math.floor(this.elapsedTime * 60) % 18 === 0) {
      this.particles.spawnFireworks(AT_BAT_W, AT_BAT_H);
      this.pendingFireworks--;
    }

    const actions = this.input.consumeActions();
    if (this.phase === 'TITLE' || this.phase === 'GAME_OVER') {
      return;
    }

    // Unlock audio on any action
    if (actions.length > 0) {
      this.sound.unlock();
    }

    this.phaseTimer += dt;

    switch (this.phase) {
      case 'PRE_PITCH':
        this.updatePrePitch(dt, actions);
        break;
      case 'PITCH_METER':
        this.updatePitchMeter(dt, actions);
        break;
      case 'PITCH_WINDUP':
        this.updatePitchWindup(dt, actions);
        break;
      case 'PITCH_FLIGHT':
        this.updatePitchFlight(dt, actions);
        break;
      case 'HIT_STOP':
        if (this.phaseTimer >= 0.085) {
          this.phase = 'BALL_IN_PLAY';
          this.phaseTimer = 0;
          this.emitHud();
        }
        break;
      case 'BALL_IN_PLAY':
        this.updateBallInPlay(dt, actions);
        break;
      case 'PLAY_RESOLVE':
        if (this.phaseTimer >= 1.35) {
          this.finishPlayResolve();
        }
        break;
      case 'HALF_INNING_OVER':
        if (this.phaseTimer >= 1.85) {
          this.advanceHalfInning();
        }
        break;
    }
  }

  private updateAimFromInput(dt: number): void {
    const axis = this.input.getMoveAxis();
    const speed = 2.4;
    this.aimX = clamp(this.aimX + axis.dx * speed * dt, -1.35, 1.35);
    this.aimZ = clamp(this.aimZ - axis.dy * speed * dt, -0.25, 1.25);
  }

  private updatePrePitch(dt: number, actions: string[]): void {
    this.updateAimFromInput(dt);

    if (this.playerIsBatting) {
      // Baseball 9 Swing Mode shortcuts (1=Contact, 2=Power, 3=Bunt)
      if (actions.includes('PITCH_SELECT_1')) this.setSwingMode('CONTACT');
      if (actions.includes('PITCH_SELECT_2')) this.setSwingMode('POWER');
      if (actions.includes('PITCH_SELECT_3')) this.setSwingMode('BUNT');

      // Allow pre-pitch steal arming
      if (actions.includes('STEAL') && this.runners.length > 0) {
        this.stealArmed = !this.stealArmed;
        this.emitHud();
      }
      // CPU pitcher delivers after brief authentic pause
      if (this.phaseTimer >= 0.95) {
        const cpuPlan = chooseCpuPitch(
          this.balls,
          this.strikes,
          this.outs,
          this.activePitcherAnim.stamina,
          this.rng,
        );
        this.selectedPitch = cpuPlan.pitchType;
        this.startPitchWindup(
          cpuPlan.pitchType,
          cpuPlan.powerVal,
          cpuPlan.accuracyErr,
          cpuPlan.targetZoneX,
          cpuPlan.targetZoneZ,
        );
      }
    } else {
      // Player is pitching
      if (actions.includes('PITCH_SELECT_1')) {
        this.selectedPitch = '4F';
        this.emitHud();
      } else if (actions.includes('PITCH_SELECT_2')) {
        this.selectedPitch = 'CB';
        this.emitHud();
      } else if (actions.includes('PITCH_SELECT_3')) {
        this.selectedPitch = 'SL';
        this.emitHud();
      } else if (actions.includes('PITCH_SELECT_4')) {
        this.selectedPitch = 'CH';
        this.emitHud();
      }

      if (actions.includes('PITCH_ACTION') || actions.includes('SWING_NORMAL')) {
        this.powerPitchArmed =
          this.input.isKeyHeld('ShiftLeft') ||
          this.input.isKeyHeld('ShiftRight') ||
          this.input.isHeld('SWING_POWER_START');
        this.pitchMeter = {
          active: true,
          stage: 'POWER',
          powerValue: 0.1,
          accuracyValue: 0,
          isPowerPitch: this.powerPitchArmed,
          direction: 1,
        };
        this.phase = 'PITCH_METER';
        this.phaseTimer = 0;
        this.emitHud();
      }
    }
  }

  private updatePitchMeter(dt: number, actions: string[]): void {
    // Baseball 9 Shrinking Accuracy Ring:
    // Ring shrinks from 0 -> 1 over ~0.85s; tap or release near 0.85 for PERFECT pitch!
    this.pitchMeter.powerValue += dt * 1.18;
    const locked =
      actions.includes('PITCH_ACTION') ||
      actions.includes('SWING_NORMAL') ||
      this.pitchMeter.powerValue >= 1.05;

    if (locked) {
      const clampedVal = clamp(this.pitchMeter.powerValue, 0.2, 1.05);
      // Sweet spot is at 0.85 (ring converges right onto inner bullseye)
      const accuracyErr = clamp((clampedVal - 0.85) * 3.2, -1, 1);
      const powerVal = clamp(1.05 - Math.abs(clampedVal - 0.85) * 1.4, 0.55, 1.08);
      this.pitchMeter.stage = 'DONE';
      this.pitchMeter.active = false;
      this.startPitchWindup(
        this.selectedPitch,
        powerVal,
        accuracyErr,
        this.aimX,
        this.aimZ,
      );
    }
  }

  private pendingPitchParams: {
    pitchType: PitchType;
    powerVal: number;
    accuracyErr: number;
    targetZoneX: number;
    targetZoneZ: number;
  } | null = null;

  private startPitchWindup(
    pitchType: PitchType,
    powerVal: number,
    accuracyErr: number,
    targetZoneX: number,
    targetZoneZ: number,
  ): void {
    this.pendingPitchParams = {
      pitchType,
      powerVal,
      accuracyErr,
      targetZoneX,
      targetZoneZ,
    };
    this.activePitcherAnim.phase = 'WINDUP';
    this.activePitcherAnim.timer = 0;
    this.phase = 'PITCH_WINDUP';
    this.phaseTimer = 0;

    // Trigger stealing runners on first motion
    if (this.stealArmed && this.runners.length > 0) {
      for (const r of this.runners) {
        if (
          this.selectedRunnerBase === null ||
          r.baseFrom === this.selectedRunnerBase
        ) {
          r.stealing = true;
          r.advancing = true;
          r.baseTo = nextBase(r.baseFrom);
        }
      }
    }
    this.emitHud();
  }

  private updatePitchWindup(dt: number, actions: string[]): void {
    if (this.playerIsBatting) {
      this.updateAimFromInput(dt);
      if (actions.includes('SWING_POWER_START')) {
        this.powerSwingHeld = true;
      }
      if (this.powerSwingHeld) {
        this.powerCharge = Math.min(1, this.powerCharge + dt * 2.2);
      }
      this.batterAnim.buntActive = this.input.isHeld('BUNT_HOLD');
    }

    this.activePitcherAnim.timer += dt;
    if (this.activePitcherAnim.timer >= 0.36 && this.pendingPitchParams) {
      const p = this.pendingPitchParams;
      this.pendingPitchParams = null;

      this.ball = createPitchBall(
        p.pitchType,
        this.fieldingTeam.pitcherVelocityMph,
        p.powerVal,
        p.accuracyErr,
        p.targetZoneX,
        p.targetZoneZ,
        this.activePitcherAnim.stamina,
        this.rng,
      );

      this.activePitcherAnim.phase = 'RELEASE';
      this.activePitcherAnim.timer = 0;
      this.activePitcherAnim.pitchCount++;
      this.activePitcherAnim.stamina = Math.max(
        5,
        this.activePitcherAnim.stamina - (p.powerVal > 1 ? 3 : 1.7),
      );
      this.activePitcherAnim.lastPitchTypes.push(p.pitchType);
      this.lastPitchText = `${Math.round(this.ball.pitchMph)} MPH · ${PITCH_NAMES[p.pitchType]}`;

      this.cpuSwingPlan.decided = false;
      this.phase = 'PITCH_FLIGHT';
      this.phaseTimer = 0;
      this.emitHud();
    }
  }

  private updatePitchFlight(dt: number, actions: string[]): void {
    this.activePitcherAnim.timer += dt;
    if (this.activePitcherAnim.timer > 0.16) {
      this.activePitcherAnim.phase = 'FOLLOW';
    }

    if (this.playerIsBatting) {
      this.updateAimFromInput(dt);

      // Gentle arcade PCI magnet toward pitch so casual players enjoy crisp contact
      if (
        this.config.difficulty === 'ARCADE' &&
        !this.batterAnim.swinging &&
        this.ball.pitchProgress > 0.25
      ) {
        const zNorm =
          (this.ball.pos.z - WORLD.STRIKE_ZONE_BOTTOM) /
          (WORLD.STRIKE_ZONE_TOP - WORLD.STRIKE_ZONE_BOTTOM);
        const xNorm = this.ball.pos.x / WORLD.STRIKE_ZONE_HALF_W;
        this.aimX += (xNorm - this.aimX) * dt * 1.9;
        this.aimZ += (zNorm - this.aimZ) * dt * 1.9;
      }

      this.batterAnim.buntActive = this.input.isHeld('BUNT_HOLD');

      if (actions.includes('SWING_POWER_START')) {
        this.powerSwingHeld = true;
      }
      if (this.powerSwingHeld) {
        this.powerCharge = Math.min(1, this.powerCharge + dt * 2.2);
      }

      if (!this.batterAnim.swinging) {
        if (actions.includes('SWING_POWER_RELEASE') && this.powerSwingHeld) {
          this.powerSwingHeld = false;
          this.startBatterSwing('POWER');
        } else if (actions.includes('SWING_NORMAL')) {
          const isShiftPower =
            this.input.isKeyHeld('ShiftLeft') || this.input.isKeyHeld('ShiftRight');
          const modeSwing: SwingType =
            this.batterAnim.buntActive || this.swingMode === 'BUNT'
              ? 'BUNT'
              : isShiftPower || this.swingMode === 'POWER'
                ? 'POWER'
                : 'NORMAL';
          this.startBatterSwing(modeSwing);
        }
      }
    } else {
      // CPU batter evaluation at 50% pitch flight
      if (!this.cpuSwingPlan.decided && this.ball.pitchProgress >= 0.45) {
        const decision = decideCpuSwing(
          this.ball,
          this.currentBatter,
          this.balls,
          this.strikes,
          this.rng,
        );
        this.cpuSwingPlan = {
          decided: true,
          shouldSwing: decision.shouldSwing,
          swingType: decision.swingType,
          triggerProgress: clamp(0.89 + decision.timingOffsetSec * 1.5, 0.72, 1.04),
          pciX: decision.pciX,
          pciZ: decision.pciZ,
        };
      }
      if (
        this.cpuSwingPlan.decided &&
        this.cpuSwingPlan.shouldSwing &&
        !this.batterAnim.swinging &&
        this.ball.pitchProgress >= this.cpuSwingPlan.triggerProgress
      ) {
        this.aimX = this.cpuSwingPlan.pciX;
        this.aimZ = this.cpuSwingPlan.pciZ;
        this.startBatterSwing(this.cpuSwingPlan.swingType);
      }
    }

    // Advance stealing runners during pitch flight
    this.advanceRunnersSimple(dt);

    // Step 3D pitch physics
    const prevY = this.ball.pos.y;
    stepBall(this.ball, dt);

    // Update batter swing animation & contact window
    if (this.batterAnim.swinging) {
      this.batterAnim.swingTimer += dt;
      this.batterAnim.swingProgress = clamp(this.batterAnim.swingTimer / 0.24, 0, 1);

      if (!this.batterAnim.hasCheckedContact && this.batterAnim.swingProgress >= 0.36) {
        this.batterAnim.hasCheckedContact = true;
        const distToPlate = this.ball.pos.y;
        const speedY = Math.max(40, Math.abs(this.ball.vel.y));
        // Negative timingDelta = swung early (ball still in front of plate)
        let timingDeltaSec = -distToPlate / speedY;
        let evalAimX = this.aimX;
        let evalAimZ = this.aimZ;
        if (this.playerIsBatting && this.config.difficulty === 'ARCADE') {
          // Slightly widen timing window & contact forgiveness in ARCADE mode for punchy Baseball 9 feel
          timingDeltaSec *= 0.82;
          const ballZoneX = this.ball.pos.x / WORLD.STRIKE_ZONE_HALF_W;
          const ballZoneZ =
            (this.ball.pos.z - WORLD.STRIKE_ZONE_BOTTOM) /
            (WORLD.STRIKE_ZONE_TOP - WORLD.STRIKE_ZONE_BOTTOM);
          evalAimX = this.aimX + (ballZoneX - this.aimX) * 0.22;
          evalAimZ = this.aimZ + (ballZoneZ - this.aimZ) * 0.22;
        }
        const evalResult = evaluateSwing(
          this.ball,
          this.currentBatter,
          this.batterAnim.swingType,
          evalAimX,
          evalAimZ,
          timingDeltaSec,
          this.config.difficulty,
          this.rng,
        );
        this.batterAnim.timingFeedback = evalResult.feedback;

        if (evalResult.contact) {
          this.handleBatContact(evalResult);
          return;
        } else {
          this.sound.playSwingWhiff();
        }
      }
    }

    // Pitch crossed home plate without contact -> Ball / Strike / Steal resolve
    if (prevY > -2 && this.ball.pos.y <= -2) {
      this.resolveUncaughtOrTakenPitch();
    }
  }

  private startBatterSwing(swingType: SwingType): void {
    this.batterAnim.swinging = true;
    this.batterAnim.swingType = swingType;
    this.batterAnim.swingTimer = 0;
    this.batterAnim.swingProgress = 0;
    this.batterAnim.hasCheckedContact = false;
  }

  private handleBatContact(evalResult: {
    quality: 'BARREL' | 'SOLID' | 'WEAK' | 'FOUL' | 'WHIFF' | 'BUNT';
    feedback: string;
    exitMph: number;
    launchDeg: number;
    sprayDeg: number;
  }): void {
    // Record pitch contact location dot for 2.2s
    const contactZoneX = this.ball.pos.x / WORLD.STRIKE_ZONE_HALF_W;
    const contactZoneZ =
      (this.ball.pos.z - WORLD.STRIKE_ZONE_BOTTOM) /
      (WORLD.STRIKE_ZONE_TOP - WORLD.STRIKE_ZONE_BOTTOM);
    this.lastPitchLoc = {
      zoneX: contactZoneX,
      zoneZ: contactZoneZ,
      isStrike: true,
      timer: 2.2,
      maxTimer: 2.2,
    };

    applyBattedBall(
      this.ball,
      evalResult.exitMph,
      evalResult.launchDeg,
      evalResult.sprayDeg,
    );
    this.prediction = predictLanding(this.ball);

    const exitMph = Math.round(evalResult.exitMph);
    const launchDeg = Math.round(evalResult.launchDeg);
    const projectedFt = this.prediction
      ? Math.round(Math.hypot(this.prediction.landX, this.prediction.landY))
      : 0;
    this.lastHitExitMph = exitMph;
    this.lastHitProjectedFt = projectedFt;

    // Sound & visual juice
    const sparkPos = zoneToScreen(this.aimX, this.aimZ);
    const isBarrel = evalResult.quality === 'BARREL';
    this.sound.playBatCrack(
      evalResult.quality === 'FOUL' ? 'WEAK' : evalResult.quality === 'WHIFF' ? 'WEAK' : evalResult.quality,
    );
    this.particles.spawnBatSparks(sparkPos.x, sparkPos.y, isBarrel ? 1.5 : 1);
    if (isBarrel) {
      this.hitFlash = 0.85;
      this.triggerShake(3, 0.16);
    }

    // Crisp Statcast-style callout on every fair hit
    if (evalResult.quality !== 'FOUL' && !this.prediction?.isFoul) {
      if (evalResult.quality === 'BUNT') {
        this.showCallout('BUNT!', `${exitMph} MPH · ${projectedFt} FT`, '#FACC15', 1.35);
      } else if (this.prediction?.isHomeRun) {
        this.showCallout('CRUSHED!', `${exitMph} MPH · ${projectedFt} FT`, '#FACC15', 1.85);
      } else if (isBarrel || exitMph >= 95) {
        const label =
          launchDeg >= 24 ? 'DEEP FLY!' : launchDeg >= 8 ? 'LINE DRIVE!' : 'HARD GROUND!';
        this.showCallout(label, `${exitMph} MPH · ${projectedFt} FT`, '#4ADE80', 1.65);
      } else {
        const label =
          launchDeg >= 25 ? 'FLY BALL' : launchDeg >= 8 ? 'LINE DRIVE!' : 'GROUND BALL';
        this.showCallout(label, `${exitMph} MPH · ${projectedFt} FT`, '#38BDF8', 1.45);
      }
    }

    // Spawn batter as runner from Home -> 1B
    const batterSpeedFtS = 20 + (this.currentBatter.speed / 100) * 9;
    const batterRunner: RunnerEntity = {
      id: `batter-${this.elapsedTime}`,
      name: this.currentBatter.name,
      baseFrom: 0,
      baseTo: 1,
      progress: 0,
      pos: { ...BASE_COORDS[0] },
      speedFtS: batterSpeedFtS,
      isForced: true,
      advancing: true,
      retreating: false,
      needsTagUp: false,
      out: false,
      scored: false,
      stealing: false,
      runCycle: 0,
    };

    // Update force status on existing runners
    const occupied = new Set(this.runners.map((r) => r.baseFrom));
    for (const r of this.runners) {
      const forced =
        r.baseFrom === 1 ||
        (r.baseFrom === 2 && occupied.has(1)) ||
        (r.baseFrom === 3 && occupied.has(1) && occupied.has(2));
      r.isForced = forced;
      // On fly ball, non-forced runners hold to tag up; forced runners go halfway/advance
      const isFlyBall = (this.prediction?.apexZ ?? 0) > 16 && !this.prediction?.isHomeRun;
      if (this.prediction?.isHomeRun || forced || !isFlyBall) {
        r.advancing = true;
        r.baseTo = nextBase(r.baseFrom);
      } else {
        r.advancing = false;
        r.baseTo = r.baseFrom;
      }
      r.needsTagUp = isFlyBall;
    }
    this.runners.push(batterRunner);

    // Assign fielders
    this.controlledFielderId = assignFielderRoles(
      this.fielders,
      this.prediction,
      this.ball,
    );
    this.camX = 0;
    this.camY = 85;
    this.phase = 'HIT_STOP';
    this.phaseTimer = 0;
    this.playWatchdog = 0;
    this.settleTimer = 0;
    this.emitHud();
  }

  private resolveUncaughtOrTakenPitch(): void {
    this.sound.playMittPop();
    const inZoneX = Math.abs(this.ball.pos.x) <= WORLD.STRIKE_ZONE_HALF_W + 0.12;
    const inZoneZ =
      this.ball.pos.z >= WORLD.STRIKE_ZONE_BOTTOM - 0.1 &&
      this.ball.pos.z <= WORLD.STRIKE_ZONE_TOP + 0.1;
    const isStrike = this.batterAnim.swinging || (inZoneX && inZoneZ);

    // Record last-pitch location dot for 2.2s
    const zoneHeight = WORLD.STRIKE_ZONE_TOP - WORLD.STRIKE_ZONE_BOTTOM;
    this.lastPitchLoc = {
      zoneX: this.ball.pos.x / WORLD.STRIKE_ZONE_HALF_W,
      zoneZ: (this.ball.pos.z - WORLD.STRIKE_ZONE_BOTTOM) / zoneHeight,
      isStrike,
      timer: 2.2,
      maxTimer: 2.2,
    };

    // Resolve any stealing runners cleanly
    for (const r of this.runners) {
      if (r.stealing) {
        const safe = this.rng.next() < 0.68 + (this.currentBatter.speed - 75) * 0.004;
        if (safe) {
          r.baseFrom = r.baseTo;
          r.progress = 0;
          r.pos = { ...BASE_COORDS[r.baseFrom] };
          this.showCallout('STOLEN BASE!', undefined, '#5FAD56', 1.2);
          this.sound.playSafeCall();
        } else {
          r.out = true;
          this.outs++;
          this.showCallout('CAUGHT STEALING!', undefined, '#E05A47', 1.3);
          this.sound.playOutCall();
        }
        r.stealing = false;
        r.advancing = false;
      }
    }

    if (this.outs >= 3) {
      this.enterHalfInningOver();
      return;
    }

    if (isStrike) {
      this.strikes++;
      if (this.strikes >= 3) {
        this.outs++;
        this.balls = 0;
        this.strikes = 0;
        this.advanceBatterOrder();
        this.sound.playOutCall();
        this.showCallout('STRIKE OUT!', this.batterAnim.swinging ? 'SWINGING' : 'LOOKING', '#E05A47', 1.35);
        this.enterPlayResolve();
        return;
      } else {
        this.sound.playStrikeCall();
        this.showCallout(`STRIKE ${this.strikes}!`, this.batterAnim.timingFeedback || undefined, '#F2B632', 1.0);
        this.phase = 'PLAY_RESOLVE';
        this.phaseTimer = 0.45;
        this.emitHud();
        return;
      }
    } else {
      this.balls++;
      if (this.balls >= 4) {
        this.balls = 0;
        this.strikes = 0;
        this.awardWalk();
        this.advanceBatterOrder();
        this.sound.playSafeCall();
        this.showCallout('BALL FOUR', 'TAKE YOUR BASE', '#4D9DE0', 1.35);
        this.enterPlayResolve();
        return;
      } else {
        this.sound.playBallCall();
        this.showCallout(`BALL ${this.balls}`, undefined, '#4D9DE0', 0.9);
        this.phase = 'PLAY_RESOLVE';
        this.phaseTimer = 0.55;
        this.emitHud();
        return;
      }
    }
  }

  private awardWalk(): void {
    // Only advance forced runners
    const r1 = this.runners.find((r) => !r.out && !r.scored && r.baseFrom === 1);
    const r2 = this.runners.find((r) => !r.out && !r.scored && r.baseFrom === 2);
    const r3 = this.runners.find((r) => !r.out && !r.scored && r.baseFrom === 3);

    if (r1) {
      if (r2) {
        if (r3) {
          r3.scored = true;
          this.scoreRun();
        }
        r2.baseFrom = 3;
        r2.baseTo = 3;
        r2.pos = { ...BASE_COORDS[3] };
      }
      r1.baseFrom = 2;
      r1.baseTo = 2;
      r1.pos = { ...BASE_COORDS[2] };
    }

    this.runners.push({
      id: `walk-${this.elapsedTime}`,
      name: this.currentBatter.name,
      baseFrom: 1,
      baseTo: 1,
      progress: 0,
      pos: { ...BASE_COORDS[1] },
      speedFtS: 20 + (this.currentBatter.speed / 100) * 9,
      isForced: false,
      advancing: false,
      retreating: false,
      needsTagUp: false,
      out: false,
      scored: false,
      stealing: false,
      runCycle: 0,
    });
  }

  private updateBallInPlay(dt: number, actions: string[]): void {
    this.playWatchdog += dt;

    // 1. Handle user controls during live play
    if (this.playerIsBatting) {
      if (actions.includes('SELECT_RUNNER_1')) this.selectRunnerBase(1);
      if (actions.includes('SELECT_RUNNER_2')) this.selectRunnerBase(2);
      if (actions.includes('SELECT_RUNNER_3')) this.selectRunnerBase(3);

      if (actions.includes('ADVANCE_ALL')) {
        for (const r of this.runners) {
          if (r.out || r.scored) continue;
          if (this.selectedRunnerBase !== null && r.baseFrom !== this.selectedRunnerBase) continue;
          if (!r.advancing) {
            r.advancing = true;
            r.retreating = false;
            r.baseTo = nextBase(r.baseFrom);
          }
        }
      }
      if (actions.includes('RETREAT_ALL')) {
        for (const r of this.runners) {
          if (r.out || r.scored) continue;
          if (this.selectedRunnerBase !== null && r.baseFrom !== this.selectedRunnerBase) continue;
          if (r.progress > 0.02) {
            r.retreating = true;
            r.advancing = false;
          }
        }
      }
    } else {
      // Player is fielding
      if (actions.includes('SWITCH_FIELDER')) {
        this.switchToNextFielder();
      }

      const throwMap: Array<[string, BaseIndex]> = [
        ['THROW_1', 1],
        ['THROW_2', 2],
        ['THROW_3', 3],
        ['THROW_HOME', 0],
        ['THROW_RELAY', 2],
      ];
      for (const [act, base] of throwMap) {
        if (actions.includes(act)) {
          this.queuedThrowBase = base;
          this.emitHud();
        }
      }

      const controlled = this.fielders.find((f) => f.id === this.controlledFielderId);
      if (controlled && !this.autoFielding) {
        const axis = this.input.getMoveAxis();
        if (!controlled.diving) {
          const speed = controlled.speedFtS;
          // Screen Y is inverted vs world +Y (up = centerfield)
          controlled.pos.x += axis.dx * speed * dt;
          controlled.pos.y -= axis.dy * speed * dt;
          if (Math.hypot(axis.dx, axis.dy) > 0.1) {
            controlled.runCycle += dt * 10;
            controlled.facingLeft = axis.dx < 0;
          }
          if (actions.includes('DIVE') && !controlled.hasBall) {
            controlled.diving = true;
            controlled.diveTimer = 0.42;
            const len = Math.hypot(axis.dx, axis.dy) || 1;
            controlled.diveDir = {
              x: (axis.dx / len) * speed * 1.45,
              y: (-axis.dy / len) * speed * 1.45,
            };
            const sp = worldToScreen(controlled.pos.x, controlled.pos.y, this.camX, this.camY);
            this.particles.spawnDirtPuff(sp.sx, sp.sy, 6);
          }
        } else {
          controlled.pos.x += controlled.diveDir.x * dt;
          controlled.pos.y += controlled.diveDir.y * dt;
          controlled.diveTimer -= dt;
          if (controlled.diveTimer <= 0) {
            controlled.diving = false;
          }
        }
      }
    }

    // 2. Step 3D ball physics if airborne/rolling
    const ballHolder = this.fielders.find((f) => f.hasBall);
    if (!ballHolder && this.ball.active) {
      const ev = stepBall(this.ball, dt);

      if (ev.bouncedNow) {
        const sp = worldToScreen(this.ball.pos.x, this.ball.pos.y, this.camX, this.camY);
        this.particles.spawnDirtPuff(sp.sx, sp.sy, 4);

        // First bounce in foul territory -> immediate FOUL BALL
        if (this.ball.bounceCount === 1 && !this.ball.isThrown && isPointFoul(this.ball.pos.x, this.ball.pos.y)) {
          this.handleFoulBall();
          return;
        }
        // Once bounced fair, runners no longer need to tag up
        for (const r of this.runners) {
          r.needsTagUp = false;
        }
      }

      if (ev.homeRun) {
        this.handleHomeRun();
        return;
      }

      if (ev.groundRuleDouble) {
        this.handleGroundRuleDouble();
        return;
      }

      if (ev.hitWall) {
        this.triggerShake(2.5, 0.14);
        this.sound.playMittPop();
        this.prediction = predictLanding(this.ball);
      }

      // Check ball catch / pickup by fielders
      if (!this.ball.isThrown) {
        this.checkFielderBallCatch();
      } else {
        this.checkThrownBallArrival();
      }
    }

    // 3. Update AI fielders (all fielders if player is batting or autoFielding is on)
    const aiOut = updateFielderAI(
      this.fielders,
      this.controlledFielderId,
      this.playerIsBatting || this.autoFielding,
      this.ball,
      this.prediction,
      this.runners,
      dt,
    );

    // 4. Execute throws (Player queued throw OR CPU AI throw)
    const holder = this.fielders.find((f) => f.hasBall);
    if (holder) {
      const desiredBase = !this.playerIsBatting
        ? this.queuedThrowBase ?? (this.autoFielding ? aiOut.throwBase : null)
        : aiOut.throwBase;

      if (desiredBase !== null) {
        this.executeThrow(holder, desiredBase);
        this.queuedThrowBase = null;
      }
    }

    // 5. Update baserunners & check base touches / scoring
    this.updateRunnersInPlay(dt);

    // 6. Camera follow ball smoothly
    const targetCamX = clamp(this.ball.pos.x * 0.65, -170, 170);
    const targetCamY = clamp(this.ball.pos.y * 0.72 + 45, 70, 290);
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 5.5);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 5.5);

    // 7. Check dead-ball settle or 14s anti-softlock watchdog
    const activeRunners = this.runners.filter((r) => !r.out && !r.scored);
    const allStopped = activeRunners.every((r) => !r.advancing && !r.retreating);
    const ballInInfieldControl =
      Boolean(this.fielders.find((f) => f.hasBall)) &&
      Math.hypot(this.ball.pos.x, this.ball.pos.y) < 165;

    if ((ballInInfieldControl && allStopped) || this.playWatchdog > 13.5) {
      this.settleTimer += dt;
      if (this.settleTimer >= 0.6 || this.playWatchdog > 14) {
        if (this.playHadHit) {
          if (this.isTop) this.awayHits++;
          else this.homeHits++;
        }
        this.balls = 0;
        this.strikes = 0;
        this.advanceBatterOrder();
        this.enterPlayResolve();
      }
    } else {
      this.settleTimer = 0;
    }
  }

  private checkFielderBallCatch(): void {
    for (const f of this.fielders) {
      const reach = f.diving ? 8.5 : 5.5;
      const maxZ = f.diving ? 7.5 : 7.0;
      const dist = Math.hypot(f.pos.x - this.ball.pos.x, f.pos.y - this.ball.pos.y);
      if (dist <= reach && this.ball.pos.z <= maxZ && this.ball.pos.z >= -0.5) {
        f.hasBall = true;
        this.ball.pos.x = f.pos.x;
        this.ball.pos.y = f.pos.y;
        this.ball.pos.z = 3.5;
        this.ball.vel = { x: 0, y: 0, z: 0 };
        this.ball.active = false;
        this.sound.playMittPop();

        // Caught on the fly -> FLYOUT!
        if (!this.ball.bounced) {
          const batterRunner = this.runners.find((r) => r.baseFrom === 0 && !r.out);
          if (batterRunner) {
            batterRunner.out = true;
          }
          this.outs++;
          this.showCallout(
            f.diving ? 'DIVING CATCH!' : 'FLY OUT!',
            `${this.outs} OUT${this.outs > 1 ? 'S' : ''}`,
            '#E05A47',
            1.3,
          );
          this.sound.playOutCall();
          // Runners who left early must retreat/tag up
          for (const r of this.runners) {
            if (!r.out && !r.scored && r.progress > 0.05) {
              r.retreating = true;
              r.advancing = false;
            }
            r.isForced = false;
          }
          if (this.outs >= 3) {
            this.balls = 0;
            this.strikes = 0;
            this.advanceBatterOrder();
            this.enterHalfInningOver();
          }
        } else {
          // Ground ball fielded cleanly
          this.playHadHit = true;
        }
        this.emitHud();
        return;
      }
    }
  }

  private executeThrow(thrower: FielderEntity, toBase: BaseIndex): void {
    thrower.hasBall = false;
    thrower.throwAnimTimer = 0.25;
    this.ball = createThrowBall(thrower.pos, toBase, thrower.armFtS);
    this.sound.playSwingWhiff();
  }

  private checkThrownBallArrival(): void {
    if (this.ball.throwTargetBase === null) return;
    const base = this.ball.throwTargetBase;
    const baseCoord = BASE_COORDS[base];
    const dist = Math.hypot(this.ball.pos.x - baseCoord.x, this.ball.pos.y - baseCoord.y);

    if (dist <= 6.5) {
      // Nearest fielder covers & catches the throw
      let catcher = this.fielders[0];
      let bestD = Infinity;
      for (const f of this.fielders) {
        const d = Math.hypot(f.pos.x - baseCoord.x, f.pos.y - baseCoord.y);
        if (d < bestD) {
          bestD = d;
          catcher = f;
        }
      }
      catcher.pos.x = baseCoord.x;
      catcher.pos.y = baseCoord.y;
      catcher.hasBall = true;
      this.ball.pos = { x: baseCoord.x, y: baseCoord.y, z: 3.5 };
      this.ball.vel = { x: 0, y: 0, z: 0 };
      this.ball.active = false;
      this.ball.isThrown = false;
      this.ball.throwTargetBase = null;
      this.sound.playMittPop();

      // Check force out or tag out at this base
      for (const r of this.runners) {
        if (r.out || r.scored) continue;
        const goingHere = r.advancing && r.baseTo === base;
        const distRunner = Math.hypot(r.pos.x - baseCoord.x, r.pos.y - baseCoord.y);
        const isForceOut = goingHere && r.isForced && r.progress < 0.98;
        const isTagOut = goingHere && !r.isForced && distRunner < 16;

        if (isForceOut || isTagOut) {
          r.out = true;
          this.outs++;
          this.playHadHit = false;
          this.sound.playOutCall();

          // 3rd-out force rule: negate any runs scored on this play!
          if (this.outs >= 3 && isForceOut && this.runsScoredThisPlay > 0) {
            this.revertRuns(this.runsScoredThisPlay);
            this.runsScoredThisPlay = 0;
          }

          this.showCallout(
            this.outs >= 2 ? 'OUT!' : 'OUT!',
            isForceOut ? `FORCE AT ${base === 0 ? 'HOME' : `${base}B`}` : 'TAGGED OUT',
            '#E05A47',
            1.2,
          );

          if (this.outs >= 3) {
            this.balls = 0;
            this.strikes = 0;
            this.advanceBatterOrder();
            this.enterHalfInningOver();
            return;
          }
          break;
        }
      }
      this.emitHud();
    }
  }

  private handleFoulBall(): void {
    this.sound.playStrikeCall();
    // 2-strike foul bunt = Strikeout!
    if (this.batterAnim.swingType === 'BUNT' && this.strikes >= 2) {
      this.outs++;
      this.balls = 0;
      this.strikes = 0;
      this.advanceBatterOrder();
      this.showCallout('FOUL BUNT OUT!', 'STRIKE THREE', '#E05A47', 1.35);
      this.sound.playOutCall();
      this.enterPlayResolve();
      return;
    }

    if (this.strikes < 2) {
      this.strikes++;
    }
    // Remove batter runner and return pre-existing runners to their original bases
    this.runners = this.runners.filter((r) => r.baseFrom !== 0);
    for (const r of this.runners) {
      r.baseTo = r.baseFrom;
      r.progress = 0;
      r.pos = { ...BASE_COORDS[r.baseFrom] };
      r.advancing = false;
      r.retreating = false;
    }
    this.showCallout('FOUL BALL!', `${this.balls}-${this.strikes}`, '#F2B632', 1.15);
    this.enterPlayResolve();
  }

  private handleHomeRun(): void {
    const runnersScoring = this.runners.filter((r) => !r.out && !r.scored).length;
    for (const r of this.runners) {
      if (!r.out && !r.scored) {
        r.scored = true;
        this.scoreRun();
      }
    }
    if (this.isTop) this.awayHits++;
    else this.homeHits++;

    this.runners = [];
    this.balls = 0;
    this.strikes = 0;
    this.advanceBatterOrder();

    const hrLabel =
      runnersScoring === 4
        ? 'GRAND SLAM!'
        : runnersScoring === 3
          ? '3-RUN HOME RUN!'
          : runnersScoring === 2
            ? '2-RUN HOME RUN!'
            : 'HOME RUN!';
    const distFt = Math.max(
      Math.round(Math.hypot(this.ball.pos.x, this.ball.pos.y)),
      this.lastHitProjectedFt,
    );
    const exitMph = this.lastHitExitMph || 104;
    this.showCallout(hrLabel, `${exitMph} MPH · ${distFt} FT`, '#FACC15', 2.5);
    this.triggerShake(4.5, 0.32);
    this.pendingFireworks = 5;
    this.particles.spawnFireworks(AT_BAT_W, AT_BAT_H);
    this.sound.playHomeRunFanfare();

    this.phase = 'PLAY_RESOLVE';
    this.phaseTimer = -0.8; // give extra celebration time
    this.emitHud();
  }

  private handleGroundRuleDouble(): void {
    if (this.isTop) this.awayHits++;
    else this.homeHits++;
    // Advance every runner 2 bases
    for (const r of this.runners) {
      if (r.out || r.scored) continue;
      if (r.baseFrom >= 2) {
        r.scored = true;
        this.scoreRun();
      } else {
        const dest = (r.baseFrom + 2) as BaseIndex;
        r.baseFrom = dest;
        r.baseTo = dest;
        r.progress = 0;
        r.pos = { ...BASE_COORDS[dest] };
        r.advancing = false;
      }
    }
    this.balls = 0;
    this.strikes = 0;
    this.advanceBatterOrder();
    this.sound.playCrowdCheer();
    this.showCallout('GROUND RULE DOUBLE!', 'AUTOMATIC 2 BASES', '#4D9DE0', 1.7);
    this.enterPlayResolve();
  }

  private advanceRunnersSimple(dt: number): void {
    for (const r of this.runners) {
      if (r.out || r.scored || !r.advancing) continue;
      const from = BASE_COORDS[r.baseFrom];
      const to = BASE_COORDS[r.baseTo];
      const step = (r.speedFtS * dt) / WORLD.BASE_DIST;
      r.progress = Math.min(1, r.progress + step);
      r.pos.x = from.x + (to.x - from.x) * r.progress;
      r.pos.y = from.y + (to.y - from.y) * r.progress;
      r.runCycle += dt * 11;
    }
  }

  private updateRunnersInPlay(dt: number): void {
    for (const r of this.runners) {
      if (r.out || r.scored) continue;
      if (!r.advancing && !r.retreating) continue;

      const from = BASE_COORDS[r.baseFrom];
      const to = BASE_COORDS[r.baseTo];
      const step = (r.speedFtS * dt) / WORLD.BASE_DIST;

      if (r.advancing) {
        r.progress += step;
        r.runCycle += dt * 12;
        if (r.progress >= 1) {
          r.progress = 0;
          r.baseFrom = r.baseTo;
          r.pos = { ...BASE_COORDS[r.baseFrom] };
          r.isForced = false;

          if (r.baseFrom === 0) {
            r.scored = true;
            r.advancing = false;
            this.scoreRun();
            this.runsScoredThisPlay++;
            this.sound.playSafeCall();
            this.sound.playCrowdCheer();
            this.showCallout('RUN SCORES!', undefined, '#5FAD56', 1.1);
            // Check walk-off win immediately!
            if (this.checkWalkOff()) return;
          } else {
            // Auto-continue to next base if ball is still deep in outfield
            const ballDeep = Math.hypot(this.ball.pos.x, this.ball.pos.y) > 175 && !this.fielders.some((f) => f.hasBall);
            if (ballDeep && r.baseFrom < 3) {
              r.baseTo = nextBase(r.baseFrom);
            } else {
              r.advancing = false;
              r.baseTo = r.baseFrom;
            }
          }
        } else {
          r.pos.x = from.x + (to.x - from.x) * r.progress;
          r.pos.y = from.y + (to.y - from.y) * r.progress;
        }
      } else if (r.retreating) {
        r.progress -= step;
        r.runCycle += dt * 12;
        if (r.progress <= 0) {
          r.progress = 0;
          r.retreating = false;
          r.baseTo = r.baseFrom;
          r.pos = { ...BASE_COORDS[r.baseFrom] };
        } else {
          r.pos.x = from.x + (to.x - from.x) * r.progress;
          r.pos.y = from.y + (to.y - from.y) * r.progress;
        }
      }
    }
  }

  private scoreRun(): void {
    this.ensureInningScoreSlot();
    const slot = this.inningScores[this.inning - 1];
    if (this.isTop) {
      this.awayScore++;
      slot.away = (slot.away ?? 0) + 1;
    } else {
      this.homeScore++;
      slot.home = (slot.home ?? 0) + 1;
    }
    this.emitHud();
  }

  private revertRuns(count: number): void {
    const slot = this.inningScores[this.inning - 1];
    if (this.isTop) {
      this.awayScore = Math.max(0, this.awayScore - count);
      slot.away = Math.max(0, (slot.away ?? 0) - count);
    } else {
      this.homeScore = Math.max(0, this.homeScore - count);
      slot.home = Math.max(0, (slot.home ?? 0) - count);
    }
  }

  private checkWalkOff(): boolean {
    if (!this.isTop && this.inning >= this.config.totalInnings && this.homeScore > this.awayScore) {
      this.phase = 'GAME_OVER';
      this.winnerText = `WALK-OFF WIN! ${this.homeTeam.palette.name} ${this.homeScore} - ${this.awayScore}`;
      this.showCallout('WALK-OFF WIN!', `${this.homeTeam.palette.name} VICTORY!`, '#F2B632', 4);
      this.pendingFireworks = 6;
      this.sound.playHomeRunFanfare();
      this.emitHud();
      return true;
    }
    return false;
  }

  private enterPlayResolve(): void {
    if (this.checkWalkOff()) return;
    if (this.outs >= 3) {
      this.enterHalfInningOver();
      return;
    }
    this.phase = 'PLAY_RESOLVE';
    this.phaseTimer = 0;
    this.emitHud();
  }

  private finishPlayResolve(): void {
    if (this.outs >= 3) {
      this.enterHalfInningOver();
      return;
    }
    this.preparePrePitch();
  }

  private enterHalfInningOver(): void {
    // Check if Home already leads after Top of final/extra inning
    if (this.isTop && this.inning >= this.config.totalInnings && this.homeScore > this.awayScore) {
      this.phase = 'GAME_OVER';
      this.winnerText = `${this.homeTeam.palette.name} WINS ${this.homeScore} - ${this.awayScore}!`;
      this.showCallout('BALLGAME!', this.winnerText, '#F2B632', 4);
      this.sound.playHomeRunFanfare();
      this.emitHud();
      return;
    }

    // Check end of bottom of final/extra inning
    if (!this.isTop && this.inning >= this.config.totalInnings && this.homeScore !== this.awayScore) {
      const winner =
        this.homeScore > this.awayScore
          ? this.homeTeam.palette.name
          : this.awayTeam.palette.name;
      this.phase = 'GAME_OVER';
      this.winnerText = `${winner} WINS ${Math.max(this.homeScore, this.awayScore)} - ${Math.min(this.homeScore, this.awayScore)}!`;
      this.showCallout('FINAL!', this.winnerText, '#F2B632', 4);
      this.sound.playOrganCharge();
      this.emitHud();
      return;
    }

    this.phase = 'HALF_INNING_OVER';
    this.phaseTimer = 0;
    this.showCallout('SIDE RETIRED', 'SWITCHING SIDES', '#4D9DE0', 1.7);
    this.sound.playOrganCharge();
    this.emitHud();
  }

  private advanceHalfInning(): void {
    if (this.isTop) {
      this.isTop = false;
    } else {
      this.isTop = true;
      this.inning++;
    }
    this.startHalfInning();
  }

  private switchToNextFielder(): void {
    const sorted = [...this.fielders].sort(
      (a, b) =>
        Math.hypot(a.pos.x - this.ball.pos.x, a.pos.y - this.ball.pos.y) -
        Math.hypot(b.pos.x - this.ball.pos.x, b.pos.y - this.ball.pos.y),
    );
    const curIdx = sorted.findIndex((f) => f.id === this.controlledFielderId);
    const next = sorted[(curIdx + 1) % Math.min(4, sorted.length)];
    if (next) {
      this.controlledFielderId = next.id;
    }
  }

  private render(): void {
    const shake =
      this.shakeTimer > 0
        ? {
            x: Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity),
            y: Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity),
          }
        : undefined;

    const showFieldView =
      this.phase === 'BALL_IN_PLAY' ||
      (this.phase === 'PLAY_RESOLVE' && this.prediction !== null);

    if (showFieldView) {
      this.fieldRenderer.render(this.ctx, {
        ball: this.ball,
        prediction: this.prediction,
        fielders: this.fielders,
        runners: this.runners,
        battingTeam: this.battingTeam.palette,
        fieldingTeam: this.fieldingTeam.palette,
        controlledFielderId: this.playerIsBatting ? null : this.controlledFielderId,
        camX: this.camX,
        camY: this.camY,
        callout: this.callout,
        time: this.elapsedTime,
        screenShake: shake,
        particles: this.particles,
      });
    } else {
      this.atBatRenderer.render(this.ctx, {
        ball: this.ball,
        batter: this.currentBatter,
        battingTeam: this.battingTeam.palette,
        fieldingTeam: this.fieldingTeam.palette,
        batterAnim: this.batterAnim,
        pitcherAnim: this.activePitcherAnim,
        pitchMeter: this.pitchMeter,
        playerIsBatting: this.playerIsBatting,
        swingMode: this.swingMode,
        aimX: this.aimX,
        aimZ: this.aimZ,
        selectedPitch: this.selectedPitch,
        inning: this.inning,
        isTop: this.isTop,
        awayScore: this.awayScore,
        homeScore: this.homeScore,
        awayAbbr: this.awayTeam.palette.abbr,
        homeAbbr: this.homeTeam.palette.abbr,
        balls: this.balls,
        strikes: this.strikes,
        outs: this.outs,
        runners: this.runners,
        callout: this.callout,
        lastPitchLoc: this.lastPitchLoc,
        time: this.elapsedTime,
        screenShake: shake,
        hitFlash: this.hitFlash,
        particles: this.particles,
      });
    }
  }

  private emitHud(): void {
    const bases: [boolean, boolean, boolean] = [
      this.runners.some((r) => !r.out && !r.scored && r.baseFrom === 1),
      this.runners.some((r) => !r.out && !r.scored && r.baseFrom === 2),
      this.runners.some((r) => !r.out && !r.scored && r.baseFrom === 3),
    ];

    this.onHudUpdate({
      phase: this.phase,
      inning: this.inning,
      isTop: this.isTop,
      totalInnings: this.config.totalInnings,
      awayScore: this.awayScore,
      homeScore: this.homeScore,
      awayHits: this.awayHits,
      homeHits: this.homeHits,
      awayErrors: this.awayErrors,
      homeErrors: this.homeErrors,
      inningScores: this.inningScores.map((s) => ({ ...s })),
      balls: this.balls,
      strikes: this.strikes,
      outs: this.outs,
      bases,
      playerIsBatting: this.playerIsBatting,
      awayTeam: this.awayTeam.palette,
      homeTeam: this.homeTeam.palette,
      currentBatter: this.currentBatter,
      pitcherStamina: this.activePitcherAnim.stamina,
      selectedPitch: this.selectedPitch,
      swingMode: this.swingMode,
      lastPitchText: this.lastPitchText,
      callout: this.callout ? { ...this.callout } : null,
      muted: this.sound.muted,
      winnerText: this.winnerText,
      stealArmed: this.stealArmed,
      selectedRunnerBase: this.selectedRunnerBase,
      queuedThrowBase: this.queuedThrowBase,
      autoFielding: this.autoFielding,
      difficulty: this.config.difficulty,
    });
  }
}
