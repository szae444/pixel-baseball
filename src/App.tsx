import { useEffect, useRef, useState } from 'react';
import { GameController } from './game/GameController';
import { TEAMS, type GameConfig, type HudSnapshot } from './game/types';
import { BroadcastHud } from './ui/BroadcastHud';
import { TouchControls } from './ui/TouchControls';
import { TitleScreen } from './ui/TitleScreen';
import { ControlsSheet } from './ui/ControlsSheet';
import { BoxScoreModal } from './ui/BoxScoreModal';

const DEFAULT_CONFIG: GameConfig = {
  totalInnings: 3,
  playerTeamIndex: 0,
  cpuTeamIndex: 1,
  difficulty: 'ARCADE',
};

const INITIAL_HUD: HudSnapshot = {
  phase: 'TITLE',
  inning: 1,
  isTop: true,
  totalInnings: 3,
  awayScore: 0,
  homeScore: 0,
  awayHits: 0,
  homeHits: 0,
  awayErrors: 0,
  homeErrors: 0,
  inningScores: [],
  balls: 0,
  strikes: 0,
  outs: 0,
  bases: [false, false, false],
  playerIsBatting: false,
  awayTeam: TEAMS[1].palette,
  homeTeam: TEAMS[0].palette,
  currentBatter: TEAMS[1].lineup[0],
  pitcherStamina: 100,
  selectedPitch: '4F',
  swingMode: 'CONTACT',
  lastPitchText: '',
  callout: null,
  muted: false,
  winnerText: null,
  stealArmed: false,
  selectedRunnerBase: null,
  queuedThrowBase: null,
  autoFielding: false,
  difficulty: 'ARCADE',
};

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<GameController | null>(null);

  const [config, setConfig] = useState<GameConfig>(DEFAULT_CONFIG);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [boxScoreOpen, setBoxScoreOpen] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctrl = new GameController(canvas, DEFAULT_CONFIG, (nextHud) => {
      setHud(nextHud);
      if (nextHud.phase === 'GAME_OVER') {
        setBoxScoreOpen(true);
      }
    });
    controllerRef.current = ctrl;
    ctrl.start();
    const autostart = new URLSearchParams(window.location.search).get('autostart');
    if (autostart === '1') {
      ctrl.startNewGame(DEFAULT_CONFIG);
    } else if (autostart === 'field') {
      ctrl.demoFieldSnapshot();
    }
    return () => {
      ctrl.destroy();
      controllerRef.current = null;
    };
  }, []);

  const handleStartGame = () => {
    setBoxScoreOpen(false);
    controllerRef.current?.startNewGame(config);
  };

  const handleReturnTitle = () => {
    setBoxScoreOpen(false);
    controllerRef.current?.returnToTitle();
  };

  const isPlaying = hud.phase !== 'TITLE';

  return (
    <div className="relative w-full h-[100dvh] bg-[#0B1020] overflow-hidden flex flex-col items-center justify-between sm:justify-center">
      {/* Crisp 16:9 Pixel Canvas Container */}
      <div
        className={`relative w-full flex items-center justify-center p-0 sm:p-2 ${
          isPlaying && showTouchControls
            ? 'flex-1 min-h-0 pt-14 sm:pt-0'
            : 'h-full'
        }`}
      >
        <canvas
          ref={canvasRef}
          width={960}
          height={540}
          className="pixel-canvas w-full max-w-full max-h-full aspect-video object-contain bg-[#11162C] shadow-[0_0_50px_rgba(0,0,0,0.75)]"
        />
      </div>

      {/* Broadcast TV HUD Overlay */}
      {isPlaying && (
        <BroadcastHud
          hud={hud}
          onToggleMute={() => controllerRef.current?.toggleMute()}
          onToggleAutoField={() => controllerRef.current?.toggleAutoFielding()}
          onOpenControls={() => setControlsOpen(true)}
          onOpenBoxScore={() => setBoxScoreOpen(true)}
          onSelectRunner={(base) => controllerRef.current?.selectRunnerBase(base)}
          showTouchControls={showTouchControls}
          onToggleTouchControls={() => setShowTouchControls((prev) => !prev)}
        />
      )}

      {/* Baseball 9 On-Screen Controls (Works on Mobile Touch + Desktop Mouse!) */}
      {isPlaying && controllerRef.current && (
        <TouchControls
          hud={hud}
          input={controllerRef.current.input}
          visible={showTouchControls}
          onSetSwingMode={(mode) => controllerRef.current?.setSwingMode(mode)}
          onSetPitch={(pitch) => controllerRef.current?.setSelectedPitch(pitch)}
          onDragAim={(dx, dy) => controllerRef.current?.adjustAimByDelta(dx, dy)}
        />
      )}

      {/* Title Screen */}
      {hud.phase === 'TITLE' && (
        <TitleScreen
          config={config}
          onChangeConfig={setConfig}
          onStartGame={handleStartGame}
          onOpenControls={() => setControlsOpen(true)}
        />
      )}

      {/* Modals */}
      <ControlsSheet
        open={controlsOpen}
        onClose={() => setControlsOpen(false)}
      />

      <BoxScoreModal
        open={boxScoreOpen}
        hud={hud}
        onClose={() => setBoxScoreOpen(false)}
        onPlayAgain={handleStartGame}
        onTitleScreen={handleReturnTitle}
      />
    </div>
  );
}

export default App;
