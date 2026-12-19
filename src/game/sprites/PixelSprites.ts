import type { TeamPalette } from '../types';

export type SpriteId = 'BATTER' | 'PITCHER' | 'CATCHER' | 'UMPIRE' | 'FIELDER';

export const SPRITE_FRAMES: Record<SpriteId, readonly string[]> = {
  BATTER: ['idle', 'load', 'swing', 'follow'],
  PITCHER: ['set', 'windup', 'release', 'follow'],
  CATCHER: ['crouch', 'pop'],
  UMPIRE: ['watch', 'call'],
  FIELDER: ['idle', 'run1', 'run2', 'dive'],
};

// Semantic palette keys:
// '.' transparent
// 'k' dark outline #14141C
// 's'/'S' skin / skin shade
// 'p'/'P' jersey / jersey shade
// 'a' team accent
// 'c' team cap
// 'w'/'W' pants / pants shade
// 'b'/'B' wood bat / bat highlight
// 'g'/'G' leather glove / glove shade
// 'u'/'U' umpire charcoal / umpire light
// 'd' dark cleats / belt / gear
// 'y'/'Y' bright white-yellow bat smear / gold smear

const FIXED_COLORS: Record<string, string> = {
  k: '#14141C',
  s: '#F4C39A',
  S: '#D19369',
  b: '#D49A5C',
  B: '#F2CA8C',
  g: '#8C562B',
  G: '#5E3618',
  u: '#2C303D',
  U: '#4A5166',
  d: '#232634',
  y: '#FFFBE0',
  Y: '#F7C948',
};

// 18x24 Right-Handed Batter (stands left of plate, faces right; flipX for LHB)
const BATTER_MATRICES: string[][] = [
  // Frame 0: idle (bat resting over left shoulder)
  [
    '....kbk...........',
    '...kBbk...........',
    '...kbk.kkkk.......',
    '..kBbk.kccckk.....',
    '..kbk..kccccck....',
    '..kbk..kssSsk.....',
    '...kbk.kssssk.....',
    '...kbk..kSSk......',
    '....kbkkapppk.....',
    '....kssppPppk.....',
    '....kSspppPak.....',
    '.....kkppPppk.....',
    '......kppPppk.....',
    '......kdddddk.....',
    '.....kwwWwwwk.....',
    '.....kwwkwwwk.....',
    '.....kwwkWwwk.....',
    '.....kWwkwwwk.....',
    '.....kaakaaak.....',
    '.....kaakaaak.....',
    '....kdddkdddk.....',
    '....kdddkdddk.....',
    '....kkkk.kkkk.....',
    '..................',
  ],
  // Frame 1: load (coiled back, front foot lifted slightly)
  [
    '..kbk.............',
    '..kBbk............',
    '.kBbk..kkkk.......',
    '.kbk..kccckk......',
    '.kbk..kccccck.....',
    '..kbk.kssSsk......',
    '..kbk.kssssk......',
    '...kbk.kSSk.......',
    '...ksskkapppk.....',
    '...kSspppPppk.....',
    '....kkpppPpak.....',
    '.....kpppPppk.....',
    '.....kpppPppk.....',
    '.....kdddddk......',
    '....kwwWwwwk......',
    '....kwwkwwwwk.....',
    '....kWwk.kwwk.....',
    '....kwwk..kaak....',
    '....kaak..kdddk...',
    '....kaak..kkkk....',
    '...kdddk..........',
    '...kdddk..........',
    '...kkkk...........',
    '..................',
  ],
  // Frame 2: swing (explosive drive through zone with bright pixel bat smear)
  [
    '..................',
    '..................',
    '......kkkk........',
    '.....kccckk.......',
    '.....kccccck......',
    '.....kssSsk.......',
    '.....kssssk.......',
    '......kSSk...yyyy.',
    '.....kapppk.yyYYYk',
    '....kppPppkssbBBbk',
    '....kppPppkSsbBBbk',
    '.....kppPppk.Yyyyk',
    '.....kppPppk......',
    '.....kdddddk......',
    '....kwwWwwwwk.....',
    '...kwwwk.kwwwk....',
    '...kWwk...kwwk....',
    '..kwwk.....kWwk...',
    '..kaak.....kaak...',
    '..kaak.....kaak...',
    '.kdddk.....kdddk..',
    '.kdddk.....kdddk..',
    '.kkkk.......kkkk..',
    '..................',
  ],
  // Frame 3: follow (bat wrapped over right shoulder, balanced finish)
  [
    '............kbk...',
    '...........kBbk...',
    '......kkkkkBbk....',
    '.....kccckkbk.....',
    '.....kccccck......',
    '.....kssSsk.......',
    '.....kssssk.......',
    '......kSSk........',
    '.....kapppkss.....',
    '....kppPpppSsk....',
    '....kppPppkkk.....',
    '.....kppPppk......',
    '.....kppPppk......',
    '.....kdddddk......',
    '....kwwWwwwk......',
    '....kwwkwwwk......',
    '...kWwk.kwwwk.....',
    '...kwwk..kWwk.....',
    '...kaak..kaak.....',
    '...kaak..kaak.....',
    '..kdddk..kdddk....',
    '..kdddk..kdddk....',
    '..kkkk....kkkk....',
    '..................',
  ],
];

// 14x20 Pitcher (on mound facing camera/catcher)
const PITCHER_MATRICES: string[][] = [
  // Frame 0: set (tall, glove tucked at chest)
  [
    '....kkkkkk....',
    '...kcccccck...',
    '...kccaccck...',
    '...kssssssk...',
    '...ksSssSsk...',
    '....kssssk....',
    '...kppPpppk...',
    '..kppgGggppk..',
    '..kppggggppk..',
    '..kPppggppPk..',
    '...kppPpppk...',
    '...kddddddk...',
    '...kwwWWwwk...',
    '...kwwkkwwk...',
    '...kWwkkwWk...',
    '...kaakkaak...',
    '...kaakkaak...',
    '..kdddkkdddk..',
    '..kkkkkkkkkk..',
    '..............',
  ],
  // Frame 1: windup (high leg kick, arms gathered)
  [
    '....kkkkkk....',
    '...kcccccck...',
    '...kccaccck...',
    '...kssssssk...',
    '...ksSssSsk...',
    '....kssssk....',
    '..kgkppPppk...',
    '..kggppPpppk..',
    '..kGgppPpppk..',
    '...kppPpppk...',
    '...kddddddk...',
    '...kwwWWwwwk..',
    '...kwwk.kwwk..',
    '...kWwk.kaak..',
    '...kaak.kddk..',
    '...kaak..kk...',
    '...kaak.......',
    '..kdddk.......',
    '..kkkkk.......',
    '..............',
  ],
  // Frame 2: release (arm whipping over top, striding down mound)
  [
    '.ksk..........',
    'ksSk.kkkkkk...',
    '.kskkcccccck..',
    '..kpkccaccck..',
    '..kpkssssssk..',
    '..kPksSssSsk..',
    '...kppPpppk...',
    '...kppPpppgk..',
    '...kppPppggk..',
    '....kppPppk...',
    '...kddddddk...',
    '..kwwwWWwwwk..',
    '..kwwk..kwwk..',
    '.kWwk....kWwk.',
    '.kaak....kaak.',
    '.kaak....kaak.',
    'kdddk....kdddk',
    'kkkkk....kkkkk',
    '..............',
    '..............',
  ],
  // Frame 3: follow (low athletic fielding crouch after release)
  [
    '..............',
    '..............',
    '....kkkkkk....',
    '...kcccccck...',
    '...kccaccck...',
    '...kssssssk...',
    '....kssssk....',
    '..kppPpppppk..',
    '.kppgGggppppk.',
    '.kppggggppPpk.',
    '..kppPpppppk..',
    '..kddddddddk..',
    '.kwwwk..kwwwk.',
    '.kWwk....kWwk.',
    '.kaak....kaak.',
    '.kaak....kaak.',
    'kdddk....kdddk',
    'kkkkk....kkkkk',
    '..............',
    '..............',
  ],
];

// 16x16 Catcher (behind home plate, back/3-4 view with gear & mitt)
const CATCHER_MATRICES: string[][] = [
  // Frame 0: crouch (ready target)
  [
    '.....kkkkkk.....',
    '....kcccccck....',
    '....kccddcck....',
    '....kddddddk....',
    '...kccaaaaack...',
    '..kppaaaaaaappk.',
    '.kggpaaaaaapPpk.',
    '.kGgpaaaaaapPpk.',
    '..kggpaaaapppk..',
    '...kppddddppk...',
    '..kwwwkkkkwwwk..',
    '..kWwk....kWwk..',
    '..kddk....kddk..',
    '.kdddk....kdddk.',
    '.kkkkk....kkkkk.',
    '................',
  ],
  // Frame 1: pop (snapping glove up to frame pitch)
  [
    '.kggk.kkkkkk....',
    '.kGgk.kccccck...',
    '..kggkkccddcck..',
    '...kppkddddddk..',
    '...kppaaaaack...',
    '...kpaaaaaaappk.',
    '...kpaaaaaapPpk.',
    '...kpaaaaaapPpk.',
    '...kppaaaapppk..',
    '...kppddddppk...',
    '..kwwwkkkkwwwk..',
    '..kWwk....kWwk..',
    '..kddk....kddk..',
    '.kdddk....kdddk.',
    '.kkkkk....kkkkk.',
    '................',
  ],
];

// 16x18 Umpire (behind catcher in charcoal uniform)
const UMPIRE_MATRICES: string[][] = [
  // Frame 0: watch (hands on knees)
  [
    '.....kkkkkk.....',
    '....kuuuuuuk....',
    '....kuUuuUuk....',
    '....kssssssk....',
    '....kddddddk....',
    '...kuuuuuuuuk...',
    '..kuuUUUUUUuuk..',
    '..kuuUUUUUUuuk..',
    '..kuuUUUUUUuuk..',
    '...kuuuuuuuuk...',
    '...kddddddddk...',
    '...kuuuukkuuk...',
    '...kuuk..kuuk...',
    '...kuuk..kuuk...',
    '...kuuk..kuuk...',
    '..kdddk..kdddk..',
    '..kkkkk..kkkkk..',
    '................',
  ],
  // Frame 1: call (right fist raised calling strike/out!)
  [
    '...........kssk.',
    '.....kkkkkkkssk.',
    '....kuuuuuukuk..',
    '....kuUuuUukuk..',
    '....ksssssskuk..',
    '....kddddddkuk..',
    '...kuuuuuuuuuk..',
    '..kuuUUUUUUuuk..',
    '..kuuUUUUUUuuk..',
    '...kuuuuuuuuk...',
    '...kddddddddk...',
    '...kuuuukkuuk...',
    '...kuuk..kuuk...',
    '...kuuk..kuuk...',
    '...kuuk..kuuk...',
    '..kdddk..kdddk..',
    '..kkkkk..kkkkk..',
    '................',
  ],
];

// 10x14 Fielder / Baserunner (crisp diamond view sprite)
const FIELDER_MATRICES: string[][] = [
  // Frame 0: idle
  [
    '...kkkk...',
    '..kcccck..',
    '..kssssk..',
    '...kssk...',
    '..kppppk..',
    '.kgpPpppk.',
    '.kGpPpppk.',
    '..kddddk..',
    '..kwwWwk..',
    '..kwkkwk..',
    '..kakkak..',
    '..kdkkdk..',
    '..kkkkkk..',
    '..........',
  ],
  // Frame 1: run1
  [
    '...kkkk...',
    '..kcccck..',
    '..kssssk..',
    '...kssk...',
    '.kkppppk..',
    'kggpPpppk.',
    '..kpPppk..',
    '..kddddk..',
    '.kwwwWwk..',
    '.kwk..kwk.',
    'kak....kak',
    'kdk....kdk',
    'kkk....kkk',
    '..........',
  ],
  // Frame 2: run2
  [
    '...kkkk...',
    '..kcccck..',
    '..kssssk..',
    '...kssk...',
    '..kppppkk.',
    '.kppPppggk',
    '..kpPppk..',
    '..kddddk..',
    '..kwwwwwk.',
    '..kwkkwk..',
    '..kakkak..',
    '.kdk..kdk.',
    '.kkk..kkk.',
    '..........',
  ],
  // Frame 3: dive (horizontal outstretched diving catch!)
  [
    '..........',
    '..........',
    '..........',
    '..........',
    '..........',
    '......kkk.',
    '.kkkkkccck',
    'kggpppSssk',
    'kGgpPppkk.',
    '.kdwWwwk..',
    '..kakkak..',
    '..kdkkdk..',
    '..kkkkkk..',
    '..........',
  ],
];

const SPRITE_DATA: Record<SpriteId, string[][]> = {
  BATTER: BATTER_MATRICES,
  PITCHER: PITCHER_MATRICES,
  CATCHER: CATCHER_MATRICES,
  UMPIRE: UMPIRE_MATRICES,
  FIELDER: FIELDER_MATRICES,
};

function resolveColor(key: string, palette: TeamPalette): string | null {
  if (key === '.') return null;
  switch (key) {
    case 'p':
      return palette.jersey;
    case 'P':
      return palette.jerseyShade;
    case 'a':
      return palette.accent;
    case 'c':
      return palette.cap;
    case 'w':
      return palette.pants;
    case 'W':
      return palette.pantsShade;
    default:
      return FIXED_COLORS[key] ?? null;
  }
}

function resolveFrameIndex(id: SpriteId, frame: number | string): number {
  const frames = SPRITE_DATA[id];
  if (typeof frame === 'number') {
    const idx = Math.floor(frame);
    return ((idx % frames.length) + frames.length) % frames.length;
  }
  const names = SPRITE_FRAMES[id];
  const found = names.indexOf(frame);
  return found >= 0 ? found : 0;
}

export function getSpriteDimensions(id: SpriteId): { width: number; height: number } {
  const matrix = SPRITE_DATA[id][0];
  return {
    width: matrix[0]?.length ?? 0,
    height: matrix.length,
  };
}

export class SpriteCache {
  private cache = new Map<string, HTMLCanvasElement>();

  private bake(
    id: SpriteId,
    palette: TeamPalette,
    frameIdx: number,
    flipX: boolean
  ): HTMLCanvasElement {
    const key = `${id}:${palette.id}:${frameIdx}:${flipX ? 1 : 0}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const matrix = SPRITE_DATA[id][frameIdx];
    const height = matrix.length;
    const width = matrix[0]?.length ?? 0;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      for (let row = 0; row < height; row++) {
        const line = matrix[row];
        for (let col = 0; col < line.length; col++) {
          const ch = line[col];
          const color = resolveColor(ch, palette);
          if (!color) continue;
          const drawX = flipX ? width - 1 - col : col;
          ctx.fillStyle = color;
          ctx.fillRect(drawX, row, 1, 1);
        }
      }
    }

    this.cache.set(key, canvas);
    return canvas;
  }

  /**
   * Draws a baked pixel-art sprite with bottom-center anchor at (x, y)
   * so y aligns cleanly with the player's cleats/ground plane.
   */
  public drawSprite(
    ctx: CanvasRenderingContext2D,
    id: SpriteId,
    palette: TeamPalette,
    frame: number | string,
    x: number,
    y: number,
    scale = 1,
    flipX = false
  ): void {
    const frameIdx = resolveFrameIndex(id, frame);
    const baked = this.bake(id, palette, frameIdx, flipX);
    const drawW = Math.round(baked.width * scale);
    const drawH = Math.round(baked.height * scale);
    const drawX = Math.round(x - drawW / 2);
    const drawY = Math.round(y - drawH);

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(baked, drawX, drawY, drawW, drawH);
  }

  public clear(): void {
    this.cache.clear();
  }
}
