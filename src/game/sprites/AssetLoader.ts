export interface BaseballAssets {
  loaded: boolean;
  stadiumAtBat: HTMLImageElement;
  stadiumField: HTMLImageElement;
  batter: HTMLImageElement[];
  pitcher: HTMLImageElement[];
  catcher: HTMLImageElement;
  umpire: HTMLImageElement;
  fielder: HTMLImageElement[];
  fielderRed: HTMLImageElement[];
  fielderGreen: HTMLImageElement[];
}

function loadImg(src: string, onDone: () => void): HTMLImageElement {
  const img = new Image();
  img.onload = onDone;
  img.onerror = onDone;
  img.src = src;
  return img;
}

export function createBaseballAssets(onReady?: () => void): BaseballAssets {
  let remaining = 24;
  const assets: BaseballAssets = {
    loaded: false,
    stadiumAtBat: null as unknown as HTMLImageElement,
    stadiumField: null as unknown as HTMLImageElement,
    batter: [],
    pitcher: [],
    catcher: null as unknown as HTMLImageElement,
    umpire: null as unknown as HTMLImageElement,
    fielder: [],
    fielderRed: [],
    fielderGreen: [],
  };

  const tick = () => {
    remaining--;
    if (remaining <= 0) {
      assets.loaded = true;
      onReady?.();
    }
  };

  assets.stadiumAtBat = loadImg('./assets/stadium-atbat.png', tick);
  assets.stadiumField = loadImg('./assets/stadium-field.png', tick);
  assets.batter = [
    loadImg('./assets/batter-0.png', tick),
    loadImg('./assets/batter-1.png', tick),
    loadImg('./assets/batter-2.png', tick),
    loadImg('./assets/batter-3.png', tick),
  ];
  assets.pitcher = [
    loadImg('./assets/pitcher-0.png', tick),
    loadImg('./assets/pitcher-1.png', tick),
    loadImg('./assets/pitcher-2.png', tick),
    loadImg('./assets/pitcher-3.png', tick),
  ];
  assets.catcher = loadImg('./assets/catcher.png', tick);
  assets.umpire = loadImg('./assets/umpire.png', tick);
  assets.fielder = [
    loadImg('./assets/fielder-0.png', tick),
    loadImg('./assets/fielder-1.png', tick),
    loadImg('./assets/fielder-2.png', tick),
    loadImg('./assets/fielder-3.png', tick),
  ];
  assets.fielderRed = [
    loadImg('./assets/fielder-red-0.png', tick),
    loadImg('./assets/fielder-red-1.png', tick),
    loadImg('./assets/fielder-red-2.png', tick),
    loadImg('./assets/fielder-red-3.png', tick),
  ];
  assets.fielderGreen = [
    loadImg('./assets/fielder-green-0.png', tick),
    loadImg('./assets/fielder-green-1.png', tick),
    loadImg('./assets/fielder-green-2.png', tick),
    loadImg('./assets/fielder-green-3.png', tick),
  ];

  return assets;
}

export function getTeamFielderFrames(
  assets: BaseballAssets,
  teamId: string,
): HTMLImageElement[] {
  if (teamId === 'crimson-sox') return assets.fielderRed;
  if (teamId === 'jade-dragons') return assets.fielderGreen;
  return assets.fielder;
}

export function drawImgAnchored(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  anchorX: number,
  anchorY: number,
  scale = 1,
  flipX = false,
): void {
  if (!img || !img.complete || img.naturalWidth === 0) return;
  const dw = Math.round(img.naturalWidth * scale);
  const dh = Math.round(img.naturalHeight * scale);
  const dx = Math.round(anchorX - dw / 2);
  const dy = Math.round(anchorY - dh);

  ctx.imageSmoothingEnabled = false;
  if (flipX) {
    ctx.save();
    ctx.translate(Math.round(anchorX), 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, Math.round(-dw / 2), dy, dw, dh);
    ctx.restore();
  } else {
    ctx.drawImage(img, dx, dy, dw, dh);
  }
}
