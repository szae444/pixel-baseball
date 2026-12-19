export type GamePhase =
  | 'TITLE'
  | 'PRE_PITCH'
  | 'PITCH_METER'
  | 'PITCH_WINDUP'
  | 'PITCH_FLIGHT'
  | 'HIT_STOP'
  | 'BALL_IN_PLAY'
  | 'PLAY_RESOLVE'
  | 'HALF_INNING_OVER'
  | 'GAME_OVER';

export type PitchType = '4F' | 'CB' | 'SL' | 'CH';
export type SwingType = 'NORMAL' | 'POWER' | 'BUNT';
export type SwingMode = 'CONTACT' | 'POWER' | 'BUNT';
export type BaseIndex = 0 | 1 | 2 | 3; // 0=Home, 1=1B, 2=2B, 3=3B
export type FieldPosition =
  | 'P'
  | 'C'
  | '1B'
  | '2B'
  | '3B'
  | 'SS'
  | 'LF'
  | 'CF'
  | 'RF';

export interface TeamPalette {
  id: string;
  name: string;
  abbr: string;
  jersey: string;
  jerseyShade: string;
  accent: string;
  pants: string;
  pantsShade: string;
  cap: string;
}

export interface PlayerStats {
  name: string;
  pos: FieldPosition;
  bats: 'R' | 'L';
  contact: number; // 1..100
  power: number;   // 1..100
  speed: number;   // 1..100
  arm: number;     // 1..100
  fielding: number;// 1..100
}

export interface TeamConfig {
  palette: TeamPalette;
  lineup: PlayerStats[];
  pitcherVelocityMph: number; // e.g. 94..99
  pitcherControl: number;     // 1..100
}

export interface Vec3 {
  x: number; // feet; +x = right field side, -x = left field side
  y: number; // feet; 0 = home plate, +y = dead center field
  z: number; // feet; height above turf
}

export interface BallState {
  pos: Vec3;
  vel: Vec3;          // ft/s
  spin: Vec3;         // rad/s (Magnus spin vector)
  active: boolean;
  isPitch: boolean;
  isThrown: boolean;
  bounced: boolean;
  bounceCount: number;
  caught: boolean;
  isHomeRun: boolean;
  isFoul: boolean;
  isGroundRuleDouble: boolean;
  trail: Vec3[];
  throwTargetBase: BaseIndex | null;
  pitchType: PitchType;
  pitchMph: number;
  pitchProgress: number; // 0 at mound -> 1 at plate
  targetZoneX: number;   // -1..1 strike zone normalized
  targetZoneZ: number;   // 0..1 strike zone normalized (0=bottom, 1=top)
}

export interface BallPrediction {
  landX: number;
  landY: number;
  timeToLand: number;
  apexZ: number;
  isHomeRun: boolean;
  isFoul: boolean;
  samples: Array<{ t: number; x: number; y: number; z: number }>;
}

export interface FielderEntity {
  id: FieldPosition;
  pos: { x: number; y: number };
  homePos: { x: number; y: number };
  vel: { x: number; y: number };
  speedFtS: number;
  armFtS: number;
  hasBall: boolean;
  diving: boolean;
  diveTimer: number;
  diveDir: { x: number; y: number };
  throwAnimTimer: number;
  runCycle: number;
  facingLeft: boolean;
  role: 'PURSUIT' | 'BACKUP' | 'COVER' | 'IDLE';
  coverTarget: { x: number; y: number } | null;
}

export interface RunnerEntity {
  id: string;
  name: string;
  baseFrom: BaseIndex; // last safely touched base (0 for batter)
  baseTo: BaseIndex;   // destination base (1,2,3, or 0 for home)
  progress: number;    // 0..1 between baseFrom and baseTo
  pos: { x: number; y: number };
  speedFtS: number;
  isForced: boolean;
  advancing: boolean;
  retreating: boolean;
  needsTagUp: boolean;
  out: boolean;
  scored: boolean;
  stealing: boolean;
  runCycle: number;
}

export interface PitchMeterState {
  active: boolean;
  stage: 'POWER' | 'ACCURACY' | 'DONE';
  powerValue: number;    // 0..1
  accuracyValue: number; // -1..1 (0 = dead center sweet spot)
  isPowerPitch: boolean;
  direction: 1 | -1;
}

export interface BatterAnimState {
  swinging: boolean;
  swingType: SwingType;
  swingTimer: number;
  swingProgress: number; // 0..1
  hasCheckedContact: boolean;
  buntActive: boolean;
  timingFeedback: string; // EARLY / PERFECT / LATE / MISS
}

export interface PitcherAnimState {
  phase: 'IDLE' | 'WINDUP' | 'RELEASE' | 'FOLLOW';
  timer: number;
  stamina: number; // 0..100
  pitchCount: number;
  lastPitchTypes: PitchType[];
}

export interface CalloutBanner {
  text: string;
  subtext?: string;
  color: string;
  timer: number;
  maxTimer: number;
}

export interface InningScore {
  away: number | null;
  home: number | null;
}

export interface GameConfig {
  totalInnings: 3 | 9;
  playerTeamIndex: number;
  cpuTeamIndex: number;
  difficulty: 'ARCADE' | 'PRO';
}

export interface HudSnapshot {
  phase: GamePhase;
  inning: number;
  isTop: boolean;
  totalInnings: number;
  awayScore: number;
  homeScore: number;
  awayHits: number;
  homeHits: number;
  awayErrors: number;
  homeErrors: number;
  inningScores: InningScore[];
  balls: number;
  strikes: number;
  outs: number;
  bases: [boolean, boolean, boolean]; // 1B, 2B, 3B
  playerIsBatting: boolean;
  awayTeam: TeamPalette;
  homeTeam: TeamPalette;
  currentBatter: PlayerStats;
  pitcherStamina: number;
  selectedPitch: PitchType;
  swingMode: SwingMode;
  lastPitchText: string;
  callout: CalloutBanner | null;
  muted: boolean;
  winnerText: string | null;
  stealArmed: boolean;
  selectedRunnerBase: BaseIndex | null;
  queuedThrowBase: BaseIndex | null;
  autoFielding: boolean;
  difficulty: 'ARCADE' | 'PRO';
}

export const WORLD = {
  BASE_DIST: 90,
  BASE_DIAG: 90 / Math.SQRT2,      // 63.6396 ft
  SECOND_Y: 90 * Math.SQRT2,       // 127.2792 ft
  MOUND_Y: 60.5,
  MOUND_Z: 5.5,
  STRIKE_ZONE_HALF_W: 0.85,        // feet (17in plate + ball radius)
  STRIKE_ZONE_BOTTOM: 1.6,         // feet
  STRIKE_ZONE_TOP: 3.55,           // feet
  FENCE_CORNER: 328,               // LF/RF foul pole distance (ft)
  FENCE_CENTER: 400,               // Dead center wall (ft)
  FENCE_HEIGHT: 10,                // ft
  GRAVITY: 32.174,                 // ft/s^2
  DT: 1 / 60,
} as const;

export const BASE_COORDS: Record<BaseIndex, { x: number; y: number }> = {
  0: { x: 0, y: 0 },
  1: { x: WORLD.BASE_DIAG, y: WORLD.BASE_DIAG },
  2: { x: 0, y: WORLD.SECOND_Y },
  3: { x: -WORLD.BASE_DIAG, y: WORLD.BASE_DIAG },
};

export const TEAMS: TeamConfig[] = [
  {
    palette: {
      id: 'metro-stars',
      name: 'METRO STARS',
      abbr: 'MTR',
      jersey: '#F2EFE4',
      jerseyShade: '#CFCBB8',
      accent: '#F2B632',
      pants: '#F2EFE4',
      pantsShade: '#C8C4B4',
      cap: '#1F3B73',
    },
    pitcherVelocityMph: 97,
    pitcherControl: 84,
    lineup: [
      { name: 'K. VERA', pos: 'CF', bats: 'L', contact: 86, power: 70, speed: 92, arm: 82, fielding: 88 },
      { name: 'R. SANTOS', pos: 'SS', bats: 'R', contact: 84, power: 74, speed: 88, arm: 86, fielding: 90 },
      { name: 'M. CRUZ', pos: 'RF', bats: 'L', contact: 82, power: 92, speed: 78, arm: 90, fielding: 82 },
      { name: 'D. REYES', pos: '1B', bats: 'R', contact: 78, power: 95, speed: 62, arm: 76, fielding: 78 },
      { name: 'T. TANAKA', pos: '3B', bats: 'R', contact: 80, power: 84, speed: 74, arm: 88, fielding: 84 },
      { name: 'J. DELGADO', pos: 'LF', bats: 'L', contact: 76, power: 82, speed: 80, arm: 78, fielding: 79 },
      { name: 'C. RAMOS', pos: 'C', bats: 'R', contact: 74, power: 78, speed: 58, arm: 88, fielding: 86 },
      { name: 'A. LIM', pos: '2B', bats: 'L', contact: 82, power: 64, speed: 86, arm: 78, fielding: 88 },
      { name: 'L. NAVARRO', pos: 'P', bats: 'R', contact: 60, power: 58, speed: 68, arm: 94, fielding: 75 },
    ],
  },
  {
    palette: {
      id: 'crimson-sox',
      name: 'CRIMSON SOX',
      abbr: 'CRM',
      jersey: '#D8DCE3',
      jerseyShade: '#ADB4C0',
      accent: '#C92A2A',
      pants: '#D8DCE3',
      pantsShade: '#A9B0BC',
      cap: '#A61E1E',
    },
    pitcherVelocityMph: 96,
    pitcherControl: 82,
    lineup: [
      { name: 'B. MERCER', pos: 'LF', bats: 'R', contact: 84, power: 76, speed: 90, arm: 80, fielding: 84 },
      { name: 'H. SATO', pos: '2B', bats: 'L', contact: 88, power: 68, speed: 88, arm: 80, fielding: 90 },
      { name: 'V. ORTIZ', pos: '1B', bats: 'L', contact: 80, power: 96, speed: 60, arm: 75, fielding: 76 },
      { name: 'E. CARTER', pos: 'CF', bats: 'R', contact: 82, power: 88, speed: 86, arm: 88, fielding: 88 },
      { name: 'N. SILVA', pos: '3B', bats: 'R', contact: 78, power: 86, speed: 72, arm: 90, fielding: 82 },
      { name: 'G. MORALES', pos: 'RF', bats: 'R', contact: 76, power: 84, speed: 78, arm: 86, fielding: 80 },
      { name: 'S. PARK', pos: 'SS', bats: 'L', contact: 80, power: 70, speed: 86, arm: 86, fielding: 88 },
      { name: 'P. DIAZ', pos: 'C', bats: 'R', contact: 74, power: 76, speed: 56, arm: 86, fielding: 84 },
      { name: 'K. COLE', pos: 'P', bats: 'R', contact: 58, power: 56, speed: 66, arm: 92, fielding: 74 },
    ],
  },
  {
    palette: {
      id: 'jade-dragons',
      name: 'JADE DRAGONS',
      abbr: 'JAD',
      jersey: '#E8F4EC',
      jerseyShade: '#BBD6C4',
      accent: '#1E824C',
      pants: '#E8F4EC',
      pantsShade: '#B6CEBE',
      cap: '#145A32',
    },
    pitcherVelocityMph: 98,
    pitcherControl: 80,
    lineup: [
      { name: 'Y. CHEN', pos: 'SS', bats: 'L', contact: 88, power: 68, speed: 94, arm: 86, fielding: 92 },
      { name: 'M. AQUINO', pos: 'CF', bats: 'R', contact: 84, power: 78, speed: 90, arm: 84, fielding: 88 },
      { name: 'K. YAMADA', pos: 'RF', bats: 'L', contact: 84, power: 90, speed: 80, arm: 90, fielding: 84 },
      { name: 'J. TORRES', pos: '1B', bats: 'R', contact: 76, power: 94, speed: 64, arm: 76, fielding: 78 },
      { name: 'R. MENDOZA', pos: '3B', bats: 'R', contact: 80, power: 84, speed: 74, arm: 88, fielding: 84 },
      { name: 'D. KIM', pos: 'LF', bats: 'L', contact: 80, power: 80, speed: 82, arm: 80, fielding: 82 },
      { name: 'F. GOMEZ', pos: 'C', bats: 'R', contact: 76, power: 76, speed: 60, arm: 88, fielding: 86 },
      { name: 'L. TRAN', pos: '2B', bats: 'R', contact: 82, power: 66, speed: 86, arm: 80, fielding: 88 },
      { name: 'T. LIN', pos: 'P', bats: 'R', contact: 60, power: 58, speed: 68, arm: 96, fielding: 76 },
    ],
  },
];
