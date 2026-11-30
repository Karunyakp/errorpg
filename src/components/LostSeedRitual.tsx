import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Download,
  Flower2,
  GripHorizontal,
  Home,
  MailOpen,
  RotateCw,
  Sprout,
} from 'lucide-react';
import { STORYBOOK_ARTWORK } from '../assets/artwork';
import { extractLostSeedSegment, type LostParcelMetadata } from '../utils/routing';
import { getGrowthNarration, type RitualState } from '../utils/seedRitual';
import { PostalStamp } from './artwork/PostalStamp';

interface LostSeedRitualProps {
  requestedPath: string;
  parcel: LostParcelMetadata;
  ritual: RitualState;
  onOpenLetter: () => void;
  onPlantSeed: () => void;
  onAdvanceGrowth: () => void;
  onCompleteImmediately: () => void;
  onOpenJournal: () => void;
}

/**
 * Interactive Drag-and-Drop "Lost Seed Ritual" for NotFoundExperience.
 * Visitors drag a hand-painted "lost seed" (representing the missing URL
 * segment) into the illustrated garden soil slot, triggering an organic
 * multi-stage plant growth animation that blooms and reveals a 'Home' link
 * unfurling right out of the grown flower.
 *
 * Supports native HTML5 Drag & Drop, Pointer drag (mouse & touch with a live
 * floating seed ghost), and full keyboard/button planting accessibility.
 */
export const LostSeedRitual: React.FC<LostSeedRitualProps> = ({
  requestedPath,
  parcel,
  ritual,
  onOpenLetter,
  onPlantSeed,
  onAdvanceGrowth,
  onCompleteImmediately,
  onOpenJournal,
}) => {
  const seedInfo = useMemo(() => extractLostSeedSegment(requestedPath), [requestedPath]);
  const [postcardBack, setPostcardBack] = useState(false);
  const [postcardImgFailed, setPostcardImgFailed] = useState(false);

  // Drag-and-drop & pointer-drag visual state
  const [isDragging, setIsDragging] = useState(false);
  const [isOverSlot, setIsOverSlot] = useState(false);
  const [pointerGhost, setPointerGhost] = useState<{ x: number; y: number } | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const pointerActiveRef = useRef(false);
  const dragStartPosRef = useRef<{ x: number; y: number } | null>(null);

  const isPlanted = ritual.growthStage >= 1;
  const isGrowing =
    ritual.step === 'planting' ||
    ritual.step === 'sprouting' ||
    ritual.step === 'leafing';
  const isBloomed = ritual.step === 'bloomed';

  // Progress smoothly through planting -> sprouting -> leafing -> bloomed
  useEffect(() => {
    if (!isGrowing) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const quickTimer = window.setTimeout(() => onCompleteImmediately(), 120);
      return () => window.clearTimeout(quickTimer);
    }

    const delayMs = ritual.step === 'planting' ? 750 : ritual.step === 'sprouting' ? 850 : 950;
    const timer = window.setTimeout(() => {
      onAdvanceGrowth();
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [isGrowing, ritual.step, onAdvanceGrowth, onCompleteImmediately]);

  const checkPointOverSlot = useCallback((clientX: number, clientY: number): boolean => {
    const el = slotRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    const pad = 14;
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    );
  }, []);

  // Pointer drag listeners (works cleanly across touchscreens, trackpads & mice)
  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!pointerActiveRef.current) return;
      setPointerGhost({ x: e.clientX, y: e.clientY });
      setIsOverSlot(checkPointOverSlot(e.clientX, e.clientY));
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!pointerActiveRef.current) return;
      pointerActiveRef.current = false;
      const droppedOnSlot = checkPointOverSlot(e.clientX, e.clientY);
      setIsDragging(false);
      setIsOverSlot(false);
      setPointerGhost(null);
      dragStartPosRef.current = null;
      if (droppedOnSlot && !isPlanted) {
        onPlantSeed();
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDragging, isPlanted, checkPointOverSlot, onPlantSeed]);

  const handleSeedPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPlanted || e.button !== 0) return;
    // Allow native HTML5 drag on desktop mouse while supporting touch/pen pointer drag
    if (e.pointerType === 'mouse') return;
    pointerActiveRef.current = true;
    dragStartPosRef.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
    setPointerGhost({ x: e.clientX, y: e.clientY });
  };

  // Native HTML5 Drag & Drop handlers (desktop mouse & automated dragTo)
  const handleHtmlDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    if (isPlanted) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData('text/plain', seedInfo.segment);
    e.dataTransfer.effectAllowed = 'move';
    setIsDragging(true);
  };

  const handleHtmlDragEnd = () => {
    setIsDragging(false);
    setIsOverSlot(false);
  };

  const handleSlotDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (isPlanted) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!isOverSlot) setIsOverSlot(true);
  };

  const handleSlotDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (slotRef.current && !slotRef.current.contains(e.relatedTarget as Node | null)) {
      setIsOverSlot(false);
    }
  };

  const handleSlotDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    setIsOverSlot(false);
    if (!isPlanted) {
      onPlantSeed();
    }
  };

  const handleDownloadPostcard = () => {
    const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="540" viewBox="0 0 840 540">
      <rect width="840" height="540" fill="#FFF9EC"/>
      <rect x="20" y="20" width="800" height="500" fill="#FFF9EC" stroke="#592A35" stroke-width="2.5"/>
      <rect x="30" y="30" width="780" height="480" fill="none" stroke="#B87579" stroke-width="1" stroke-dasharray="5 4"/>
      <text x="64" y="96" fill="#8E535C" font-family="Georgia, serif" font-size="16" letter-spacing="3">MALLOW'S MISSING GARDEN · SECRET POSTCARD</text>
      <text x="64" y="162" fill="#592A35" font-family="Georgia, serif" font-size="36" font-weight="600">Even lost things can lead to</text>
      <text x="64" y="208" fill="#592A35" font-family="Georgia, serif" font-size="36" font-weight="600">lovely discoveries.</text>
      <text x="64" y="274" fill="#6B3B45" font-family="Georgia, serif" font-size="22">Lost Seed Planted: ${seedInfo.segment} (${parcel.seedVariety})</text>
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
              THE LOST SEED RITUAL · DRAG TO GROW YOUR WAY HOME
            </p>
            <h2
              id="lost-seed-heading"
              className="mt-1 font-serif text-2xl font-semibold text-[#592A35] sm:text-3xl"
            >
              Plant the Missing Seed in Mallow&apos;s Garden Slot
            </h2>
          </div>

          <ol
            aria-label="Seed ritual progress"
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#7C4B55]"
          >
            <li
              className={
                !isPlanted
                  ? 'font-semibold text-[#592A35] underline decoration-[#B87579] underline-offset-4'
                  : ''
              }
            >
              1. Pick Up Lost Seed
            </li>
            <span aria-hidden="true">·</span>
            <li
              className={
                isGrowing
                  ? 'font-semibold text-[#592A35] underline decoration-[#B87579] underline-offset-4'
                  : ''
              }
            >
              2. Grow the Vine
            </li>
            <span aria-hidden="true">·</span>
            <li
              className={
                isBloomed
                  ? 'font-semibold text-[#592A35] underline decoration-[#B87579] underline-offset-4'
                  : ''
              }
            >
              3. Follow Bloomed Home Link
            </li>
          </ol>
        </div>

        {/* Screen-reader live announcement of ritual stage */}
        <p className="sr-only" role="status" aria-live="polite">
          {getGrowthNarration(ritual.step)}
        </p>

        {/* Interactive Two-Stage Drag-and-Drop Workbench */}
        <div className="grid items-stretch gap-8 p-5 sm:p-8 lg:grid-cols-2 lg:gap-10">
          {/* LEFT STAGE: Draggable Lost Seed Tray + Mallow's Returned Letter */}
          <div className="flex flex-col justify-between gap-6 rounded-lg border border-[#592A35]/12 bg-[#FFF1CB]/35 p-5 sm:p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs text-[#7C4B55]">
                <span>Lost-Letter Seed Tray · {parcel.parcelCode}</span>
                <span className="font-mono text-[#592A35]">{seedInfo.parentTrail}</span>
              </div>

              {/* Tactile Draggable Lost Seed Card */}
              <div className="rounded-lg border border-dashed border-[#B87579]/55 bg-[#FFF9EC] p-4 sm:p-5">
                <p className="text-xs font-semibold tracking-[0.12em] text-[#8E535C]">
                  {isPlanted
                    ? 'LOST SEED PLANTED IN THE GARDEN SLOT'
                    : 'DRAG THIS LOST SEED INTO THE GARDEN SLOT →'}
                </p>

                <div className="mt-3.5 flex flex-col items-center justify-center py-2">
                  {!isPlanted ? (
                    <div
                      data-testid="lost-seed-token"
                      draggable
                      onDragStart={handleHtmlDragStart}
                      onDragEnd={handleHtmlDragEnd}
                      onPointerDown={handleSeedPointerDown}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onPlantSeed();
                        }
                      }}
                      aria-label={`Drag lost seed for ${seedInfo.segment} into the garden slot, or press Enter to plant`}
                      title={`Drag "${seedInfo.segment}" into the garden soil slot`}
                      className={`group flex touch-none select-none items-center gap-3.5 rounded-xl border-2 border-[#592A35] bg-[#FFF1CB] px-4 py-3 shadow-[0_8px_18px_rgba(89,42,53,0.14)] transition-all duration-200 ${
                        isDragging
                          ? 'scale-95 cursor-grabbing opacity-55'
                          : 'cursor-grab hover:-translate-y-0.5 hover:shadow-[0_12px_22px_rgba(89,42,53,0.2)]'
                      }`}
                    >
                      {/* Hand-inked watercolor lost seed SVG */}
                      <svg
                        viewBox="0 0 54 62"
                        className="h-12 w-11 shrink-0 transition-transform duration-200 group-hover:rotate-[-6deg]"
                        aria-hidden="true"
                      >
                        <circle cx="27" cy="34" r="22" fill="#F8C9BA" opacity="0.45" />
                        {/* Tiny sprout tip */}
                        <path
                          d="M27 14 C22 8, 17 10, 18 15 C20 17, 24 16, 27 14 Z"
                          fill="#A9B69A"
                          stroke="#592A35"
                          strokeWidth="1.4"
                        />
                        <path
                          d="M27 14 C32 7, 38 9, 36 14 C34 17, 30 16, 27 14 Z"
                          fill="#A9B69A"
                          stroke="#592A35"
                          strokeWidth="1.4"
                        />
                        {/* Teardrop botanical seed shell */}
                        <path
                          d="M27 14 C15 24, 14 44, 27 54 C40 44, 39 24, 27 14 Z"
                          fill="#8C5845"
                          stroke="#592A35"
                          strokeWidth="2"
                        />
                        {/* Painted cream botanical highlight & stripes */}
                        <path
                          d="M23 23 C19 31, 20 41, 25 48"
                          fill="none"
                          stroke="#FFF1CB"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                        <circle cx="31" cy="34" r="2.2" fill="#F8C9BA" />
                        <circle cx="28" cy="41" r="1.6" fill="#FFF1CB" />
                      </svg>

                      <div className="min-w-0 text-left">
                        <span className="block text-[10px] font-semibold tracking-[0.14em] text-[#8E535C]">
                          LOST URL SEED
                        </span>
                        <span
                          className="block truncate text-2xl leading-tight font-semibold text-[#592A35]"
                          style={{ fontFamily: 'var(--font-hand)' }}
                        >
                          /{seedInfo.displaySegment}
                        </span>
                        <span className="block text-[11px] text-[#6B3B45]">
                          {parcel.seedVariety}
                        </span>
                      </div>

                      <GripHorizontal
                        className="ml-1 h-4 w-4 shrink-0 text-[#8E535C]"
                        aria-hidden="true"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5 py-3 text-sm text-[#425335]">
                      <Sprout className="h-4 w-4 shrink-0 text-[#6A8059]" aria-hidden="true" />
                      <span>
                        Seed <strong className="font-mono text-[#592A35]">/{seedInfo.displaySegment}</strong> is rooted in {parcel.meadowSector}.
                      </span>
                    </div>
                  )}
                </div>

                {!isPlanted && (
                  <p className="mt-2 text-center text-xs text-[#7C4B55]">
                    Grab and drop the seed onto the soil patch on the right — or press <kbd className="rounded border border-[#592A35]/20 bg-[#FFF1CB]/60 px-1.5 py-0.5 font-sans text-[11px] text-[#592A35]">Enter</kbd> to plant.
                  </p>
                )}
              </div>

              {/* Compact Interactive Wax-Sealed Envelope Note from Mallow */}
              <div className="rounded-lg border border-[#592A35]/12 bg-[#FFF9EC]/85 p-4">
                {ritual.step === 'sealed' ? (
                  <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="space-y-1">
                      <p className="font-serif text-base font-semibold text-[#592A35]">
                        Mallow&apos;s Wax-Sealed Dispatch
                      </p>
                      <p className="text-xs leading-relaxed text-[#6B3B45]">
                        Want to read the note wrapped around this lost seed first?
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenLetter}
                      className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-[#592A35]/25 bg-[#FFF1CB]/70 px-3.5 py-2 text-xs font-semibold text-[#592A35] transition-colors hover:bg-[#FFF1CB]"
                    >
                      <MailOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Open Mallow&apos;s letter</span>
                    </button>
                  </div>
                ) : (
                  <blockquote className="space-y-1">
                    <p
                      className="text-2xl leading-snug font-semibold text-[#592A35]"
                      style={{ fontFamily: 'var(--font-hand)' }}
                    >
                      &ldquo;Every lost page leaves a little seed behind. Drop it in the warm soil and watch the road home bloom.&rdquo;
                    </p>
                    <footer className="text-xs text-[#7C4B55]">
                      — Mallow, Keeper of the Lost Garden · {parcel.seedVariety}
                    </footer>
                  </blockquote>
                )}
              </div>
            </div>

            {/* Accessible click fallback for visitors who prefer tapping over dragging */}
            {!isPlanted && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#592A35]/10 pt-4">
                <span className="text-xs text-[#7C4B55]">
                  Prefer not to drag?
                </span>
                <button
                  type="button"
                  onClick={onPlantSeed}
                  className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md border border-[#592A35]/25 bg-[#FFF9EC] px-4 py-2 text-xs font-semibold text-[#592A35] transition-colors hover:bg-[#FFF1CB]"
                >
                  <Sprout className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Plant &ldquo;{seedInfo.displaySegment}&rdquo; seed</span>
                </button>
              </div>
            )}
          </div>

          {/* RIGHT STAGE: Interactive Garden Soil Drop Slot & Growing Plant Revealing 'Home' Link */}
          <div
            ref={slotRef}
            data-testid="garden-soil-slot"
            data-drop-active={isOverSlot ? 'true' : 'false'}
            data-growth-stage={ritual.growthStage}
            onDragOver={handleSlotDragOver}
            onDragEnter={handleSlotDragOver}
            onDragLeave={handleSlotDragLeave}
            onDrop={handleSlotDrop}
            className={`flex flex-col justify-between rounded-lg border-2 p-5 transition-all duration-200 sm:p-6 ${
              isOverSlot
                ? 'border-[#592A35] bg-[#FFF1CB]/70 shadow-[0_0_0_4px_rgba(248,201,186,0.55)]'
                : !isPlanted && isDragging
                  ? 'border-dashed border-[#B87579] bg-[#C8D8D9]/32'
                  : 'border-[#592A35]/15 bg-[#C8D8D9]/22'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-[#6B3B45]">
                <span>Garden Soil Slot · {parcel.meadowSector}</span>
                <span className="tabular-nums font-medium text-[#592A35]">
                  Stage {ritual.growthStage}/4
                </span>
              </div>

              {/* Illustrated Interactive Soil Slot & Organic Plant Growth SVG + Unfurling Home Link */}
              <div className="relative my-4 flex flex-col items-center justify-center">
                <svg
                  viewBox="0 0 380 280"
                  className="h-auto w-full max-w-[370px]"
                  role="img"
                  aria-label={getGrowthNarration(ritual.step)}
                >
                  <defs>
                    <linearGradient id="ritualSky" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#D7E5E6" />
                      <stop offset="68%" stopColor="#FFF6DF" />
                      <stop offset="100%" stopColor="#FFF1CB" />
                    </linearGradient>
                    <linearGradient id="ritualSoil" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#9A7262" />
                      <stop offset="100%" stopColor="#6D4B43" />
                    </linearGradient>
                  </defs>

                  {/* Soft storybook arched frame */}
                  <rect
                    x="10"
                    y="10"
                    width="360"
                    height="260"
                    rx="14"
                    fill="url(#ritualSky)"
                    stroke="#592A35"
                    strokeWidth="1.8"
                  />

                  {/* Warm sunlit halo that expands as plant grows */}
                  <circle
                    cx="190"
                    cy="92"
                    r={isBloomed ? 68 : ritual.growthStage >= 3 ? 42 : isOverSlot ? 34 : 20}
                    fill="#FFF1CB"
                    opacity={isBloomed ? 0.9 : isOverSlot ? 0.8 : 0.48}
                    style={{ transition: 'r 600ms ease, opacity 400ms ease' }}
                  />

                  {/* Background sage hill & miniature wooden fence */}
                  <path
                    d="M 11 202 Q 110 178 195 196 T 369 192 L 369 268 L 11 268 Z"
                    fill="#C3CFB4"
                  />
                  <g stroke="#8C5845" strokeWidth="1.6" fill="#EAD7BC" opacity="0.85">
                    <rect x="42" y="172" width="8" height="32" rx="2" />
                    <rect x="70" y="170" width="8" height="34" rx="2" />
                    <rect x="302" y="170" width="8" height="34" rx="2" />
                    <rect x="330" y="172" width="8" height="32" rx="2" />
                    <line x1="36" y1="182" x2="86" y2="182" />
                    <line x1="296" y1="182" x2="344" y2="182" />
                  </g>

                  {/* Tiny border toadstool & strawberry */}
                  <g transform="translate(46, 206)">
                    <path d="M 4 22 C 6 10, 26 10, 28 22 Z" fill="#C96B70" stroke="#592A35" strokeWidth="1.5" />
                    <rect x="13" y="22" width="6" height="12" rx="2" fill="#FFF9EC" stroke="#592A35" strokeWidth="1.4" />
                    <circle cx="12" cy="16" r="1.8" fill="#FFF9EC" />
                    <circle cx="20" cy="17" r="1.5" fill="#FFF9EC" />
                  </g>
                  <g transform="translate(302, 212)">
                    <path d="M 10 18 Q 16 4 24 14 Q 16 20 10 18 Z" fill="#A9B69A" stroke="#592A35" strokeWidth="1.2" />
                    <path
                      d="M 24 14 C 20 14, 18 19, 20 23 C 22 26, 24 28, 24 28 C 24 28, 26 26, 28 23 C 30 19, 28 14, 24 14 Z"
                      fill="#C96B70"
                      stroke="#592A35"
                      strokeWidth="1.3"
                    />
                  </g>

                  {/* Inviting empty dashed drop cradle inside soil before planting */}
                  {!isPlanted && (
                    <g>
                      <ellipse
                        cx="190"
                        cy="226"
                        rx={isOverSlot ? 46 : 40}
                        ry={isOverSlot ? 20 : 17}
                        fill={isOverSlot ? '#FFF1CB' : '#FFF9EC'}
                        fillOpacity={isOverSlot ? 0.85 : 0.45}
                        stroke={isOverSlot ? '#592A35' : '#8E535C'}
                        strokeWidth={isOverSlot ? 2.4 : 1.8}
                        strokeDasharray="5 4"
                        style={{ transition: 'all 200ms ease' }}
                      />
                      <text
                        x="190"
                        y="174"
                        textAnchor="middle"
                        fill="#592A35"
                        fontFamily="Caveat, cursive"
                        fontSize="21"
                        fontWeight="600"
                      >
                        {isOverSlot ? 'Release to plant!' : 'Drop lost seed here'}
                      </text>
                      <path
                        d="M 190 182 L 190 202 M 183 196 L 190 204 L 197 196"
                        fill="none"
                        stroke="#8E535C"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  )}

                  {/* Stage 1: Seed dropping into soil pocket */}
                  <g
                    style={{
                      transform:
                        ritual.growthStage === 0
                          ? 'translateY(-44px) scale(0.85)'
                          : 'translateY(0px) scale(1)',
                      opacity: ritual.growthStage === 1 ? 1 : 0,
                      transition:
                        'transform 620ms cubic-bezier(0.2, 0.9, 0.3, 1), opacity 300ms ease',
                    }}
                  >
                    <path
                      d="M 190 200 C 182 207, 182 219, 190 225 C 198 219, 198 207, 190 200 Z"
                      fill="#FFF1CB"
                      stroke="#592A35"
                      strokeWidth="1.9"
                    />
                  </g>

                  {/* Stage 2 -> 4: Organic growing stem using stroke-dashoffset reveal */}
                  <path
                    d="M 190 224 C 186 184, 195 144, 190 98"
                    fill="none"
                    stroke="#5B724E"
                    strokeWidth="5.2"
                    strokeLinecap="round"
                    strokeDasharray="140"
                    strokeDashoffset={
                      ritual.growthStage >= 3
                        ? 0
                        : ritual.growthStage === 2
                          ? 84
                          : 140
                    }
                    style={{
                      transition: 'stroke-dashoffset 780ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  />

                  {/* Stage 2+: Tender green cotyledon sprouts */}
                  <g
                    style={{
                      transformOrigin: '190px 192px',
                      transform: ritual.growthStage >= 2 ? 'scale(1)' : 'scale(0.05)',
                      opacity: ritual.growthStage >= 2 ? 1 : 0,
                      transition:
                        'transform 520ms cubic-bezier(0.16, 1, 0.3, 1), opacity 350ms ease',
                    }}
                  >
                    <path
                      d="M 190 192 C 172 188, 162 176, 168 170 C 176 165, 186 177, 190 188 Z"
                      fill="#A9B69A"
                      stroke="#592A35"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M 190 190 C 208 186, 218 174, 212 168 C 204 163, 194 175, 190 186 Z"
                      fill="#A9B69A"
                      stroke="#592A35"
                      strokeWidth="1.6"
                    />
                  </g>

                  {/* Stage 3+: Full botanical leaves & curling tendrils */}
                  <g
                    style={{
                      transformOrigin: '190px 156px',
                      transform: ritual.growthStage >= 3 ? 'scale(1)' : 'scale(0.1)',
                      opacity: ritual.growthStage >= 3 ? 1 : 0,
                      transition:
                        'transform 580ms cubic-bezier(0.16, 1, 0.3, 1), opacity 360ms ease',
                    }}
                  >
                    <path
                      d="M 190 158 C 156 154, 142 132, 152 124 C 165 118, 182 134, 190 152 Z"
                      fill="#95A884"
                      stroke="#592A35"
                      strokeWidth="1.7"
                    />
                    <path
                      d="M 190 150 C 224 146, 238 126, 228 118 C 215 112, 198 128, 190 144 Z"
                      fill="#A9B69A"
                      stroke="#592A35"
                      strokeWidth="1.7"
                    />
                    <path d="M 188 154 L 158 130" stroke="#592A35" strokeWidth="1.1" opacity="0.6" />
                    <path d="M 192 146 L 222 124" stroke="#592A35" strokeWidth="1.1" opacity="0.6" />
                  </g>

                  {/* Stage 4: Fairytale Blooming Flower */}
                  <g
                    className={isBloomed ? 'animate-gentle-sway' : ''}
                    style={{
                      transformOrigin: '190px 92px',
                      transform: isBloomed ? 'scale(1)' : 'scale(0.06)',
                      opacity: isBloomed ? 1 : 0,
                      transition:
                        'transform 700ms cubic-bezier(0.16, 1, 0.3, 1), opacity 420ms ease',
                    }}
                  >
                    {Array.from({ length: parcel.petalCount }).map((_, idx) => {
                      const angle = (360 / parcel.petalCount) * idx;
                      return (
                        <g key={idx} transform={`rotate(${angle} 190 92)`}>
                          <ellipse
                            cx="190"
                            cy="62"
                            rx="18"
                            ry="28"
                            fill={parcel.flowerColorHex}
                            stroke="#592A35"
                            strokeWidth="1.8"
                          />
                          <path
                            d="M 190 82 L 190 56"
                            stroke={parcel.flowerAccentHex}
                            strokeWidth="1.2"
                            opacity="0.55"
                          />
                        </g>
                      );
                    })}
                    <circle
                      cx="190"
                      cy="92"
                      r="16"
                      fill="#FFF1CB"
                      stroke="#592A35"
                      strokeWidth="1.9"
                    />
                    <circle cx="185" cy="88" r="2.2" fill="#B87579" />
                    <circle cx="195" cy="88" r="2.2" fill="#B87579" />
                    <circle cx="190" cy="96" r="2.2" fill="#B87579" />
                    <circle cx="130" cy="68" r="3" fill="#FFF9EC" stroke="#B87579" strokeWidth="1.1" />
                    <circle cx="250" cy="72" r="2.5" fill="#FFF9EC" stroke="#B87579" strokeWidth="1.1" />
                    <circle cx="152" cy="42" r="2" fill="#FFF1CB" />
                  </g>

                  {/* Rich foreground garden soil mound */}
                  <path
                    d="M 96 234 C 118 206, 262 206, 284 234 C 296 248, 282 264, 262 264 L 118 264 C 98 264, 84 248, 96 234 Z"
                    fill="url(#ritualSoil)"
                    stroke="#592A35"
                    strokeWidth="2"
                  />
                  <ellipse cx="146" cy="240" rx="6" ry="3.5" fill="#C9A896" opacity="0.6" />
                  <ellipse cx="228" cy="236" rx="7" ry="3.5" fill="#592A35" opacity="0.28" />
                  <ellipse cx="186" cy="250" rx="8" ry="3.5" fill="#592A35" opacity="0.22" />
                </svg>

                {/* Newly Grown 'Home' Link unfurling smoothly from the plant as it blooms */}
                <div
                  className={`mt-2 w-full max-w-[370px] overflow-hidden transition-all duration-700 ease-out ${
                    isBloomed
                      ? 'max-h-40 translate-y-0 opacity-100'
                      : 'pointer-events-none max-h-0 translate-y-4 opacity-0'
                  }`}
                >
                  <div className="flex flex-col items-center justify-between gap-3 rounded-lg border-2 border-[#A9B69A] bg-[#FFF9EC] px-4 py-3.5 text-center shadow-[0_8px_18px_rgba(89,42,53,0.12)] sm:flex-row sm:text-left">
                    <div>
                      <p className="text-[11px] font-semibold tracking-[0.14em] text-[#556B45]">
                        A WAY HOME HAS BLOOMED
                      </p>
                      <p className="font-serif text-base font-semibold text-[#592A35]">
                        /{seedInfo.displaySegment} grew into a {parcel.seedVariety}
                      </p>
                    </div>
                    <a
                      href="/home"
                      data-testid="bloomed-home-link"
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-md bg-[#592A35] px-4 py-2 text-sm font-semibold text-[#FFF9EC] transition-colors hover:bg-[#6E3643]"
                    >
                      <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Home</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Garden Slot Status Narration */}
            <div className="space-y-2">
              {!isPlanted && (
                <p className="text-sm text-[#6B3B45]">
                  Drag the <strong className="font-mono text-[#592A35]">/{seedInfo.displaySegment}</strong> seed into this garden slot to grow your path back home.
                </p>
              )}

              {isGrowing && (
                <div className="flex items-center gap-2.5 rounded-md border border-[#A9B69A] bg-[#FFF9EC] px-4 py-3 text-sm text-[#425335]">
                  <Flower2 className="h-4 w-4 shrink-0 text-[#6A8059]" aria-hidden="true" />
                  <span>{getGrowthNarration(ritual.step)}</span>
                </div>
              )}

              {isBloomed && (
                <p className="text-sm text-[#6B3B45]">
                  &ldquo;Even lost things can lead to lovely discoveries.&rdquo; Step through your bloomed <strong className="text-[#592A35]">Home</strong> link above, or keep Mallow&apos;s secret postcard below.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Bloomed Keepsake Reveal: Secret Garden Postcard + Secret Botanical Stamp + Journal */}
        {isBloomed && (
          <div className="border-t border-[#592A35]/12 bg-[#FFF1CB]/45 p-5 sm:p-8">
            <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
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
                          Thank you for planting /{seedInfo.displaySegment} and blooming the {parcel.seedVariety}. Whenever a path goes missing on the wide map, our post office keeps a lantern lit for you.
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

              <div className="space-y-5">
                <PostalStamp variant="secret-bloom" />

                <div className="space-y-2">
                  <h3 className="font-serif text-xl font-semibold text-[#592A35]">
                    Mallow&apos;s Hidden Garden Journal Is Open
                  </h3>
                  <p className="text-sm leading-relaxed text-[#6B3B45]">
                    Your blooming flower unlocked the keeper&apos;s field notes and pressed /{seedInfo.displaySegment} into your Lost-Page Herbarium.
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
                    href="/home"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#592A35]/25 bg-[#FFF9EC] px-4 py-2.5 text-sm font-semibold text-[#592A35] transition-colors hover:bg-[#FFF1CB]"
                  >
                    <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Return to Village Home</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Floating pointer-drag seed ghost for touch & pen dragging */}
      {pointerGhost && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 border-[#592A35] bg-[#FFF1CB] px-3.5 py-2 shadow-xl"
          style={{ left: pointerGhost.x, top: pointerGhost.y }}
        >
          <span
            className="text-xl font-semibold text-[#592A35]"
            style={{ fontFamily: 'var(--font-hand)' }}
          >
            /{seedInfo.displaySegment}
          </span>
        </div>
      )}
    </section>
  );
};
