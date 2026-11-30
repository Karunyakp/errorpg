import React, { useEffect, useState } from 'react';
import { BookOpen, Download, Flower2, MailOpen, RotateCw, Sprout } from 'lucide-react';
import { STORYBOOK_ARTWORK } from '../assets/artwork';
import type { LostParcelMetadata } from '../utils/routing';
import {
  getGrowthNarration,
  type RitualState,
} from '../utils/seedRitual';
import { PostalStamp } from './artwork/PostalStamp';

interface LostSeedExperienceProps {
  parcel: LostParcelMetadata;
  ritual: RitualState;
  onOpenLetter: () => void;
  onPlantSeed: () => void;
  onAdvanceGrowth: () => void;
  onCompleteImmediately: () => void;
  onOpenJournal: () => void;
}

/**
 * Centerpiece 5-step interactive sequence: The Lost Seed.
 * Step 1: Sealed illustrated envelope ("Open Mallow's letter")
 * Step 2: Envelope unfolds revealing the tiny seed + handwritten note
 * Step 3: Illustrated garden patch ready ("Plant the missing seed")
 * Step 4: Animated soil -> shoot -> tiny leaves -> stem -> blooming flower
 * Step 5: Reveal message, interactive Secret Garden Postcard, Secret Stamp & Journal unlock
 */
export const LostSeedExperience: React.FC<LostSeedExperienceProps> = ({
  parcel,
  ritual,
  onOpenLetter,
  onPlantSeed,
  onAdvanceGrowth,
  onCompleteImmediately,
  onOpenJournal,
}) => {
  const [postcardBack, setPostcardBack] = useState(false);
  const [postcardImgFailed, setPostcardImgFailed] = useState(false);

  // Progress smoothly through planting -> sprouting -> leafing -> bloomed
  useEffect(() => {
    if (
      ritual.step !== 'planting' &&
      ritual.step !== 'sprouting' &&
      ritual.step !== 'leafing'
    ) {
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const quickTimer = window.setTimeout(() => onCompleteImmediately(), 120);
      return () => window.clearTimeout(quickTimer);
    }

    const delayMs = ritual.step === 'planting' ? 850 : ritual.step === 'sprouting' ? 950 : 1050;
    const timer = window.setTimeout(() => {
      onAdvanceGrowth();
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [ritual.step, onAdvanceGrowth, onCompleteImmediately]);

  const handleDownloadPostcard = () => {
    const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="540" viewBox="0 0 840 540">
      <rect width="840" height="540" fill="#FFF9EC"/>
      <rect x="20" y="20" width="800" height="500" fill="#FFF9EC" stroke="#592A35" stroke-width="2.5"/>
      <rect x="30" y="30" width="780" height="480" fill="none" stroke="#B87579" stroke-width="1" stroke-dasharray="5 4"/>
      <text x="64" y="96" fill="#8E535C" font-family="Georgia, serif" font-size="16" letter-spacing="3">MALLOW'S MISSING GARDEN · SECRET POSTCARD</text>
      <text x="64" y="162" fill="#592A35" font-family="Georgia, serif" font-size="36" font-weight="600">Even lost things can lead to</text>
      <text x="64" y="208" fill="#592A35" font-family="Georgia, serif" font-size="36" font-weight="600">lovely discoveries.</text>
      <text x="64" y="274" fill="#6B3B45" font-family="Georgia, serif" font-size="22">Seed Bloomed: ${parcel.seedVariety}</text>
      <text x="64" y="314" fill="#6B3B45" font-family="Georgia, serif" font-size="19">Original Wandering Path: ${parcel.displayPath}</text>
      <text x="64" y="352" fill="#6B3B45" font-family="Georgia, serif" font-size="19">Village Sector: ${parcel.meadowSector} · Parcel ${parcel.parcelCode}</text>
      <line x1="64" y1="406" x2="500" y2="406" stroke="#B87579" stroke-width="1.2"/>
      <text x="64" y="450" fill="#592A35" font-family="Georgia, serif" font-style="italic" font-size="22">With warm paws and clover tea, — Mallow</text>
      <circle cx="690" cy="360" r="88" fill="#FFF1CB" stroke="#592A35" stroke-width="2" stroke-dasharray="4 3"/>
      <text x="690" y="352" text-anchor="middle" fill="#592A35" font-family="Georgia, serif" font-size="20" font-weight="700">404</text>
      <text x="690" y="378" text-anchor="middle" fill="#8E535C" font-family="Georgia, serif" font-size="13">BLOOM KEEPER</text>
    </svg>`;
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mallows-garden-postcard-${parcel.parcelCode.toLowerCase()}.svg`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const isGrowing =
    ritual.step === 'planting' ||
    ritual.step === 'sprouting' ||
    ritual.step === 'leafing';
  const isBloomed = ritual.step === 'bloomed';

  return (
    <section
      id="lost-seed-ritual"
      aria-labelledby="lost-seed-heading"
      className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 lg:px-8"
    >
      <div className="storybook-plate paper-grain overflow-hidden rounded-xl border border-[#592A35]/15 bg-[#FFF9EC]">
        {/* Section Header with quiet editorial progress steps */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#592A35]/10 bg-[#FFF1CB]/40 px-5 py-5 sm:flex-row sm:items-end sm:px-8">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] text-[#8E535C]">
              THE LOST SEED RITUAL
            </p>
            <h2
              id="lost-seed-heading"
              className="mt-1 font-serif text-2xl font-semibold text-[#592A35] sm:text-3xl"
            >
              A Returned Envelope From the Post Office
            </h2>
          </div>

          <ol
            aria-label="Seed ritual progress"
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#7C4B55]"
          >
            <li className={ritual.step === 'sealed' ? 'font-semibold text-[#592A35] underline decoration-[#B87579] underline-offset-4' : ''}>
              1. Sealed Letter
            </li>
            <span aria-hidden="true">·</span>
            <li className={ritual.step === 'opened' ? 'font-semibold text-[#592A35] underline decoration-[#B87579] underline-offset-4' : ''}>
              2. Discover Seed
            </li>
            <span aria-hidden="true">·</span>
            <li className={isGrowing ? 'font-semibold text-[#592A35] underline decoration-[#B87579] underline-offset-4' : ''}>
              3. Plant &amp; Grow
            </li>
            <span aria-hidden="true">·</span>
            <li className={isBloomed ? 'font-semibold text-[#592A35] underline decoration-[#B87579] underline-offset-4' : ''}>
              4. Secret Postcard
            </li>
          </ol>
        </div>

        {/* Screen-reader live announcement of ritual stage */}
        <p className="sr-only" role="status" aria-live="polite">
          {getGrowthNarration(ritual.step)}
        </p>

        {/* Interactive Stage Grid */}
        <div className="grid items-stretch gap-8 p-5 sm:p-8 lg:grid-cols-2 lg:gap-10">
          {/* LEFT STAGE: The Illustrated Envelope & Handwritten Note */}
          <div className="flex flex-col justify-between rounded-lg border border-[#592A35]/12 bg-[#FFF1CB]/35 p-5 sm:p-6">
            <div>
              <p className="text-xs font-medium text-[#7C4B55]">
                Returned Mail · {parcel.parcelCode}
              </p>

              {/* Animated SVG Illustrated Envelope */}
              <div className="my-5 flex justify-center">
                <svg
                  viewBox="0 0 360 250"
                  className="h-auto w-full max-w-[330px] overflow-visible drop-shadow-[0_10px_20px_rgba(89,42,53,0.12)]"
                  role="img"
                  aria-label={
                    ritual.step === 'sealed'
                      ? 'Cream cotton envelope sealed with a muted rose wax botanical stamp'
                      : 'Opened cream envelope revealing Mallow’s handwritten letter and a glowing garden seed'
                  }
                >
                  {/* Envelope back body */}
                  <rect
                    x="30"
                    y="82"
                    width="300"
                    height="152"
                    rx="8"
                    fill="#F5E4C8"
                    stroke="#592A35"
                    strokeWidth="2.2"
                  />

                  {/* Opened top flap renders BEHIND the rising note card so text is never obscured */}
                  {ritual.step !== 'sealed' && (
                    <path
                      d="M 30 88 L 180 14 L 330 88 Z"
                      fill="#EBD4B2"
                      stroke="#592A35"
                      strokeWidth="2.2"
                      strokeLinejoin="round"
                    />
                  )}

                  {/* Rising handwritten note card once envelope opens */}
                  <g
                    style={{
                      transform:
                        ritual.step === 'sealed'
                          ? 'translateY(34px)'
                          : 'translateY(-38px)',
                      opacity: ritual.step === 'sealed' ? 0 : 1,
                      transition: 'transform 520ms cubic-bezier(0.16, 1, 0.3, 1), opacity 380ms ease',
                    }}
                  >
                    <rect
                      x="54"
                      y="64"
                      width="252"
                      height="136"
                      rx="5"
                      fill="#FFF9EC"
                      stroke="#B87579"
                      strokeWidth="1.6"
                    />
                    {/* Decorative corner leaf flourish */}
                    <path
                      d="M 68 82 Q 78 74 88 82 Q 78 88 68 82 Z"
                      fill="#A9B69A"
                      stroke="#592A35"
                      strokeWidth="1"
                    />
                    <text
                      x="180"
                      y="102"
                      textAnchor="middle"
                      fill="#592A35"
                      fontFamily="Caveat, cursive"
                      fontSize="21"
                      fontWeight="600"
                    >
                      Every lost page leaves a
                    </text>
                    <text
                      x="180"
                      y="126"
                      textAnchor="middle"
                      fill="#592A35"
                      fontFamily="Caveat, cursive"
                      fontSize="21"
                      fontWeight="600"
                    >
                      little seed behind.
                    </text>
                    <text
                      x="180"
                      y="151"
                      textAnchor="middle"
                      fill="#8E535C"
                      fontFamily="Caveat, cursive"
                      fontSize="19"
                    >
                      Would you help me plant it?
                    </text>

                    {/* Tiny glowing botanical seed resting on the note (moves out when planted) */}
                    <g
                      style={{
                        transform:
                          ritual.step === 'opened'
                            ? 'translate(0px, 0px) scale(1)'
                            : 'translate(75px, 48px) scale(0.4)',
                        opacity: ritual.step === 'opened' ? 1 : 0,
                        transition: 'transform 450ms ease, opacity 350ms ease',
                      }}
                    >
                      <circle cx="180" cy="176" r="15" fill="#FFF1CB" opacity="0.85" />
                      <path
                        d="M 180 164 C 173 171, 173 182, 180 187 C 187 182, 187 171, 180 164 Z"
                        fill="#8C5845"
                        stroke="#592A35"
                        strokeWidth="1.8"
                      />
                      <path
                        d="M 180 168 C 178 173, 178 179, 180 183"
                        fill="none"
                        stroke="#FFF1CB"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                      />
                    </g>
                  </g>

                  {/* Envelope front side & bottom folds */}
                  <path
                    d="M 30 88 L 180 176 L 330 88 L 330 226 C 330 230, 326 234, 322 234 L 38 234 C 34 234, 30 230, 30 226 Z"
                    fill="#FFF9EC"
                    stroke="#592A35"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 32 232 L 146 154 M 328 232 L 214 154"
                    stroke="#592A35"
                    strokeWidth="1.4"
                    opacity="0.45"
                  />

                  {/* Closed top triangular flap & wax seal (only when sealed) */}
                  {ritual.step === 'sealed' && (
                    <g>
                      <path
                        d="M 30 88 L 180 178 L 330 88 Z"
                        fill="#FFF1CB"
                        stroke="#592A35"
                        strokeWidth="2.2"
                        strokeLinejoin="round"
                      />
                      <circle
                        cx="180"
                        cy="168"
                        r="21"
                        fill="#B87579"
                        stroke="#592A35"
                        strokeWidth="2"
                      />
                      <circle
                        cx="180"
                        cy="168"
                        r="15"
                        fill="none"
                        stroke="#FFF1CB"
                        strokeWidth="1.2"
                        strokeDasharray="2 2"
                      />
                      <circle cx="180" cy="164" r="3.2" fill="#FFF1CB" />
                      <circle cx="176" cy="170" r="3" fill="#FFF1CB" />
                      <circle cx="184" cy="170" r="3" fill="#FFF1CB" />
                      <circle cx="180" cy="168" r="2.2" fill="#592A35" />
                    </g>
                  )}
                </svg>
              </div>
            </div>

            {/* Handwritten Note Text & Action Button */}
            <div className="space-y-4">
              {ritual.step === 'sealed' ? (
                <>
                  <p className="text-sm leading-relaxed text-[#6B3B45]">
                    Mallow pulled a small cream envelope from the returned-mail cubby. Something rattles softly inside.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenLetter}
                    className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#592A35] px-5 py-3 text-sm font-semibold text-[#FFF9EC] transition-colors duration-150 hover:bg-[#6E3643] sm:w-auto"
                  >
                    <MailOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Open Mallow&apos;s letter</span>
                  </button>
                </>
              ) : (
                <div className="space-y-3">
                  <blockquote className="rounded-md border border-[#B87579]/30 bg-[#FFF9EC] px-4 py-3.5">
                    <p
                      className="text-2xl leading-snug font-semibold text-[#592A35]"
                      style={{ fontFamily: 'var(--font-hand)' }}
                    >
                      &ldquo;Every lost page leaves a little seed behind. Would you help me plant it?&rdquo;
                    </p>
                    <footer className="mt-1 text-xs text-[#7C4B55]">
                      — Mallow, Keeper of the Lost Garden · {parcel.seedVariety}
                    </footer>
                  </blockquote>

                  {ritual.step === 'opened' && (
                    <p className="text-xs text-[#6B3B45]">
                      The warm patch of garden soil on the right is freshly turned and waiting for your seed.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT STAGE: Illustrated Garden Patch & Growing Animation */}
          <div className="flex flex-col justify-between rounded-lg border border-[#592A35]/12 bg-[#C8D8D9]/22 p-5 sm:p-6">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-[#6B3B45]">
                <span>Village Garden Patch · {parcel.meadowSector}</span>
                <span className="tabular-nums font-medium text-[#592A35]">
                  Stage {ritual.growthStage}/4
                </span>
              </div>

              {/* Illustrated Interactive Soil & Botanical Growth SVG */}
              <div className="my-4 flex justify-center">
                <svg
                  viewBox="0 0 380 270"
                  className="h-auto w-full max-w-[360px]"
                  role="img"
                  aria-label={getGrowthNarration(ritual.step)}
                >
                  <defs>
                    <linearGradient id="gardenSky" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#D7E5E6" />
                      <stop offset="68%" stopColor="#FFF6DF" />
                      <stop offset="100%" stopColor="#FFF1CB" />
                    </linearGradient>
                    <linearGradient id="soilMound" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#9A7262" />
                      <stop offset="100%" stopColor="#6D4B43" />
                    </linearGradient>
                  </defs>

                  {/* Soft arched storybook window backdrop */}
                  <rect
                    x="10"
                    y="10"
                    width="360"
                    height="250"
                    rx="14"
                    fill="url(#gardenSky)"
                    stroke="#592A35"
                    strokeWidth="1.8"
                  />

                  {/* Soft sunlit halo behind blooming flower */}
                  <circle
                    cx="190"
                    cy="92"
                    r={isBloomed ? 64 : ritual.growthStage >= 3 ? 38 : 20}
                    fill="#FFF1CB"
                    opacity={isBloomed ? 0.85 : 0.45}
                    style={{ transition: 'r 600ms ease, opacity 500ms ease' }}
                  />

                  {/* Background sage hill & miniature fence */}
                  <path
                    d="M 11 196 Q 110 172 195 190 T 369 186 L 369 258 L 11 258 Z"
                    fill="#C3CFB4"
                  />
                  <g stroke="#8C5845" strokeWidth="1.6" fill="#EAD7BC" opacity="0.85">
                    <rect x="42" y="166" width="8" height="32" rx="2" />
                    <rect x="70" y="164" width="8" height="34" rx="2" />
                    <rect x="302" y="164" width="8" height="34" rx="2" />
                    <rect x="330" y="166" width="8" height="32" rx="2" />
                    <line x1="36" y1="176" x2="86" y2="176" />
                    <line x1="296" y1="176" x2="344" y2="176" />
                  </g>

                  {/* Tiny border strawberries & toadstool */}
                  <g transform="translate(46, 200)">
                    <path d="M 4 22 C 6 10, 26 10, 28 22 Z" fill="#C96B70" stroke="#592A35" strokeWidth="1.5" />
                    <rect x="13" y="22" width="6" height="12" rx="2" fill="#FFF9EC" stroke="#592A35" strokeWidth="1.4" />
                    <circle cx="12" cy="16" r="1.8" fill="#FFF9EC" />
                    <circle cx="20" cy="17" r="1.5" fill="#FFF9EC" />
                  </g>
                  <g transform="translate(302, 206)">
                    <path d="M 10 18 Q 16 4 24 14 Q 16 20 10 18 Z" fill="#A9B69A" stroke="#592A35" strokeWidth="1.2" />
                    <path
                      d="M 24 14 C 20 14, 18 19, 20 23 C 22 26, 24 28, 24 28 C 24 28, 26 26, 28 23 C 30 19, 28 14, 24 14 Z"
                      fill="#C96B70"
                      stroke="#592A35"
                      strokeWidth="1.3"
                    />
                  </g>

                  {/* Falling / buried seed animation (Stage 1) */}
                  <g
                    style={{
                      transform:
                        ritual.growthStage === 0
                          ? 'translateY(-40px) scale(0.9)'
                          : 'translateY(0px) scale(1)',
                      opacity: ritual.growthStage === 1 ? 1 : 0,
                      transition: 'transform 650ms cubic-bezier(0.2, 0.9, 0.3, 1), opacity 320ms ease',
                    }}
                  >
                    <path
                      d="M 190 194 C 183 200, 183 211, 190 216 C 197 211, 197 200, 190 194 Z"
                      fill="#FFF1CB"
                      stroke="#592A35"
                      strokeWidth="1.8"
                    />
                  </g>

                  {/* Growing Stem (Stage 2 -> 4) */}
                  <path
                    d={
                      ritual.growthStage >= 3
                        ? 'M 190 214 C 188 176, 194 142, 190 102'
                        : 'M 190 214 C 189 198, 192 184, 190 172'
                    }
                    fill="none"
                    stroke="#5B724E"
                    strokeWidth="5"
                    strokeLinecap="round"
                    style={{
                      opacity: ritual.growthStage >= 2 ? 1 : 0,
                      transition: 'opacity 420ms ease',
                    }}
                  />

                  {/* Small Green Shoot Cotyledons (Stage 2+) */}
                  <g
                    style={{
                      transformOrigin: '190px 186px',
                      transform: ritual.growthStage >= 2 ? 'scale(1)' : 'scale(0.1)',
                      opacity: ritual.growthStage >= 2 ? 1 : 0,
                      transition: 'transform 520ms cubic-bezier(0.16, 1, 0.3, 1), opacity 360ms ease',
                    }}
                  >
                    <path
                      d="M 190 186 C 172 182, 162 170, 168 164 C 176 159, 186 171, 190 182 Z"
                      fill="#A9B69A"
                      stroke="#592A35"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M 190 184 C 208 180, 218 168, 212 162 C 204 157, 194 169, 190 180 Z"
                      fill="#A9B69A"
                      stroke="#592A35"
                      strokeWidth="1.6"
                    />
                  </g>

                  {/* Full Botanical Leaves & Bud (Stage 3+) */}
                  <g
                    style={{
                      transformOrigin: '190px 154px',
                      transform: ritual.growthStage >= 3 ? 'scale(1)' : 'scale(0.15)',
                      opacity: ritual.growthStage >= 3 ? 1 : 0,
                      transition: 'transform 560ms cubic-bezier(0.16, 1, 0.3, 1), opacity 380ms ease',
                    }}
                  >
                    <path
                      d="M 190 154 C 158 150, 144 130, 154 122 C 166 116, 182 132, 190 148 Z"
                      fill="#95A884"
                      stroke="#592A35"
                      strokeWidth="1.7"
                    />
                    <path
                      d="M 190 148 C 222 144, 236 124, 226 116 C 214 110, 198 126, 190 142 Z"
                      fill="#A9B69A"
                      stroke="#592A35"
                      strokeWidth="1.7"
                    />
                    {/* Midrib leaf veins */}
                    <path d="M 188 150 L 160 128" stroke="#592A35" strokeWidth="1.1" opacity="0.6" />
                    <path d="M 192 144 L 220 122" stroke="#592A35" strokeWidth="1.1" opacity="0.6" />
                  </g>

                  {/* Radiant Fairytale Blooming Flower (Stage 4) */}
                  <g
                    className={isBloomed ? 'animate-gentle-sway' : ''}
                    style={{
                      transformOrigin: '190px 98px',
                      transform: isBloomed ? 'scale(1)' : 'scale(0.08)',
                      opacity: isBloomed ? 1 : 0,
                      transition: 'transform 680ms cubic-bezier(0.16, 1, 0.3, 1), opacity 420ms ease',
                    }}
                  >
                    {Array.from({ length: parcel.petalCount }).map((_, idx) => {
                      const angle = (360 / parcel.petalCount) * idx;
                      return (
                        <g key={idx} transform={`rotate(${angle} 190 96)`}>
                          <ellipse
                            cx="190"
                            cy="66"
                            rx="18"
                            ry="28"
                            fill={parcel.flowerColorHex}
                            stroke="#592A35"
                            strokeWidth="1.8"
                          />
                          <path
                            d="M 190 86 L 190 60"
                            stroke={parcel.flowerAccentHex}
                            strokeWidth="1.2"
                            opacity="0.55"
                          />
                        </g>
                      );
                    })}
                    {/* Golden nectar core */}
                    <circle
                      cx="190"
                      cy="96"
                      r="16"
                      fill="#FFF1CB"
                      stroke="#592A35"
                      strokeWidth="1.9"
                    />
                    <circle cx="185" cy="92" r="2.2" fill="#B87579" />
                    <circle cx="195" cy="92" r="2.2" fill="#B87579" />
                    <circle cx="190" cy="100" r="2.2" fill="#B87579" />

                    {/* Soft sparkle dewdrops */}
                    <circle cx="132" cy="72" r="3" fill="#FFF9EC" stroke="#B87579" strokeWidth="1.1" />
                    <circle cx="248" cy="76" r="2.5" fill="#FFF9EC" stroke="#B87579" strokeWidth="1.1" />
                    <circle cx="152" cy="46" r="2" fill="#FFF1CB" />
                  </g>

                  {/* Foreground rich garden soil mound */}
                  <path
                    d="M 96 226 C 118 198, 262 198, 284 226 C 296 240, 282 256, 262 256 L 118 256 C 98 256, 84 240, 96 226 Z"
                    fill="url(#soilMound)"
                    stroke="#592A35"
                    strokeWidth="2"
                  />
                  {/* Pebbles & soil texture */}
                  <ellipse cx="146" cy="232" rx="6" ry="3.5" fill="#C9A896" opacity="0.6" />
                  <ellipse cx="228" cy="228" rx="7" ry="3.5" fill="#592A35" opacity="0.28" />
                  <ellipse cx="186" cy="242" rx="8" ry="3.5" fill="#592A35" opacity="0.22" />
                </svg>
              </div>
            </div>

            {/* Garden Patch Controls */}
            <div className="space-y-3">
              {ritual.step === 'sealed' && (
                <p className="text-sm text-[#6B3B45]">
                  Open Mallow&apos;s wax-sealed envelope first to discover the seed waiting to be planted here.
                </p>
              )}

              {ritual.step === 'opened' && (
                <button
                  type="button"
                  onClick={onPlantSeed}
                  className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#592A35] px-5 py-3 text-sm font-semibold text-[#FFF9EC] transition-colors duration-150 hover:bg-[#6E3643] sm:w-auto"
                >
                  <Sprout className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Plant the missing seed</span>
                </button>
              )}

              {isGrowing && (
                <div className="flex items-center gap-2.5 rounded-md border border-[#A9B69A] bg-[#FFF9EC] px-4 py-3 text-sm text-[#425335]">
                  <Flower2 className="h-4 w-4 shrink-0 text-[#6A8059]" aria-hidden="true" />
                  <span>{getGrowthNarration(ritual.step)}</span>
                </div>
              )}

              {isBloomed && (
                <div className="space-y-3">
                  <p className="font-serif text-xl font-semibold text-[#592A35]">
                    &ldquo;Even lost things can lead to lovely discoveries.&rdquo;
                  </p>
                  <p className="text-sm text-[#6B3B45]">
                    Your <strong className="font-semibold text-[#592A35]">{parcel.seedVariety}</strong> is in full bloom. Mallow has tucked a secret garden postcard and illustrated stamp into your satchel below.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* STEP 5 REVEAL: Mallow's Secret Garden Postcard + Secret Illustrated Stamp + Hidden Journal Unlock */}
        {isBloomed && (
          <div className="border-t border-[#592A35]/12 bg-[#FFF1CB]/45 p-5 sm:p-8">
            <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
              {/* Interactive Flippable Secret Garden Postcard */}
              <div className="storybook-plate overflow-hidden rounded-lg border border-[#592A35]/20 bg-[#FFF9EC]">
                {!postcardBack ? (
                  <div className="grid sm:grid-cols-[0.95fr_1.05fr]">
                    <div className="relative min-h-[220px] overflow-hidden bg-[#FFF1CB]">
                      {!postcardImgFailed ? (
                        <img
                          src={STORYBOOK_ARTWORK.gardenPostcard}
                          alt="Watercolor botanical postcard of an apricot rose and bellflower blooming out of a cream envelope among wild strawberries"
                          referrerPolicy="no-referrer"
                          onError={() => setPostcardImgFailed(true)}
                          className="absolute inset-y-0 left-0 h-full w-[225%] max-w-none object-cover object-left"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center p-6 text-center font-serif text-sm text-[#592A35]">
                          {parcel.seedVariety}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col justify-between p-5">
                      <div>
                        <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8E535C]">
                          SECRET GARDEN POSTCARD
                        </p>
                        <h3 className="mt-1.5 font-serif text-xl font-semibold text-[#592A35]">
                          Even lost things can lead to lovely discoveries.
                        </h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-[#6B3B45]">
                          Grown from <span className="font-medium text-[#592A35]">{parcel.displayPath}</span> in {parcel.meadowSector}.
                        </p>
                      </div>
                      <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#592A35]/10 pt-4">
                        <button
                          type="button"
                          onClick={() => setPostcardBack(true)}
                          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md border border-[#592A35]/25 bg-[#FFF1CB]/70 px-3.5 py-2 text-xs font-semibold text-[#592A35] transition-colors hover:bg-[#FFF1CB]"
                        >
                          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Read back of postcard</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadPostcard}
                          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md bg-[#592A35] px-3.5 py-2 text-xs font-semibold text-[#FFF9EC] transition-colors hover:bg-[#6E3643]"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Keep postcard</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-6">
                    <div className="grid gap-6 sm:grid-cols-[1.2fr_0.8fr] sm:divide-x sm:divide-[#592A35]/15">
                      <div className="space-y-3 sm:pr-4">
                        <p
                          className="text-2xl leading-snug text-[#592A35]"
                          style={{ fontFamily: 'var(--font-hand)' }}
                        >
                          Dearest Traveller,
                        </p>
                        <p
                          className="text-xl leading-relaxed text-[#6B3B45]"
                          style={{ fontFamily: 'var(--font-hand)' }}
                        >
                          Thank you for pausing in our little lost village and planting the {parcel.seedVariety}. Whenever a path goes missing on the wide map, our post office keeps a lantern lit for you.
                        </p>
                        <p
                          className="text-xl font-semibold text-[#592A35]"
                          style={{ fontFamily: 'var(--font-hand)' }}
                        >
                          — Mallow &amp; Barnaby Bear
                        </p>
                      </div>
                      <div className="flex flex-col justify-between sm:pl-5">
                        <div className="space-y-2 text-xs text-[#7C4B55]">
                          <p className="font-semibold text-[#592A35]">POSTMARKED</p>
                          <p>{parcel.meadowSector}</p>
                          <p>Parcel {parcel.parcelCode}</p>
                          <p className="break-all text-[#592A35]">{parcel.displayPath}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPostcardBack(false)}
                          className="mt-5 inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 self-start rounded-md border border-[#592A35]/25 bg-[#FFF1CB]/70 px-3.5 py-2 text-xs font-semibold text-[#592A35] hover:bg-[#FFF1CB]"
                        >
                          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Flip to artwork</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Secret Illustrated Stamp + Hidden Garden Journal Unlock */}
              <div className="space-y-5">
                <PostalStamp variant="secret-bloom" />

                <div className="space-y-2">
                  <h3 className="font-serif text-xl font-semibold text-[#592A35]">
                    Mallow&apos;s Hidden Garden Journal Is Open
                  </h3>
                  <p className="text-sm leading-relaxed text-[#6B3B45]">
                    Your blooming flower unlocked the keeper&apos;s field notes—recording lost webpages that drifted into the meadow and secrets tucked behind the village toadstools.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onOpenJournal}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-[#592A35] px-5 py-2.5 text-sm font-semibold text-[#FFF9EC] transition-colors hover:bg-[#6E3643]"
                  >
                    <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Open Hidden Garden Journal</span>
                  </button>
                  <a
                    href="/"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#592A35]/25 bg-[#FFF9EC] px-4 py-2.5 text-sm font-semibold text-[#592A35] transition-colors hover:bg-[#FFF1CB]"
                  >
                    <span>Return to Village Home</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
