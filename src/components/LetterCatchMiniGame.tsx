import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  ArrowRight,
  Heart,
  Home,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  LETTER_CATCH_GOAL,
  LETTER_CATCH_MAX_HEARTS,
  type LetterGameState,
  extractFallingTokens,
  loadBestCatchScore,
  saveBestCatchScore,
} from '../utils/letterCatchLogic';
import { playGardenChime } from '../utils/gardenAudio';

interface LetterCatchMiniGameProps {
  requestedPath: string;
  soundEnabled: boolean;
  onToggleSound?: () => void;
  onGoHome?: () => void;
  onContinueStory?: () => void;
  onChapterComplete?: () => void;
}

interface ActiveFallingLetter {
  id: number;
  char: string;
  x: number; // percentage (10% to 90%)
  y: number; // percentage (0% to 100%)
  speed: number;
  rotation: number;
  spinSpeed: number;
  tint: string;
}

interface CatchSparkle {
  id: number;
  x: number;
  char: string;
}

const ENVELOPE_TINTS = ['#FFF9EC', '#FFF1CB', '#FDEAE2', '#EAF0E4'];

export const LetterCatchMiniGame: React.FC<LetterCatchMiniGameProps> = ({
  requestedPath,
  soundEnabled,
  onToggleSound,
  onGoHome,
  onContinueStory,
  onChapterComplete,
}) => {
  const [gameState, setGameState] = useState<LetterGameState>('TITLE_MENU');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(LETTER_CATCH_MAX_HEARTS);
  const [highScore, setHighScore] = useState(0);
  const [basketX, setBasketX] = useState(50);
  const [fallingLetters, setFallingLetters] = useState<ActiveFallingLetter[]>([]);
  const [catchSparkles, setCatchSparkles] = useState<CatchSparkle[]>([]);
  const [basketHopKey, setBasketHopKey] = useState(0);
  const [missWiggleKey, setMissWiggleKey] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const nextLetterIdRef = useRef(1);
  const nextSparkleIdRef = useRef(1);
  const lastSpawnTimeRef = useRef(0);
  const lastFrameTimeRef = useRef<number | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const availableCharsRef = useRef<string[]>([]);

  // Live refs so the 60fps animation loop never restarts when Mallow moves or scores
  const basketXRef = useRef(50);
  const scoreRef = useRef(0);
  const livesRef = useRef(LETTER_CATCH_MAX_HEARTS);
  const soundEnabledRef = useRef(soundEnabled);
  const onChapterCompleteRef = useRef(onChapterComplete);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    onChapterCompleteRef.current = onChapterComplete;
  }, [onChapterComplete]);

  useEffect(() => {
    availableCharsRef.current = extractFallingTokens(requestedPath);
    setHighScore(loadBestCatchScore());
  }, [requestedPath]);

  const moveBasket = useCallback((targetPercent: number) => {
    const clamped = Math.max(12, Math.min(88, targetPercent));
    basketXRef.current = clamped;
    setBasketX(clamped);
  }, []);

  const startGame = useCallback(() => {
    scoreRef.current = 0;
    livesRef.current = LETTER_CATCH_MAX_HEARTS;
    basketXRef.current = 50;
    nextLetterIdRef.current = 1;
    lastSpawnTimeRef.current = performance.now();
    lastFrameTimeRef.current = null;

    setScore(0);
    setLives(LETTER_CATCH_MAX_HEARTS);
    setBasketX(50);
    setFallingLetters([]);
    setCatchSparkles([]);
    setGameState('PLAYING');
    playGardenChime('toggle', soundEnabledRef.current);
  }, []);

  const togglePause = useCallback(() => {
    setGameState((prev) => {
      if (prev === 'PLAYING') return 'PAUSED';
      if (prev === 'PAUSED') {
        lastFrameTimeRef.current = null;
        return 'PLAYING';
      }
      return prev;
    });
  }, []);

  // Keyboard controls (Left/Right/A/D to steer, P/Escape to pause)
  useEffect(() => {
    if (gameState !== 'PLAYING' && gameState !== 'PAUSED') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (gameState !== 'PLAYING') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveBasket(basketXRef.current - 7.5);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveBasket(basketXRef.current + 7.5);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, moveBasket, togglePause]);

  // Pointer / touch tracking inside the meadow stage
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gameState !== 'PLAYING' || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relativeX = ((e.clientX - rect.left) / rect.width) * 100;
    moveBasket(relativeX);
  };

  // Smooth delta-time 60fps animation loop (only depends on gameState!)
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    let isRunning = true;
    lastFrameTimeRef.current = performance.now();

    const gameLoop = (timestamp: number) => {
      if (!isRunning) return;

      const prevFrame = lastFrameTimeRef.current ?? timestamp;
      const dtScale = Math.min(2.2, Math.max(0.5, (timestamp - prevFrame) / 16.67));
      lastFrameTimeRef.current = timestamp;

      // 1. Spawn a falling envelope letter roughly every 820ms
      let newlySpawned: ActiveFallingLetter | null = null;
      if (timestamp - lastSpawnTimeRef.current > 820) {
        lastSpawnTimeRef.current = timestamp;
        const tokens = availableCharsRef.current;
        const randomChar = tokens[Math.floor(Math.random() * tokens.length)] || '4';
        const randomTint = ENVELOPE_TINTS[Math.floor(Math.random() * ENVELOPE_TINTS.length)];

        newlySpawned = {
          id: nextLetterIdRef.current++,
          char: randomChar,
          x: 12 + Math.random() * 76,
          y: -4,
          speed: 0.56 + Math.random() * 0.34,
          rotation: (Math.random() - 0.5) * 28,
          spinSpeed: (Math.random() - 0.5) * 2.2,
          tint: randomTint,
        };
      }

      // 2. Advance letters and resolve catches/misses cleanly
      setFallingLetters((prev) => {
        const working = newlySpawned ? [...prev, newlySpawned] : prev;
        const nextLetters: ActiveFallingLetter[] = [];
        const caughtItems: Array<{ x: number; char: string }> = [];
        let missedThisTick = 0;

        for (const letter of working) {
          const nextY = letter.y + letter.speed * dtScale;
          const nextRot = letter.rotation + letter.spinSpeed * dtScale;

          if (nextY >= 74 && nextY <= 89 && Math.abs(letter.x - basketXRef.current) < 12.5) {
            caughtItems.push({ x: letter.x, char: letter.char });
            continue;
          }

          if (nextY > 98) {
            missedThisTick++;
            continue;
          }

          nextLetters.push({
            ...letter,
            y: nextY,
            rotation: nextRot,
          });
        }

        if (caughtItems.length > 0) {
          playGardenChime('catch', soundEnabledRef.current);
          setBasketHopKey((k) => k + 1);

          const newSparkles = caughtItems.map((item) => ({
            id: nextSparkleIdRef.current++,
            x: item.x,
            char: item.char,
          }));
          setCatchSparkles((sp) => [...sp.slice(-5), ...newSparkles]);

          const nextScore = scoreRef.current + caughtItems.length;
          scoreRef.current = nextScore;
          setScore(nextScore);

          if (nextScore >= LETTER_CATCH_GOAL) {
            isRunning = false;
            playGardenChime('bloom', soundEnabledRef.current);
            setHighScore(saveBestCatchScore(nextScore));
            setGameState('VICTORY');
            onChapterCompleteRef.current?.();
          }
        }

        if (missedThisTick > 0 && isRunning) {
          setMissWiggleKey((k) => k + 1);
          const nextLives = Math.max(0, livesRef.current - missedThisTick);
          livesRef.current = nextLives;
          setLives(nextLives);

          if (nextLives <= 0) {
            isRunning = false;
            setHighScore(saveBestCatchScore(scoreRef.current));
            setGameState('GAME_OVER');
          }
        }

        return nextLetters;
      });

      if (isRunning) {
        animationFrameRef.current = requestAnimationFrame(gameLoop);
      }
    };

    animationFrameRef.current = requestAnimationFrame(gameLoop);

    return () => {
      isRunning = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [gameState]);

  return (
    <section
      id="catch-letters-game"
      aria-labelledby="game-heading"
      className="mx-auto w-full max-w-6xl px-4 py-3 sm:px-6 lg:px-8"
    >
      <div className="storybook-plate paper-grain relative overflow-hidden rounded-xl border border-[#592A35]/15 bg-[#FFF9EC] p-5 sm:p-8">
        {/* Header with Game Title and Clean Unboxed HUD */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#592A35]/12 pb-5 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-[#8E535C]">
              <Sparkles className="h-3.5 w-3.5 text-[#B87579]" aria-hidden="true" />
              <span>Chapter II Interactive Meadow · Catch the Lost Letters</span>
            </div>
            <h2
              id="game-heading"
              className="mt-1 font-serif text-2xl font-semibold text-[#592A35] sm:text-3xl"
            >
              Catch Mallow&apos;s Scattered Letters
            </h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#6B3B45] sm:text-sm">
              Letters from <span className="font-mono font-medium text-[#592A35]">{requestedPath}</span>{' '}
              blew into the breeze. Guide Mallow&apos;s wicker basket to rescue{' '}
              <strong>{LETTER_CATCH_GOAL} letters</strong> and continue the story.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3.5 text-xs font-semibold text-[#592A35]">
            <div className="flex items-center gap-1.5" title="Letters caught">
              <span className="text-[#8E535C]">Caught</span>
              <span className="tabular-nums text-base">
                {score}/{LETTER_CATCH_GOAL}
              </span>
            </div>
            <span aria-hidden="true" className="text-[#592A35]/25">
              ·
            </span>
            <div
              className="flex items-center gap-1"
              aria-label={`${lives} of ${LETTER_CATCH_MAX_HEARTS} hearts remaining`}
            >
              {Array.from({ length: LETTER_CATCH_MAX_HEARTS }).map((_, i) => (
                <Heart
                  key={i}
                  className={`h-4 w-4 transition-transform duration-200 ${
                    i < lives ? 'scale-100 fill-[#B87579] text-[#B87579]' : 'scale-90 text-[#592A35]/25'
                  }`}
                />
              ))}
            </div>
            <span aria-hidden="true" className="text-[#592A35]/25">
              ·
            </span>
            <div className="flex items-center gap-1.5" title="Personal best">
              <Trophy className="h-3.5 w-3.5 text-[#8C5845]" aria-hidden="true" />
              <span className="tabular-nums text-xs font-medium text-[#7C4B55]">Best {highScore}</span>
            </div>

            {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
              <button
                type="button"
                onClick={togglePause}
                aria-label={gameState === 'PAUSED' ? 'Resume game' : 'Pause game'}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#592A35]/20 bg-[#FFF1CB]/60 text-[#592A35] hover:bg-[#FFF1CB]"
              >
                {gameState === 'PAUSED' ? (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            )}

            {onToggleSound && (
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#592A35]/20 bg-[#FFF1CB]/60 text-[#592A35] hover:bg-[#FFF1CB]"
              >
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4 text-[#8E535C]" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Main Interactive Meadow Stage */}
        <div
          key={missWiggleKey > 0 ? `stage-wiggle-${missWiggleKey}` : 'stage-steady'}
          ref={containerRef}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerMove}
          className={`relative mt-6 aspect-[16/10] max-h-[460px] w-full overflow-hidden rounded-xl border-2 border-[#592A35]/20 select-none touch-none ${
            missWiggleKey > 0 ? 'animate-meadow-wiggle' : ''
          }`}
          style={{
            background:
              'linear-gradient(180deg, #D7E5E6 0%, #FFF6DF 64%, #C3CFB4 84%, #9A7262 100%)',
          }}
        >
          {/* Animated drifting clouds and soft sunlit meadow hills */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="animate-float-mote absolute top-5 left-[10%] h-9 w-24 rounded-full bg-white/50 blur-[1px]" />
            <div
              className="animate-float-mote absolute top-9 right-[14%] h-8 w-28 rounded-full bg-white/45 blur-[1px]"
              style={{ animationDelay: '2.4s' }}
            />
            <div className="absolute right-0 bottom-[18%] left-0 h-16 bg-gradient-to-t from-[#A9B69A]/45 to-transparent" />
          </div>

          {/* Falling Letter Envelopes */}
          {(gameState === 'PLAYING' || gameState === 'PAUSED') &&
            fallingLetters.map((letter) => (
              <div
                key={letter.id}
                className="pointer-events-none absolute flex h-10 w-10 items-center justify-center rounded-lg border-[1.5px] border-[#592A35] font-serif font-bold text-[#592A35] shadow-[0_6px_12px_rgba(89,42,53,0.16)]"
                style={{
                  left: `${letter.x}%`,
                  top: `${letter.y}%`,
                  backgroundColor: letter.tint,
                  transform: `translate3d(-50%, -50%, 0) rotate(${letter.rotation}deg)`,
                }}
              >
                <span className="text-lg leading-none">{letter.char}</span>
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[#B87579]"
                />
              </div>
            ))}

          {/* Floating "+1" Blossom Catch Popups */}
          {catchSparkles.map((sp) => (
            <div
              key={sp.id}
              aria-hidden="true"
              className="animate-catch-pop pointer-events-none absolute bottom-20 z-20 font-serif text-sm font-bold text-[#592A35]"
              style={{ left: `${sp.x}%` }}
            >
              +{sp.char}
            </div>
          ))}

          {/* Mallow the Mouse with Postal Basket */}
          <div
            key={basketHopKey > 0 ? `basket-${basketHopKey}` : 'basket-idle'}
            className={`pointer-events-none absolute bottom-4 z-20 flex flex-col items-center ${
              basketHopKey > 0 ? 'animate-basket-hop' : '-translate-x-1/2'
            }`}
            style={{
              left: `${basketX}%`,
              transform: basketHopKey > 0 ? undefined : 'translate3d(-50%, 0, 0)',
            }}
          >
            <div className="relative flex h-8 w-18 items-center justify-center rounded-b-xl border-2 border-[#592A35] bg-[#FFF1CB] shadow-md">
              <span className="text-[10px] font-semibold tracking-wider text-[#8E535C]">
                404 POST
              </span>
              <div className="absolute -top-1 left-1/2 h-2 w-12 -translate-x-1/2 border-t-2 border-[#592A35]" />
            </div>

            <div className="mt-1 flex items-center justify-center">
              <svg viewBox="0 0 40 36" className="h-9 w-10" aria-hidden="true">
                <circle cx="10" cy="8" r="7" fill="#F8C9BA" stroke="#592A35" strokeWidth="1.6" />
                <circle cx="30" cy="8" r="7" fill="#F8C9BA" stroke="#592A35" strokeWidth="1.6" />
                <ellipse cx="20" cy="20" rx="14" ry="12" fill="#FFF9EC" stroke="#592A35" strokeWidth="1.8" />
                <circle cx="15" cy="18" r="2" fill="#592A35" />
                <circle cx="25" cy="18" r="2" fill="#592A35" />
                <ellipse cx="20" cy="24" rx="2" ry="1.5" fill="#B87579" />
                <line x1="12" y1="24" x2="6" y2="22" stroke="#592A35" strokeWidth="1" />
                <line x1="28" y1="24" x2="34" y2="22" stroke="#592A35" strokeWidth="1" />
              </svg>
            </div>
          </div>

          {/* OVERLAY: Title Menu */}
          {gameState === 'TITLE_MENU' && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#FFF9EC]/84 p-6 text-center backdrop-blur-xs">
              <div className="animate-storybook-reveal storybook-plate max-w-md rounded-xl border border-[#592A35]/20 bg-[#FFF1CB] p-6 shadow-lg">
                <span className="text-xs font-semibold tracking-[0.12em] text-[#8E535C]">
                  Chapter II Mini-Game
                </span>
                <h3 className="mt-1 font-serif text-2xl font-bold text-[#592A35]">
                  Lost Letters in the Meadow
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6B3B45]">
                  The wind tore letters straight off your missing link. Move with your mouse, touch,
                  or Arrow Keys (
                  <kbd className="rounded border bg-white px-1 py-0.5 text-[#592A35]">←</kbd>{' '}
                  <kbd className="rounded border bg-white px-1 py-0.5 text-[#592A35]">→</kbd>) to
                  catch {LETTER_CATCH_GOAL} letters.
                </p>

                <button
                  type="button"
                  onClick={startGame}
                  className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md bg-[#592A35] px-6 py-2.5 text-sm font-semibold text-[#FFF9EC] shadow-md transition-colors hover:bg-[#6E3643]"
                >
                  <Play className="h-4 w-4" fill="currentColor" aria-hidden="true" />
                  <span>Start Game</span>
                </button>
              </div>
            </div>
          )}

          {/* OVERLAY: Paused */}
          {gameState === 'PAUSED' && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#FFF9EC]/85 p-6 text-center backdrop-blur-xs">
              <div className="animate-storybook-reveal storybook-plate max-w-xs rounded-xl border border-[#592A35]/20 bg-[#FFF1CB] p-6 shadow-lg">
                <h3 className="font-serif text-xl font-bold text-[#592A35]">Tea Break Paused</h3>
                <p className="mt-1.5 text-xs text-[#6B3B45]">
                  Mallow is holding the postal basket steady for you.
                </p>
                <div className="mt-4 flex justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={togglePause}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md bg-[#592A35] px-5 py-2 text-xs font-semibold text-[#FFF9EC] hover:bg-[#6E3643]"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Resume</span>
                  </button>
                  <button
                    type="button"
                    onClick={startGame}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-[#592A35]/25 bg-[#FFF9EC] px-4 py-2 text-xs font-semibold text-[#592A35] hover:bg-[#FFF1CB]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Restart</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* OVERLAY: Victory */}
          {gameState === 'VICTORY' && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#FFF9EC]/92 p-6 text-center backdrop-blur-xs">
              <div className="animate-storybook-reveal storybook-plate max-w-md rounded-xl border-2 border-[#A9B69A] bg-[#FFF9EC] p-6 shadow-xl">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#592A35]/20 bg-[#FFF1CB]">
                  <Trophy className="h-6 w-6 text-[#8C5845]" aria-hidden="true" />
                </div>
                <span className="mt-3 block text-xs font-semibold tracking-[0.12em] text-[#425335]">
                  Chapter II Complete
                </span>
                <h3 className="mt-1 font-serif text-2xl font-bold text-[#592A35]">
                  All Lost Letters Collected!
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6B3B45]">
                  You rescued every stray character from{' '}
                  <span className="font-mono text-[#592A35]">{requestedPath}</span>. Ahead waits
                  Mallow&apos;s mossy garden gate!
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  {onContinueStory && (
                    <button
                      type="button"
                      onClick={onContinueStory}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md bg-[#592A35] px-5 py-2.5 text-sm font-semibold text-[#FFF9EC] transition-colors hover:bg-[#6E3643]"
                    >
                      <span>Next: Chapter III Riddles</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                  <a
                    href="/home"
                    className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-md border border-[#592A35]/25 bg-[#FFF9EC] px-4 py-2.5 text-xs font-semibold text-[#592A35] transition-colors hover:bg-[#FFF1CB]"
                  >
                    <Home className="h-4 w-4" aria-hidden="true" />
                    <span>Village Home</span>
                  </a>
                  <button
                    type="button"
                    onClick={startGame}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-[#592A35]/25 bg-[#FFF1CB] px-4 py-2.5 text-xs font-semibold text-[#592A35] hover:bg-[#FFF9EC]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Play Again</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* OVERLAY: Game Over */}
          {gameState === 'GAME_OVER' && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#FFF9EC]/90 p-6 text-center backdrop-blur-xs">
              <div className="animate-storybook-reveal storybook-plate max-w-sm rounded-xl border border-[#592A35]/20 bg-[#FFF1CB] p-6 shadow-lg">
                <h3 className="font-serif text-xl font-bold text-[#592A35]">
                  The Letters Blew Away!
                </h3>
                <p className="mt-2 text-xs text-[#6B3B45]">
                  You collected <strong className="text-[#592A35]">{score}</strong> letters before
                  they drifted into the tall grass. Mallow is ready for another round!
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={startGame}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md bg-[#592A35] px-5 py-2 text-xs font-semibold text-[#FFF9EC] hover:bg-[#6E3643]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Play Again</span>
                  </button>
                  {onGoHome && (
                    <button
                      type="button"
                      onClick={onGoHome}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-[#592A35]/20 bg-[#FFF9EC] px-4 py-2 text-xs font-semibold text-[#592A35]"
                    >
                      <Home className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Village Home</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Instructions Bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#7C4B55]">
          <span>Move your mouse, touch the meadow, or press Arrow Keys to steer Mallow.</span>
          <span className="font-mono text-[11px] text-[#8E535C]">HTTP 404 Interactive Meadow</span>
        </div>
      </div>
    </section>
  );
};
