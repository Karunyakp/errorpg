import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Flower2,
  Heart,
  HelpCircle,
  Home,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { TRIVIA_QUESTIONS, checkTriviaAnswer } from '../utils/gardenRiddles';
import { playGardenChime } from '../utils/gardenAudio';

interface TriviaEscapeStageProps {
  requestedPath: string;
  soundEnabled: boolean;
  onGoHome?: () => void;
  onContinueStory?: () => void;
  onChapterComplete?: () => void;
}

export const TriviaEscapeStage: React.FC<TriviaEscapeStageProps> = ({
  requestedPath,
  soundEnabled,
  onContinueStory,
  onChapterComplete,
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [litLanterns, setLitLanterns] = useState<number[]>([]);
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const advanceTimerRef = useRef<number | null>(null);

  const clearPendingTimer = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearPendingTimer, [clearPendingTimer]);

  const question = TRIVIA_QUESTIONS[currentIdx] || TRIVIA_QUESTIONS[0];

  const handleSelectOption = useCallback(
    (index: number) => {
      if (isAnswered || gameOver || gameWon) return;

      setSelectedOption(index);
      setIsAnswered(true);

      const isCorrect = checkTriviaAnswer(question.id, index);
      const nextLives = isCorrect ? lives : Math.max(0, lives - 1);

      if (isCorrect) {
        playGardenChime('bloom', soundEnabled);
        setScore((prev) => prev + 100);
        setLitLanterns((prev) => (prev.includes(currentIdx) ? prev : [...prev, currentIdx]));
      } else {
        playGardenChime('secret', soundEnabled);
        setLives(nextLives);
        if (nextLives <= 0) {
          setGameOver(true);
          return;
        }
      }

      clearPendingTimer();
      advanceTimerRef.current = window.setTimeout(() => {
        advanceTimerRef.current = null;
        if (currentIdx + 1 < TRIVIA_QUESTIONS.length) {
          setCurrentIdx((prev) => prev + 1);
          setSelectedOption(null);
          setIsAnswered(false);
        } else {
          setGameWon(true);
          onChapterComplete?.();
          playGardenChime('bell', soundEnabled);
        }
      }, 1450);
    },
    [
      clearPendingTimer,
      currentIdx,
      gameOver,
      gameWon,
      isAnswered,
      lives,
      onChapterComplete,
      question.id,
      soundEnabled,
    ],
  );

  const restartQuiz = useCallback(() => {
    clearPendingTimer();
    setCurrentIdx(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setLives(3);
    setLitLanterns([]);
    setGameOver(false);
    setGameWon(false);
    playGardenChime('toggle', soundEnabled);
  }, [clearPendingTimer, soundEnabled]);

  return (
    <section
      id="trivia-escape-stage"
      aria-labelledby="trivia-heading"
      className="mx-auto w-full max-w-6xl px-4 py-3 sm:px-6 lg:px-8"
    >
      <div className="storybook-plate paper-grain relative overflow-hidden rounded-xl border border-[#592A35]/18 bg-[#FFF9EC] p-5 sm:p-8">
        {/* Top Game-Show HUD */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#592A35]/15 pb-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-[#8E535C]">
              <HelpCircle className="h-4 w-4 text-[#B87579]" aria-hidden="true" />
              <span>Chapter III Escape Trial · Lantern Riddles</span>
            </div>
            <h2
              id="trivia-heading"
              className="mt-1 font-serif text-2xl font-bold text-[#592A35] sm:text-3xl"
            >
              Answer Correctly to Unlatch the Garden Gate
            </h2>
            <p className="mt-1 text-xs text-[#6B3B45]">
              Lost on <span className="font-mono font-medium text-[#592A35]">{requestedPath}</span>?
              Light Mallow&apos;s three brass lanterns to open the gate.
            </p>
          </div>

          {/* Animated Brass Lanterns + Hearts + Score */}
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#592A35]">
            <div
              className="flex items-center gap-2"
              aria-label={`${litLanterns.length} of ${TRIVIA_QUESTIONS.length} garden lanterns lit`}
            >
              {TRIVIA_QUESTIONS.map((q, idx) => {
                const isLit = litLanterns.includes(idx);
                const isCurrent = idx === currentIdx && !gameWon && !gameOver;
                return (
                  <svg
                    key={q.id}
                    viewBox="0 0 28 34"
                    className={`h-7 w-6 transition-transform duration-300 ${
                      isLit ? 'animate-lantern-warmth scale-105' : isCurrent ? 'scale-100' : 'opacity-45'
                    }`}
                    aria-hidden="true"
                  >
                    <path d="M14 2 V7" stroke="#592A35" strokeWidth="1.6" strokeLinecap="round" />
                    <rect
                      x="6"
                      y="8"
                      width="16"
                      height="19"
                      rx="6"
                      fill={isLit ? '#FFF1CB' : '#EAD7BC'}
                      stroke="#592A35"
                      strokeWidth="1.6"
                    />
                    {isLit && (
                      <circle cx="14" cy="17.5" r="4.5" fill="#F8C9BA" />
                    )}
                    <line x1="9" y1="29" x2="19" y2="29" stroke="#592A35" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                );
              })}
            </div>

            <span aria-hidden="true" className="text-[#592A35]/20">
              ·
            </span>

            <div className="flex items-center gap-1" aria-label={`${lives} of 3 hearts remaining`}>
              {Array.from({ length: 3 }).map((_, i) => (
                <Heart
                  key={i}
                  className={`h-4 w-4 transition-transform duration-200 ${
                    i < lives ? 'scale-100 fill-[#B87579] text-[#B87579]' : 'scale-90 text-[#592A35]/20'
                  }`}
                />
              ))}
            </div>
            <span aria-hidden="true" className="text-[#592A35]/20">
              ·
            </span>
            <div className="flex items-center gap-1">
              <Trophy className="h-4 w-4 text-[#8C5845]" aria-hidden="true" />
              <span className="tabular-nums font-bold">{score} pts</span>
            </div>
            <span aria-hidden="true" className="text-[#592A35]/20">
              ·
            </span>
            <span className="tabular-nums text-[#8E535C]">
              Riddle {currentIdx + 1} of {TRIVIA_QUESTIONS.length}
            </span>
          </div>
        </div>

        {/* Main Animated Game Screen */}
        {!gameWon && !gameOver && (
          <div key={question.id} className="animate-storybook-reveal mt-6 space-y-6">
            {/* Host Mallow dialogue box */}
            <div className="flex items-start gap-4 rounded-xl border border-[#592A35]/15 bg-[#FFF1CB]/60 p-4 sm:p-5">
              <div className="animate-gentle-sway flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#592A35]/20 bg-[#FFF9EC] shadow-xs">
                <svg viewBox="0 0 40 36" className="h-8 w-8" aria-hidden="true">
                  <circle cx="11" cy="9" r="6.5" fill="#F8C9BA" stroke="#592A35" strokeWidth="1.5" />
                  <circle cx="29" cy="9" r="6.5" fill="#F8C9BA" stroke="#592A35" strokeWidth="1.5" />
                  <ellipse cx="20" cy="20" rx="13" ry="11" fill="#FFF9EC" stroke="#592A35" strokeWidth="1.7" />
                  <circle cx="15.5" cy="18.5" r="1.9" fill="#592A35" />
                  <circle cx="24.5" cy="18.5" r="1.9" fill="#592A35" />
                  <ellipse cx="20" cy="23.5" rx="2" ry="1.4" fill="#B87579" />
                </svg>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-semibold text-[#8E535C]">
                  Mallow the Gatekeeper asks
                </span>
                <p className="font-serif text-lg leading-snug font-semibold text-[#592A35] sm:text-xl">
                  &ldquo;{question.question}&rdquo;
                </p>
              </div>
            </div>

            {/* 4 Interactive Option Cards */}
            <div className="grid gap-3 sm:grid-cols-2">
              {question.options.map((optionText, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === question.correctIndex;

                let buttonStyle =
                  'border-[#592A35]/20 bg-[#FFF9EC] text-[#592A35] hover:-translate-y-0.5 hover:bg-[#FFF1CB] hover:border-[#592A35]/40';
                if (isAnswered) {
                  if (isCorrect) {
                    buttonStyle = 'border-[#5B724E] bg-[#A9B69A]/30 text-[#425335] font-semibold';
                  } else if (isSelected) {
                    buttonStyle = 'border-[#B87579] bg-[#F8C9BA]/35 text-[#8E535C] font-semibold';
                  } else {
                    buttonStyle = 'border-[#592A35]/10 bg-[#FFF9EC]/50 text-[#7C4B55] opacity-50';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleSelectOption(idx)}
                    className={`group flex min-h-[56px] cursor-pointer items-center justify-between rounded-xl border-2 p-4 text-left transition-all duration-150 ${buttonStyle}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-current font-mono text-xs font-bold">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="text-sm leading-snug font-medium">{optionText}</span>
                    </div>

                    {isAnswered && isCorrect && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#5B724E]" aria-hidden="true" />
                    )}
                    {isAnswered && isSelected && !isCorrect && (
                      <XCircle className="h-5 w-5 shrink-0 text-[#B87579]" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Answer explanation banner */}
            {isAnswered && (
              <div
                role="status"
                aria-live="polite"
                className={`animate-storybook-reveal rounded-lg border p-4 text-xs font-medium ${
                  selectedOption === question.correctIndex
                    ? 'border-[#A9B69A] bg-[#FFF9EC] text-[#425335]'
                    : 'border-[#B87579] bg-[#FFF9EC] text-[#8E535C]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#B87579]" aria-hidden="true" />
                  <span className="font-bold">
                    {selectedOption === question.correctIndex ? 'Gate Latch Clicked! ' : 'Almost! '}
                  </span>
                  <span>{question.explanation}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VICTORY SCREEN */}
        {gameWon && (
          <div className="animate-storybook-reveal my-6 rounded-xl border-2 border-[#5B724E] bg-[#FFF1CB]/50 p-6 text-center sm:p-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#592A35]/25 bg-[#FFF9EC] text-[#5B724E] shadow-sm">
              <Trophy className="h-7 w-7" aria-hidden="true" />
            </div>
            <span className="mt-3 block text-xs font-bold tracking-[0.12em] text-[#425335]">
              Garden Gate Unlocked
            </span>
            <h3 className="mt-1 font-serif text-3xl font-bold text-[#592A35]">
              You Passed Mallow&apos;s Lantern Riddles!
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#6B3B45]">
              Mallow bows deeply and swings open the mossy wicket gate. You scored{' '}
              <strong className="text-[#592A35]">{score} points</strong>—step inside to plant your
              lost seed!
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {onContinueStory && (
                <button
                  type="button"
                  onClick={onContinueStory}
                  className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md bg-[#592A35] px-6 py-3 text-sm font-semibold text-[#FFF9EC] shadow-md transition-colors hover:bg-[#6E3643]"
                >
                  <Flower2 className="h-4 w-4" aria-hidden="true" />
                  <span>Next: Chapter IV Seed Ritual</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}

              <a
                href="/home"
                className="inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-md border border-[#592A35]/25 bg-[#FFF9EC] px-4 py-3 text-xs font-semibold text-[#592A35] hover:bg-[#FFF1CB]"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Village Home</span>
              </a>

              <button
                type="button"
                onClick={restartQuiz}
                className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-[#592A35]/20 bg-[#FFF9EC] px-4 py-3 text-xs font-semibold text-[#592A35] hover:bg-[#FFF1CB]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Play Again</span>
              </button>
            </div>
          </div>
        )}

        {/* GAME OVER SCREEN */}
        {gameOver && (
          <div className="animate-storybook-reveal my-6 rounded-xl border border-[#B87579] bg-[#FFF1CB]/40 p-6 text-center sm:p-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#592A35]/20 bg-[#FFF9EC] text-[#B87579] shadow-sm">
              <HelpCircle className="h-7 w-7" aria-hidden="true" />
            </div>
            <span className="mt-3 block text-xs font-bold tracking-[0.12em] text-[#8E535C]">
              Lanterns Flickered Out
            </span>
            <h3 className="mt-1 font-serif text-2xl font-bold text-[#592A35]">
              Lost in the Tall Grass!
            </h3>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#6B3B45]">
              You ran out of hearts, but Mallow never leaves anyone stranded. Relight the lanterns
              to try again, or step straight home.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={restartQuiz}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md bg-[#592A35] px-5 py-2.5 text-xs font-semibold text-[#FFF9EC] hover:bg-[#6E3643]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Try Again</span>
              </button>
              <a
                href="/home"
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-md border border-[#592A35]/25 bg-[#FFF9EC] px-4 py-2.5 text-xs font-semibold text-[#592A35] hover:bg-[#FFF1CB]"
              >
                <Home className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Village Home</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
