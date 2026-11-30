import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Compass, Home, Search, Signpost } from 'lucide-react';
import { canSafelyGoBack, suggestWayBack } from '../utils/routing';

interface HelpfulNavigationProps {
  requestedPath: string;
  onEnter3DVillage: () => void;
}

type EscapeLanguage = 'en' | 'hi' | 'ja';

const ESCAPE_COPY: Record<
  EscapeLanguage,
  {
    toggleLabel: string;
    heading: string;
    leadBefore: string;
    leadAfter: string;
    homeLabel: string;
    backLabel: string;
    villageLabel: string;
    searchPlaceholder: string;
    searchButton: string;
  }
> = {
  en: {
    toggleLabel: 'English',
    heading: 'Need to head straight back?',
    leadBefore: 'The address ',
    leadAfter:
      ' returned an HTTP 404 because no cottage or garden path exists there. You can step safely home anytime, or linger below to help Mallow plant the lost seed.',
    homeLabel: 'Take me home',
    backLabel: 'Go back',
    villageLabel: 'Walk 3D Meadow',
    searchPlaceholder: 'Try any missing path (e.g. /deep/lost/page) or type "home"',
    searchButton: 'Follow path',
  },
  hi: {
    toggleLabel: 'हिन्दी',
    heading: 'सीधे गाँव वापस लौटना है?',
    leadBefore: 'पता ',
    leadAfter:
      ' पर कोई पन्ना नहीं मिला (HTTP 404)। आप कभी भी सुरक्षित घर लौट सकते हैं, या नीचे मैलो के साथ खोया हुआ बीज बो सकते हैं।',
    homeLabel: 'मुझे घर ले चलो',
    backLabel: 'वापस जाएँ',
    villageLabel: '3D बगीचा देखें',
    searchPlaceholder: 'कोई भी खोया रास्ता लिखें (जैसे /deep/lost/page)',
    searchButton: 'रास्ता देखें',
  },
  ja: {
    toggleLabel: '日本語',
    heading: 'まっすぐ村へ戻りますか？',
    leadBefore: 'アドレス ',
    leadAfter:
      ' は見つかりませんでした（HTTP 404）。いつでも安全にホームへ戻れます。このままマロウと迷子の種を植えても大丈夫です。',
    homeLabel: 'ホームへ戻る',
    backLabel: '前のページへ',
    villageLabel: '3Dの村を歩く',
    searchPlaceholder: '迷子のパスを入力（例: /deep/lost/page）',
    searchButton: 'パスを辿る',
  },
};

/**
 * Always-reachable, unambiguous 404 wayfinding panel with URL-aware route
 * suggestion, 3-language escape toggle, and interactive address lookup so
 * visitors can leave safely or test real shallow & nested HTTP 404 routes.
 */
export const HelpfulNavigation: React.FC<HelpfulNavigationProps> = ({
  requestedPath,
  onEnter3DVillage,
}) => {
  const [lang, setLang] = useState<EscapeLanguage>('en');
  const [pathInput, setPathInput] = useState('');
  const copy = ESCAPE_COPY[lang];
  const suggestion = useMemo(() => suggestWayBack(requestedPath), [requestedPath]);

  const handleGoBack = () => {
    if (
      typeof window !== 'undefined' &&
      canSafelyGoBack(window.history.length, document.referrer, window.location.origin)
    ) {
      window.history.back();
      return;
    }
    window.location.assign('/home');
  };

  const handlePathLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = pathInput.trim();
    if (!raw) {
      window.location.assign('/this-page-does-not-exist');
      return;
    }
    const lower = raw.toLowerCase();
    if (lower === 'home' || lower === '/home' || lower === 'village') {
      window.location.assign('/home');
      return;
    }
    if (lower === '3d' || lower === 'meadow' || lower === '/village-3d') {
      window.location.assign('/village-3d');
      return;
    }
    const cleaned = raw.replace(/^\/+/, '').replace(/\s+/g, '-');
    window.location.assign(`/${cleaned}`);
  };

  return (
    <section
      aria-label="Ways back to safety"
      className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:px-8"
    >
      <div className="paper-grain rounded-xl border border-[#592A35]/12 bg-[#FFF1CB]/55 px-5 py-5 sm:px-7 sm:py-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-lg font-semibold text-[#592A35] sm:text-xl">
                {copy.heading}
              </h2>
              <div
                role="group"
                aria-label="Escape route language"
                className="inline-flex items-center gap-1 rounded-md border border-[#592A35]/15 bg-[#FFF9EC]/80 p-0.5 text-xs"
              >
                {(['en', 'hi', 'ja'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={lang === code}
                    onClick={() => setLang(code)}
                    className={`cursor-pointer rounded px-2.5 py-1 font-medium transition-colors ${
                      lang === code
                        ? 'bg-[#592A35] text-[#FFF9EC]'
                        : 'text-[#6B3B45] hover:text-[#592A35]'
                    }`}
                  >
                    {ESCAPE_COPY[code].toggleLabel}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#6B3B45]">
              {copy.leadBefore}
              <span className="font-semibold text-[#592A35]">{requestedPath}</span>
              {copy.leadAfter}
            </p>

            {/* Smart URL-aware signpost suggestion */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-0.5 text-xs text-[#6B3B45]">
              <Signpost className="h-3.5 w-3.5 shrink-0 text-[#8E535C]" aria-hidden="true" />
              <span>{suggestion.reason}</span>
              {suggestion.target === 'home' ? (
                <a
                  href="/home"
                  className="font-semibold text-[#592A35] underline decoration-[#B87579] underline-offset-4 hover:text-[#7D3A47]"
                >
                  {suggestion.label}
                </a>
              ) : (
                <button
                  type="button"
                  onClick={onEnter3DVillage}
                  className="cursor-pointer font-semibold text-[#425335] underline decoration-[#A9B69A] underline-offset-4 hover:text-[#2D3B22]"
                >
                  {suggestion.label}
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/home"
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-md bg-[#592A35] px-5 py-2.5 text-sm font-semibold text-[#FFF9EC] transition-colors duration-150 hover:bg-[#6E3643]"
            >
              <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{copy.homeLabel}</span>
            </a>

            <button
              type="button"
              onClick={handleGoBack}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-[#592A35]/25 bg-[#FFF9EC] px-4 py-2.5 text-sm font-semibold text-[#592A35] transition-colors duration-150 hover:bg-[#FFF1CB]"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{copy.backLabel}</span>
            </button>

            <button
              type="button"
              onClick={onEnter3DVillage}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-[#A9B69A] bg-[#A9B69A]/25 px-4 py-2.5 text-sm font-semibold text-[#425335] transition-colors duration-150 hover:bg-[#A9B69A]/40"
            >
              <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{copy.villageLabel}</span>
            </button>
          </div>
        </div>

        {/* Interactive Village Address Desk: search or wander to live HTTP 404 lanes */}
        <div className="mt-5 flex flex-col gap-3 border-t border-dashed border-[#592A35]/15 pt-4 lg:flex-row lg:items-center lg:justify-between">
          <form onSubmit={handlePathLookup} className="flex w-full max-w-xl items-center gap-2">
            <label htmlFor="lost-address-lookup" className="sr-only">
              Search a village destination or test any missing HTTP 404 path
            </label>
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8E535C]"
                aria-hidden="true"
              />
              <input
                id="lost-address-lookup"
                type="text"
                value={pathInput}
                onChange={(e) => setPathInput(e.target.value)}
                placeholder={copy.searchPlaceholder}
                className="min-h-[40px] w-full rounded-md border border-[#592A35]/20 bg-[#FFF9EC] py-2 pr-3 pl-9 text-xs text-[#592A35] placeholder:text-[#8E535C]/75 focus:border-[#592A35] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-[#592A35]/25 bg-[#FFF9EC] px-3.5 py-2 text-xs font-semibold text-[#592A35] transition-colors hover:bg-[#F8C9BA]/45"
            >
              <span>{copy.searchButton}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#7C4B55]">
            <span className="font-medium text-[#592A35]">Try live HTTP 404 lanes:</span>
            <a
              href="/oak"
              className="font-mono underline decoration-[#B87579]/70 underline-offset-4 hover:text-[#592A35]"
            >
              /oak
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/this-page-does-not-exist"
              className="font-mono underline decoration-[#B87579]/70 underline-offset-4 hover:text-[#592A35]"
            >
              /this-page-does-not-exist
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/garden/flowers/missing-page/beyond-the-toadstool-hollow"
              className="font-mono underline decoration-[#B87579]/70 underline-offset-4 hover:text-[#592A35]"
            >
              /garden/flowers/…/hollow
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};


