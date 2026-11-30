import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Flower2,
  HelpCircle,
  Home,
  Mail,
  Sparkles,
} from 'lucide-react';

export type StoryChapterId = 'arrival' | 'letters' | 'trivia' | 'seed' | 'guestbook';

export interface StoryChapterMeta {
  id: StoryChapterId;
  roman: string;
  shortTitle: string;
  fullTitle: string;
  narratorPrompt: (missingPath: string) => string;
}

export const STORY_CHAPTERS: StoryChapterMeta[] = [
  {
    id: 'arrival',
    roman: 'I',
    shortTitle: 'Arrival',
    fullTitle: 'Chapter I · Arrival at Post Office 404',
    narratorPrompt: (path) =>
      `A soft morning mist curled around ${path}, and your footsteps drifted straight up to Mallow's little woodland post office.`,
  },
  {
    id: 'letters',
    roman: 'II',
    shortTitle: 'Letter Storm',
    fullTitle: 'Chapter II · The Missing Letter Storm',
    narratorPrompt: (path) =>
      `A sudden gust of clover wind scattered the letters of ${path} across the meadow—help Mallow catch them in the postal basket!`,
  },
  {
    id: 'trivia',
    roman: 'III',
    shortTitle: 'Riddle Trial',
    fullTitle: 'Chapter III · Mallow’s Lantern Riddles',
    narratorPrompt: () =>
      'To unlatch the mossy garden gate, Mallow lifts three warm brass lanterns and asks three gentle riddles.',
  },
  {
    id: 'seed',
    roman: 'IV',
    shortTitle: 'Seed Ritual',
    fullTitle: 'Chapter IV · Planting the Lost Seed',
    narratorPrompt: (path) =>
      `Tucked inside the returned envelope for ${path} sleeps a tiny wildflower seed. Drag it into the warm soil and watch the road home bloom.`,
  },
  {
    id: 'guestbook',
    roman: 'V',
    shortTitle: 'Guestbook',
    fullTitle: 'Chapter V · Guestbook of the Lost',
    narratorPrompt: () =>
      'Before stepping safely home, sign Barnaby Bear’s parchment ledger with a wish for the next traveller who wanders off the map.',
  },
];

const CHAPTER_ICONS: Record<StoryChapterId, React.ReactNode> = {
  arrival: <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  letters: <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  trivia: <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  seed: <Flower2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  guestbook: <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
};

const AMBIENT_PETALS = [
  { left: '6%', size: 12, delay: '0s', duration: '15s', fill: '#F8C9BA' },
  { left: '19%', size: 9, delay: '3.2s', duration: '18s', fill: '#FFF1CB' },
  { left: '39%', size: 11, delay: '6.5s', duration: '16s', fill: '#F8C9BA' },
  { left: '63%', size: 10, delay: '1.8s', duration: '19s', fill: '#A9B69A' },
  { left: '82%', size: 13, delay: '4.9s', duration: '17s', fill: '#F8C9BA' },
  { left: '93%', size: 8, delay: '8.1s', duration: '20s', fill: '#FFF1CB' },
];

const AMBIENT_FIREFLIES = [
  { top: '28%', left: '5%', delay: '0.4s', duration: '7.5s' },
  { top: '62%', left: '94%', delay: '2.1s', duration: '8.8s' },
  { top: '46%', left: '96%', delay: '4.2s', duration: '7.2s' },
  { top: '76%', left: '3%', delay: '1.5s', duration: '9.1s' },
];

/**
 * Gentle watercolor blossom petals and warm meadow fireflies drifting across
 * the storybook margins. Pointer-events-none and disabled under reduced motion.
 */
export const AmbientMeadowPetals: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
  >
    {AMBIENT_PETALS.map((petal, idx) => (
      <svg
        key={`petal-${idx}`}
        viewBox="0 0 24 24"
        width={petal.size}
        height={petal.size}
        className="animate-petal-drift absolute -top-6"
        style={{
          left: petal.left,
          animationDelay: petal.delay,
          animationDuration: petal.duration,
        }}
      >
        <path
          d="M12 2 C17 6, 20 12, 12 22 C4 12, 7 6, 12 2 Z"
          fill={petal.fill}
          stroke="#592A35"
          strokeOpacity="0.22"
          strokeWidth="1.2"
        />
      </svg>
    ))}

    {AMBIENT_FIREFLIES.map((fly, idx) => (
      <span
        key={`firefly-${idx}`}
        className="animate-firefly-float absolute h-2.5 w-2.5 rounded-full bg-[#FFF1CB] shadow-[0_0_12px_4px_rgba(248,201,186,0.65)]"
        style={{
          top: fly.top,
          left: fly.left,
          animationDelay: fly.delay,
          animationDuration: fly.duration,
        }}
      />
    ))}
  </div>
);

interface StoryChapterRibbonProps {
  activeChapter: StoryChapterId;
  visitedChapters: Set<StoryChapterId>;
  completedChapters: Set<StoryChapterId>;
  onSelectChapter: (chapter: StoryChapterId) => void;
}

/**
 * Editorial animated chapter progress ribbon with an ink-and-blossom progress bar
 * letting visitors unfold the 404 story chapter-by-chapter or jump to any scene.
 */
export const StoryChapterRibbon: React.FC<StoryChapterRibbonProps> = ({
  activeChapter,
  visitedChapters,
  completedChapters,
  onSelectChapter,
}) => {
  const currentIndex = STORY_CHAPTERS.findIndex((c) => c.id === activeChapter);
  const progressPercent = ((currentIndex + 1) / STORY_CHAPTERS.length) * 100;

  return (
    <div className="border-b border-[#592A35]/12 bg-[#FFF1CB]/65">
      <div className="mx-auto max-w-6xl px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-[#7C4B55]">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#B87579]" aria-hidden="true" />
            <span className="font-serif text-sm font-semibold text-[#592A35]">
              Storybook Journey
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              Chapter {currentIndex + 1} of {STORY_CHAPTERS.length}
            </span>
            {completedChapters.size > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums text-[#425335]">
                  {completedChapters.size} {completedChapters.size === 1 ? 'chapter' : 'chapters'} lit
                </span>
              </>
            )}
          </div>

          <nav
            aria-label="404 Storybook Chapters"
            className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0"
          >
            {STORY_CHAPTERS.map((chapter) => {
              const isActive = chapter.id === activeChapter;
              const isDone = completedChapters.has(chapter.id);
              const isSeen = visitedChapters.has(chapter.id);

              return (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => onSelectChapter(chapter.id)}
                  aria-current={isActive ? 'step' : undefined}
                  data-testid={`chapter-tab-${chapter.id}`}
                  className={`inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                    isActive
                      ? 'bg-[#592A35] text-[#FFF9EC] shadow-xs'
                      : isSeen
                        ? 'text-[#592A35] hover:bg-[#FFF9EC]/80'
                        : 'text-[#7C4B55] hover:bg-[#FFF9EC]/60 hover:text-[#592A35]'
                  }`}
                >
                  {isDone && !isActive ? (
                    <Check className="h-3.5 w-3.5 text-[#5B724E]" aria-hidden="true" />
                  ) : (
                    CHAPTER_ICONS[chapter.id]
                  )}
                  <span>
                    {chapter.roman}. {chapter.shortTitle}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Smooth storybook reading progress bar */}
        <div
          aria-hidden="true"
          className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#592A35]/10"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#B87579] via-[#A9B69A] to-[#592A35] transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
};

interface StoryNarrationBannerProps {
  chapter: StoryChapterMeta;
  missingPath: string;
}

/**
 * Animated storybook narrator ribbon introducing each chapter in Mallow's voice
 * with a gentle quill typewriter reveal (instant under prefers-reduced-motion).
 */
export const StoryNarrationBanner: React.FC<StoryNarrationBannerProps> = ({
  chapter,
  missingPath,
}) => {
  const fullNarration = chapter.narratorPrompt(missingPath);
  const [visibleChars, setVisibleChars] = useState<number>(fullNarration.length);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setVisibleChars(fullNarration.length);
      return;
    }

    setVisibleChars(0);
    let current = 0;
    const step = 2;
    const timer = window.setInterval(() => {
      current += step;
      if (current >= fullNarration.length) {
        setVisibleChars(fullNarration.length);
        window.clearInterval(timer);
      } else {
        setVisibleChars(current);
      }
    }, 24);

    return () => window.clearInterval(timer);
  }, [chapter.id, fullNarration]);

  const isTyping = visibleChars < fullNarration.length;
  const shownText = fullNarration.slice(0, visibleChars);

  return (
    <div
      key={chapter.id}
      onClick={() => {
        if (isTyping) setVisibleChars(fullNarration.length);
      }}
      className="animate-storybook-reveal mx-auto max-w-6xl px-4 pt-5 pb-2 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col justify-between gap-3 border-b border-dashed border-[#592A35]/18 pb-4 sm:flex-row sm:items-end">
        <div className="flex max-w-3xl items-start gap-3.5">
          {/* Animated miniature Mallow narrator portrait */}
          <div
            aria-hidden="true"
            className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#592A35]/20 bg-[#FFF1CB] shadow-xs ${
              isTyping ? 'animate-gentle-sway' : ''
            }`}
          >
            <svg viewBox="0 0 40 36" className="h-8 w-8">
              <circle cx="11" cy="9" r="6" fill="#F8C9BA" stroke="#592A35" strokeWidth="1.5" />
              <circle cx="29" cy="9" r="6" fill="#F8C9BA" stroke="#592A35" strokeWidth="1.5" />
              <ellipse cx="20" cy="20" rx="12.5" ry="10.5" fill="#FFF9EC" stroke="#592A35" strokeWidth="1.6" />
              <circle cx="15.5" cy="18.5" r="1.8" fill="#592A35" />
              <circle cx="24.5" cy="18.5" r="1.8" fill="#592A35" />
              <ellipse cx="20" cy="23.5" rx="1.9" ry="1.3" fill="#B87579" />
            </svg>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-[0.12em] text-[#8E535C]">
              {chapter.fullTitle}
            </p>
            {/* Screen readers always receive the full narration immediately */}
            <p className="sr-only">{fullNarration}</p>
            <p
              aria-hidden="true"
              className="mt-1 min-h-[2.25rem] text-2xl leading-snug text-[#592A35] sm:text-[1.65rem]"
              style={{ fontFamily: 'var(--font-hand)' }}
            >
              &ldquo;{shownText}
              {isTyping ? (
                <span className="animate-quill-caret ml-0.5 inline-block h-5 w-0.5 bg-[#B87579] align-middle" />
              ) : (
                <>&rdquo;</>
              )}
            </p>
          </div>
        </div>

        <span className="shrink-0 font-mono text-xs text-[#7C4B55]">
          HTTP 404 · {missingPath}
        </span>
      </div>
    </div>
  );
};

interface ChapterPageFooterProps {
  activeChapter: StoryChapterId;
  onSelectChapter: (chapter: StoryChapterId) => void;
}

/**
 * Storybook page-turn footer letting visitors turn cleanly to the previous or
 * next chapter, or step directly back to Village Home at any point.
 */
export const ChapterPageFooter: React.FC<ChapterPageFooterProps> = ({
  activeChapter,
  onSelectChapter,
}) => {
  const idx = STORY_CHAPTERS.findIndex((c) => c.id === activeChapter);
  const prevChapter = idx > 0 ? STORY_CHAPTERS[idx - 1] : null;
  const nextChapter = idx < STORY_CHAPTERS.length - 1 ? STORY_CHAPTERS[idx + 1] : null;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-2 pb-8 sm:px-6 lg:px-8">
      <div className="flex flex-col items-stretch justify-between gap-3 border-t border-[#592A35]/15 pt-5 sm:flex-row sm:items-center">
        <div>
          {prevChapter ? (
            <button
              type="button"
              onClick={() => onSelectChapter(prevChapter.id)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-[#592A35]/20 bg-[#FFF9EC] px-4 py-2 text-sm font-semibold text-[#592A35] transition-colors hover:bg-[#FFF1CB]"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Chapter {prevChapter.roman}: {prevChapter.shortTitle}
              </span>
            </button>
          ) : (
            <a
              href="/home"
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-md border border-[#592A35]/20 bg-[#FFF9EC] px-4 py-2 text-sm font-semibold text-[#592A35] transition-colors hover:bg-[#FFF1CB]"
            >
              <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Skip straight to Village Home</span>
            </a>
          )}
        </div>

        <span className="text-center text-xs font-medium tabular-nums text-[#7C4B55]">
          Page {idx + 1} of {STORY_CHAPTERS.length} · Mallow&apos;s Missing Garden
        </span>

        <div className="flex justify-end">
          {nextChapter ? (
            <button
              type="button"
              onClick={() => onSelectChapter(nextChapter.id)}
              data-testid="next-chapter-button"
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md bg-[#592A35] px-5 py-2.5 text-sm font-semibold text-[#FFF9EC] transition-colors hover:bg-[#6E3643]"
            >
              <span>
                Turn to Chapter {nextChapter.roman}: {nextChapter.shortTitle}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          ) : (
            <a
              href="/home"
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-md bg-[#592A35] px-5 py-2.5 text-sm font-semibold text-[#FFF9EC] transition-colors hover:bg-[#6E3643]"
            >
              <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Finish Story &amp; Step Home</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
