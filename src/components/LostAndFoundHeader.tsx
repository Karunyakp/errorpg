import React, { useMemo } from 'react';
import { Compass, Home, Volume2, VolumeX } from 'lucide-react';
import { getLostDistanceProfile } from '../utils/routing';

interface LostAndFoundHeaderProps {
  requestedPath: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onEnter3DVillage: () => void;
}

/**
 * Hand-painted watercolor & ink "Lost & Found" storybook header crafted
 * specifically for HTTP 404 routes. Its painted garden footpath, hanging
 * brass lanterns, botanical sprig ornaments, and distance field note adapt
 * dynamically based on the length and depth of the missing URL.
 */
export const LostAndFoundHeader: React.FC<LostAndFoundHeaderProps> = ({
  requestedPath,
  soundEnabled,
  onToggleSound,
  onEnter3DVillage,
}) => {
  const profile = useMemo(() => getLostDistanceProfile(requestedPath), [requestedPath]);

  // Dynamic painted footpath SVG geometry mapped to distance tier
  const pathD =
    profile.tier === 'near'
      ? 'M 18 24 Q 76 12, 134 23 T 242 21'
      : profile.tier === 'hedge'
        ? 'M 16 27 C 54 8, 86 35, 132 18 C 176 4, 206 33, 246 19'
        : 'M 14 28 C 44 6, 68 35, 102 15 C 134 2, 152 34, 186 16 C 212 5, 228 29, 250 17';

  const lanternPositions: Array<{ x: number; y: number }> =
    profile.lanternCount === 1
      ? [{ x: 134, y: 21 }]
      : profile.lanternCount === 2
        ? [
            { x: 88, y: 24 },
            { x: 184, y: 17 },
          ]
        : [
            { x: 64, y: 21 },
            { x: 146, y: 21 },
            { x: 216, y: 18 },
          ];

  return (
    <header
      data-testid="lost-and-found-header"
      data-distance-tier={profile.tier}
      data-path-length={profile.charCount}
      className="paper-grain sticky top-0 z-30 border-b border-[#592A35]/15 bg-[#FFF9EC]"
    >
      {/* Subtle hand-painted watercolor wash bar across the top edge */}
      <div
        aria-hidden="true"
        className="h-1.5 w-full"
        style={{
          backgroundImage:
            'linear-gradient(90deg, #F8C9BA 0%, #FFF1CB 34%, #A9B69A 68%, #C8D8D9 100%)',
        }}
      />

      <div className="mx-auto max-w-6xl px-4 py-2.5 sm:px-6 sm:py-3 lg:px-8">
        {/* Top row: Hand-painted Lost & Found wooden signboard + Nav + Sound + Home CTA */}
        <div className="flex items-center justify-between gap-2.5 sm:gap-3">
          <a
            href="/home"
            className="group flex min-w-0 items-center gap-2.5 text-left focus-visible:outline-[#592A35] sm:gap-3"
          >
            {/* Hand-painted watercolor Lost & Found hanging signboard crest */}
            <svg
              viewBox="0 0 54 48"
              className="h-9 w-10 shrink-0 transition-transform duration-200 group-hover:-rotate-2 sm:h-11 sm:w-12"
              aria-hidden="true"
            >
              <path
                d="M15 8 L27 3 L39 8"
                fill="none"
                stroke="#7A4C56"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="27" cy="3.5" r="2" fill="#B87579" />

              <path
                d="M6 12 Q27 7 48 12 Q51 26 47 39 Q27 44 7 39 Q3 25 6 12 Z"
                fill="#FFF1CB"
                stroke="#592A35"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <ellipse cx="14" cy="18" rx="6.5" ry="4" fill="#F8C9BA" opacity="0.65" />
              <ellipse cx="40" cy="32" rx="6" ry="3.8" fill="#A9B69A" opacity="0.45" />

              <path
                d="M10 15 Q27 11.5 44 15 L43.5 35.5 Q27 39 10.5 35.5 Z"
                fill="none"
                stroke="#B87579"
                strokeWidth="0.9"
                strokeDasharray="2.2 2"
              />

              <rect
                x="15"
                y="21"
                width="17"
                height="11.5"
                rx="1.8"
                fill="#FFF9EC"
                stroke="#592A35"
                strokeWidth="1.35"
              />
              <path
                d="M15.6 21.8 L23.5 27.4 L31.4 21.8"
                fill="none"
                stroke="#592A35"
                strokeWidth="1.2"
              />
              <circle cx="23.5" cy="26.8" r="2.1" fill="#B87579" />
              <path
                d="M34 29 C36 22 40 19 42 18"
                fill="none"
                stroke="#592A35"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <path
                d="M35.5 24 C34 21 36 18.5 38.5 20.2 C38 22.8 36.8 24 35.5 24 Z"
                fill="#A9B69A"
                stroke="#592A35"
                strokeWidth="0.95"
              />
            </svg>

            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="truncate font-serif text-[16px] leading-tight font-semibold tracking-tight text-[#592A35] sm:text-xl">
                  Lost &amp; Found
                </span>
                <span
                  className="hidden text-base leading-none text-[#9B545E] sm:inline"
                  style={{ fontFamily: 'var(--font-hand)' }}
                >
                  at Mallow&apos;s Counter
                </span>
              </div>
              <span className="block truncate text-[9px] font-medium tracking-[0.13em] text-[#7F4A55] sm:text-[10px] sm:tracking-[0.17em]">
                MALLOW&apos;S MISSING GARDEN<span className="hidden sm:inline"> · 404 POST OFFICE</span>
              </span>
            </div>
          </a>

          {/* Clean single-line editorial navigation */}
          <nav
            aria-label="Lost and Found navigation"
            className="hidden items-center gap-6 text-sm font-medium text-[#6B3A45] md:flex"
          >
            <a
              href="/home"
              className="whitespace-nowrap transition-colors hover:text-[#592A35]"
            >
              Village Home
            </a>
            <button
              type="button"
              onClick={onEnter3DVillage}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors hover:text-[#592A35]"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              3D Meadow
            </button>
          </nav>

          {/* Silent-by-default chime toggle + always-reachable home escape */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Mute storybook chimes' : 'Enable soft storybook chimes'}
              title={soundEnabled ? 'Mute chimes' : 'Turn on soft chimes'}
              className="inline-flex min-h-[38px] min-w-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#592A35]/20 bg-[#FFF1CB]/60 px-2.5 text-xs font-medium text-[#592A35] transition-colors hover:bg-[#FFF1CB] sm:min-h-[40px]"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4 shrink-0 text-[#7F4A55]" aria-hidden="true" />
              )}
              <span className="hidden lg:inline">{soundEnabled ? 'Chimes on' : 'Muted'}</span>
            </button>

            <a
              href="/home"
              className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-md bg-[#592A35] px-3 py-1.5 text-xs font-semibold text-[#FFF9EC] transition-colors duration-150 hover:bg-[#6E3643] sm:min-h-[40px] sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
            >
              <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Take me home</span>
            </a>
          </div>
        </div>

        {/* Dynamic hand-painted footpath & distance ledger strip driven by missing URL length */}
        <div className="mt-2.5 flex flex-col gap-2 border-t border-dashed border-[#592A35]/15 pt-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-2.5 text-xs text-[#6B3B45]">
            <span className="shrink-0 font-serif text-sm font-semibold text-[#592A35]">
              {profile.zoneTitle}
            </span>
            <span aria-hidden="true" className="hidden text-[#B87579] sm:inline">
              ·
            </span>
            <span className="hidden truncate text-[#784651] sm:inline">
              {profile.distanceCaption}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {/* Hand-painted watercolor footpath SVG that bends & lights more lanterns as path lengthens */}
            <svg
              viewBox="0 0 264 38"
              className="h-7 w-44 shrink-0 sm:w-52"
              role="img"
              aria-label={`Painted village trail with ${profile.lanternCount} guiding ${
                profile.lanternCount === 1 ? 'lantern' : 'lanterns'
              } for a ${profile.charCount}-character missing address`}
            >
              {/* Soft watercolor meadow washes under the inked trail */}
              <ellipse cx="48" cy="22" rx="34" ry="11" fill="#A9B69A" opacity="0.22" />
              <ellipse cx="142" cy="18" rx="44" ry="12" fill="#FFF1CB" opacity="0.65" />
              <ellipse cx="222" cy="21" rx="30" ry="11" fill="#F8C9BA" opacity="0.32" />

              {/* Starting cottage postmark dot */}
              <circle cx="14" cy="25" r="4.2" fill="#FFF9EC" stroke="#592A35" strokeWidth="1.4" />
              <circle cx="14" cy="25" r="1.6" fill="#A9B69A" />

              {/* Hand-inked winding garden trail */}
              <path
                d={pathD}
                fill="none"
                stroke="#B87579"
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity="0.32"
              />
              <path
                d={pathD}
                fill="none"
                stroke="#592A35"
                strokeWidth="1.45"
                strokeLinecap="round"
                strokeDasharray="4.5 3.5"
              />

              {/* Guiding brass lanterns along the trail (1, 2, or 3 based on path length) */}
              {lanternPositions.map((pt, index) => (
                <g key={index} transform={`translate(${pt.x}, ${pt.y})`}>
                  <circle cx="0" cy="0" r="6.8" fill="#FFF1CB" opacity="0.85" />
                  <circle cx="0" cy="0" r="3.4" fill="#F8C9BA" stroke="#592A35" strokeWidth="1.15" />
                  <circle cx="0" cy="0" r="1.2" fill="#FFF9EC" />
                </g>
              ))}

              {/* Destination marker: wildflower bud (short/medium) or brass compass star (long) */}
              {profile.tier === 'woods' ? (
                <g transform="translate(248, 17)">
                  <circle cx="0" cy="0" r="6.5" fill="#FFF1CB" stroke="#592A35" strokeWidth="1.2" />
                  <path
                    d="M0 -4.5 L1.3 -1.3 L4.5 0 L1.3 1.3 L0 4.5 L-1.3 1.3 L-4.5 0 L-1.3 -1.3 Z"
                    fill="#B87579"
                  />
                </g>
              ) : (
                <g transform="translate(245, 20)">
                  <circle cx="0" cy="0" r="5" fill="#F8C9BA" stroke="#592A35" strokeWidth="1.2" />
                  <circle cx="0" cy="0" r="1.8" fill="#FFF1CB" />
                </g>
              )}
            </svg>

            {/* Unboxed editorial tabular readout (zero pill clutter) */}
            <span className="whitespace-nowrap text-[11px] font-medium tabular-nums text-[#7C4B55]">
              {profile.charCount} {profile.charCount === 1 ? 'letter' : 'letters'} · {profile.segmentCount}{' '}
              {profile.segmentCount === 1 ? 'turn' : 'turns'}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
