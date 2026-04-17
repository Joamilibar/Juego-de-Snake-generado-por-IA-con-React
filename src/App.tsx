import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, MonitorPlay } from 'lucide-react';

const TRACKS = [
  {
    id: 1,
    title: "Neon Drive [AI_Gen]",
    artist: "CyberSynth",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
  },
  {
    id: 2,
    title: "Digital Horizon [AI_Gen]",
    artist: "NeuralNet Beats",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"
  },
  {
    id: 3,
    title: "Grid Runner [AI_Gen]",
    artist: "Algorithmic Waves",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3"
  }
];

const CELL_SIZE = 20;
const GRID_WIDTH = 25;
const GRID_HEIGHT = 20;

export default function App() {
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(0.3);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Snake Game State Refs (to avoid stale closures in requestAnimationFrame)
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const snakeRef = useRef([{ x: Math.floor(GRID_WIDTH / 2), y: Math.floor(GRID_HEIGHT / 2) }]);
  const dirRef = useRef({ x: 0, y: -1 });
  const nextDirRef = useRef({ x: 0, y: -1 });
  const foodRef = useRef({ x: 5, y: 5 });
  const gameStatusRef = useRef<'idle' | 'playing' | 'gameover'>('idle');
  const scoreRef = useRef(0);
  
  // UI State
  const [scoreUI, setScoreUI] = useState(0);
  const [statusUI, setStatusUI] = useState<'idle' | 'playing' | 'gameover'>('idle');

  // Music Player logic
  useEffect(() => {
    if (audioRef.current) {
      if (isPlayingMusic) {
        audioRef.current.play().catch(e => console.error(e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlayingMusic, trackIndex]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      audioRef.current.muted = isMuted;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlayingMusic) {
      interval = setInterval(() => {
        if (audioRef.current) {
          setProgress((audioRef.current.currentTime / (audioRef.current.duration || 1)) * 100);
        }
      }, 500);
    }
    return () => clearInterval(interval);
  }, [isPlayingMusic, trackIndex]);

  const toggleMusic = () => setIsPlayingMusic(!isPlayingMusic);
  const toggleMute = () => setIsMuted(!isMuted);
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setVolume(parseFloat(e.target.value));
    if (isMuted && parseFloat(e.target.value) > 0) setIsMuted(false);
  };
  const skipTrack = () => {
    setTrackIndex(prev => (prev + 1) % TRACKS.length);
    setProgress(0);
  };
  const currentTrack = TRACKS[trackIndex];

  // Game functions
  const spawnFood = (currentSnake: {x: number, y: number}[]) => {
    let newFood = { x: 0, y: 0 };
    let valid = false;
    while (!valid) {
      newFood = {
        x: Math.floor(Math.random() * GRID_WIDTH),
        y: Math.floor(Math.random() * GRID_HEIGHT)
      };
      valid = !currentSnake.some(s => s.x === newFood.x && s.y === newFood.y);
    }
    foodRef.current = newFood;
  };

  const startGame = () => {
    snakeRef.current = [{ x: Math.floor(GRID_WIDTH / 2), y: Math.floor(GRID_HEIGHT / 2) }];
    dirRef.current = { x: 0, y: -1 };
    nextDirRef.current = { x: 0, y: -1 };
    scoreRef.current = 0;
    setScoreUI(0);
    spawnFood(snakeRef.current);
    
    gameStatusRef.current = 'playing';
    setStatusUI('playing');
    
    // Auto-start music if not playing
    if (!isPlayingMusic) {
      setIsPlayingMusic(true);
    }
  };

  const gameOver = () => {
    gameStatusRef.current = 'gameover';
    setStatusUI('gameover');
  };

  const update = () => {
    if (gameStatusRef.current !== 'playing') return;

    dirRef.current = nextDirRef.current;
    const head = snakeRef.current[0];
    const newHead = {
      x: head.x + dirRef.current.x,
      y: head.y + dirRef.current.y
    };

    // Collision with walls
    if (newHead.x < 0 || newHead.x >= GRID_WIDTH || newHead.y < 0 || newHead.y >= GRID_HEIGHT) {
      return gameOver();
    }

    // Collision with self
    if (snakeRef.current.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
      return gameOver();
    }

    const newSnake = [newHead, ...snakeRef.current];

    // Food check
    if (newHead.x === foodRef.current.x && newHead.y === foodRef.current.y) {
      scoreRef.current += 10;
      setScoreUI(scoreRef.current);
      spawnFood(newSnake);
    } else {
      newSnake.pop();
    }

    snakeRef.current = newSnake;
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Create a fading trail effect for raw/dirty look
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const isGaming = gameStatusRef.current === 'playing';

    // Draw grid
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i < canvas.width; i += CELL_SIZE) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, canvas.height);
      ctx.stroke();
    }
    for (let j = 0; j < canvas.height; j += CELL_SIZE) {
      ctx.beginPath();
      ctx.moveTo(0, j);
      ctx.lineTo(canvas.width, j);
      ctx.stroke();
    }

    if (gameStatusRef.current !== 'idle') {
      // Draw Food - Glitch Magenta
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#ff00ff'; 
      ctx.fillStyle = '#ff00ff';
      ctx.fillRect(
        foodRef.current.x * CELL_SIZE + 2,
        foodRef.current.y * CELL_SIZE + 2,
        CELL_SIZE - 4,
        CELL_SIZE - 4
      );

      // Draw Snake - Glitch Cyan
      ctx.shadowColor = '#00ffff'; 
      ctx.fillStyle = '#00ffff';
      snakeRef.current.forEach((segment, index) => {
        ctx.shadowBlur = (index === 0 && isGaming) ? 20 : 5;
        ctx.fillRect(
          segment.x * CELL_SIZE + 1,
          segment.y * CELL_SIZE + 1,
          CELL_SIZE - 2,
          CELL_SIZE - 2
        );
      });
    }
    ctx.shadowBlur = 0; 
  };

  // Game Loop
  useEffect(() => {
    let lastTime = 0;
    let animationFrameId: number;
    const BASE_SPEED = 80;

    const loop = (time: number) => {
      animationFrameId = requestAnimationFrame(loop);
      
      const speed = Math.max(40, BASE_SPEED - Math.floor(scoreRef.current / 50) * 10);
      
      if (time - lastTime >= speed) {
        lastTime = time;
        update();
      }
      draw();
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      const currentDir = dirRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (currentDir.y === 0) nextDirRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (currentDir.y === 0) nextDirRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (currentDir.x === 0) nextDirRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (currentDir.x === 0) nextDirRef.current = { x: 1, y: 0 };
          break;
        case ' ':
          if (gameStatusRef.current !== 'playing') {
            startGame();
          } else {
            gameStatusRef.current = 'idle';
            setStatusUI('idle');
          }
          break;
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="w-full min-h-screen bg-bg text-text-main flex items-center justify-center font-mono overflow-hidden relative">
      <div className="scanline"></div>
      <div className="w-[960px] h-[700px] grid grid-cols-4 grid-rows-4 gap-4 p-4">
        
        {/* Player - SIGNAL_INTERCEPTOR */}
        <div className="col-[1] row-[1_/_span_2] card-glitch p-4 flex flex-col justify-between jagged-border">
          <div>
            <div className="uppercase text-[11px] tracking-[3px] text-glitch-cyan mb-2 chromatic-aberration">SIGNAL_INTERCEPTOR</div>
            <div className="w-full aspect-video bg-black border-2 border-glitch-magenta flex items-center justify-center relative group overflow-hidden">
               <div className="absolute inset-0 opacity-20 group-hover:opacity-40 bg-[url('https://picsum.photos/seed/static/200/200')] bg-cover mix-blend-screen"></div>
               <span className="text-3xl text-glitch-cyan drop-shadow-[0_0_10px_var(--color-glitch-cyan)] relative z-10 glitch-effect" data-text="∑">∑</span>
            </div>
            <div className="mt-2">
              <div className="text-lg font-bold truncate text-glitch-cyan glitch-effect" data-text={currentTrack.title.split(' [')[0]}>{currentTrack.title.split(' [')[0]}</div>
              <div className="text-[10px] text-glitch-magenta mt-0.5 uppercase tracking-widest">{currentTrack.artist}</div>
            </div>
          </div>
          
          <audio
            ref={audioRef}
            src={currentTrack.url}
            onEnded={skipTrack}
            loop={false}
          />

          <div className="flex justify-center items-center gap-3 my-1">
            <button
              onClick={() => {
                setTrackIndex(prev => (prev - 1 < 0 ? TRACKS.length - 1 : prev - 1));
                setProgress(0);
              }}
              className="w-8 h-8 border-2 border-glitch-cyan flex items-center justify-center text-glitch-cyan hover:bg-glitch-cyan hover:text-black transition-all"
            >
              <SkipBack className="w-4 h-4 fill-current" />
            </button>
            <button
              onClick={toggleMusic}
              className="w-10 h-10 bg-glitch-magenta flex items-center justify-center text-black hover:scale-105 hover:bg-glitch-cyan transition-all relative"
            >
              {isPlayingMusic ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-1" />}
            </button>
            <button
              onClick={skipTrack}
              className="w-8 h-8 border-2 border-glitch-cyan flex items-center justify-center text-glitch-cyan hover:bg-glitch-cyan hover:text-black transition-all"
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>
          </div>

          <div className="flex items-center gap-2 pt-2 border-t border-glitch-magenta/30">
            <button onClick={toggleMute} className="text-glitch-cyan hover:text-glitch-magenta transition-colors">
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="flex-1 h-1.5 bg-glitch-cyan/20 appearance-none cursor-crosshair accent-glitch-magenta"
            />
          </div>
        </div>

        {/* Instructions - INPUT_OPERATIONS */}
        <div className="col-[1] row-[3_/_span_2] card-glitch px-5 py-6 flex flex-col overflow-y-auto jagged-border">
          <div className="uppercase text-[12px] tracking-[4px] text-glitch-magenta mb-4 chromatic-aberration">INPUT_OPERATIONS</div>
          <ul className="text-sm space-y-4 text-text-dim flex-1 font-mono">
            <li className="flex items-start gap-3">
              <span className="text-glitch-cyan font-bold">[01]</span>
              <span>COORD_ADJUST: <kbd className="text-glitch-magenta border border-glitch-magenta px-1 mx-1">WASD</kbd> / <span className="text-glitch-cyan">ARROWS</span></span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-glitch-magenta font-bold">[02]</span>
              <span>HARVEST <span className="text-glitch-magenta">DATA_NODES</span> TO EXPAND.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-glitch-cyan font-bold">[03]</span>
              <span>AVOID_BOUNDARY_BREACH.</span>
            </li>
          </ul>
        </div>

        {/* Game Arena - Canvas */}
        <div 
          className="col-[2_/_span_2] row-[1_/_span_3] bg-black border-4 border-glitch-magenta p-5 relative flex flex-col items-center justify-center overflow-hidden screen-tear"
          style={{
            backgroundImage: "linear-gradient(rgba(0, 255, 255, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 255, 255, 0.1) 1px, transparent 1px)",
            backgroundSize: "20px 20px"
          }}
        >
          <div className="relative z-10 w-full h-full flex items-center justify-center overflow-hidden">
             <canvas
                ref={canvasRef}
                width={GRID_WIDTH * CELL_SIZE}
                height={GRID_HEIGHT * CELL_SIZE}
                className="block border-2 border-glitch-cyan shadow-[0_0_20px_var(--color-glitch-cyan)]"
              />
              
              {/* Overlay for Idle / Game Over */}
              {statusUI !== 'playing' && (
                <div className="absolute inset-0 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center text-center p-6 border-4 border-glitch-magenta scale-[0.9]">
                  <h2 className={`text-5xl font-black mb-6 uppercase tracking-widest glitch-effect ${statusUI === 'gameover' ? 'text-glitch-magenta' : 'text-glitch-cyan'}`} data-text={statusUI === 'gameover' ? 'CORE_BREACH' : 'VOID_INIT'}>
                    {statusUI === 'gameover' ? 'CORE_BREACH' : 'VOID_INIT'}
                  </h2>
                  
                  {statusUI === 'gameover' && (
                    <div className="mb-8">
                      <p className="text-glitch-cyan text-sm uppercase tracking-[4px] mb-2">NODES_RECOVERED</p>
                      <p className="text-6xl font-black text-glitch-magenta glitch-effect" data-text={scoreUI}>{scoreUI}</p>
                    </div>
                  )}

                  <button
                    onClick={startGame}
                    className="relative px-8 py-3 bg-glitch-cyan text-black hover:bg-glitch-magenta hover:text-white transition-all uppercase tracking-[4px] font-black text-lg border-b-4 border-r-4 border-black active:translate-x-1 active:translate-y-1"
                  >
                    {statusUI === 'gameover' ? 'REBOOT_PROCESS' : 'SYNAPSE_LINK'}
                  </button>
                  <p className="mt-6 text-sm text-glitch-cyan/50 uppercase tracking-[2px]">
                    [<span className="text-glitch-magenta font-bold">SPACE</span>] RE_INIT
                  </p>
                </div>
              )}
          </div>
          
          <div className="absolute bottom-5 left-0 right-0 text-center text-[12px] text-glitch-cyan/40 uppercase tracking-[4px] pointer-events-none chromatic-aberration">
                SCANNING_AREA_COORDINATES
          </div>
        </div>

        {/* Stats - BIT_TOTAL */}
        <div className="col-[4] row-[1] card-glitch border-2 border-glitch-cyan flex flex-col items-center justify-center jagged-border">
            <div className="text-7xl leading-tight text-glitch-magenta glitch-effect font-black" data-text={scoreUI.toString().padStart(4, '0')}>
              {scoreUI.toString().padStart(4, '0')}
            </div>
            <div className="text-[12px] uppercase text-glitch-cyan mt-1 tracking-[4px] chromatic-aberration">BIT_TOTAL</div>
        </div>

        {/* Playlist - TRACK_DECRYPTION */}
        <div className="col-[4] row-[2_/_span_3] card-glitch p-5 flex flex-col jagged-border">
          <div className="uppercase text-[12px] tracking-[4px] text-glitch-cyan mb-5 chromatic-aberration">TRACK_DECRYPTION</div>
          <div className="flex-1 overflow-y-auto pr-1">
            {TRACKS.map((track, i) => (
              <div 
                key={track.id} 
                className={`flex items-center py-4 border-b border-glitch-magenta/30 cursor-crosshair hover:bg-glitch-cyan/10 transition-all ${trackIndex === i ? 'text-glitch-cyan translate-x-1 border-glitch-cyan' : 'text-text-dim'}`}
                onClick={() => {
                  setTrackIndex(i);
                  setProgress(0);
                  if (!isPlayingMusic) setIsPlayingMusic(true);
                }}
              >
                <span className="text-[12px] mr-4 opacity-70 font-bold">[{ (i+1).toString().padStart(2, '0') }]</span>
                <span className="text-[15px] font-bold uppercase truncate flex-1 tracking-tighter">{track.title.split(' [')[0]}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Brand - SYSTEM_STATUS */}
        <div className="col-[2_/_span_2] row-[4] card-glitch border-2 border-glitch-magenta px-10 flex items-center justify-between jagged-border">
            <div className="text-3xl font-black tracking-[8px] uppercase text-glitch-cyan glitch-effect" data-text="VOID_OS">
              VOID_OS
            </div>
            <div className="font-mono text-sm text-glitch-magenta font-bold tracking-[2px]">
              V4.2.0 // SYSTEM_STABLE
            </div>
        </div>
      </div>
    </div>
  );
}
