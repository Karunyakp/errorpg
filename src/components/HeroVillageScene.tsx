import React, { useState } from 'react';
import { ArrowRight, Bell, BookOpen, Flower2, HelpCircle, Mail } from 'lucide-react';
import { STORYBOOK_ARTWORK } from '../assets/artwork';
import type { LostParcelMetadata } from '../utils/routing';
import type { VisitGreeting } from '../utils/visitMemory';
import { MallowCharacter } from './artwork/MallowCharacter';
import { PostalStamp } from './artwork/PostalStamp';
import { AddressLabel } from './artwork/AddressLabel';

interface HeroVillageSceneProps {
  parcel: LostParcelMetadata;
  isLiveHttp404: boolean;
  visitGreeting: VisitGreeting;
  bloomed: boolean;
  hatDiscovered: boolean;
  mailboxDiscovered: boolean;
  onHatClick: () => void;
  onMailboxClick: () => void;
  onBellClick?: () => void;
  onScrollToSeed: () => void;
  onOpenTrivia?: () => void;
  onOpenGame?: () => void;
  onOpenGuestbook?: () => void;
}

/**
 * Chapter I storybook village centerpiece for the 404 page.
 * Layers our hand-painted watercolor village plate with gentle Ken Burns drift,
 * Mallow standing in the foreground, a hidden mushroom mailbox secret, vintage
 * 404 stamp, and handwritten missing-URL address label.
 */
export const HeroVillageScene: React.FC<HeroVillageSceneProps> = ({
  parcel,
  isLiveHttp404,
  visitGreeting,
  bloomed,
  hatDiscovered,
  mailboxDiscovered,
  onHatClick,
  onMailboxClick,
  onBellClick,
  onScrollToSeed,
  onOpenTrivia,
  onOpenGame,
  onOpenGuestbook,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      aria-labelledby="lost-page-heading"
      className="relative mx-auto max-w-6xl px-4 pt-3 pb-4 sm:px-6 lg:px-8"
    >
      {/* Illustrated Storybook Plate Frame */}
      <div className="storybook-plate relative overflow-hidden rounded-xl border border-[#592A35]/15 bg-[#FFF1CB]">
        <div className="relative aspect-[16/10] w-full overflow-hidden sm:aspect-[16/8.2] lg:aspect-[16/6.6]">
          {!imgFailed ? (
            <img
              src={STORYBOOK_ARTWORK.heroVillage}
              alt="Hand-painted watercolor miniature village with tiny pastel cottages, oversized blush flowers, spotted mushrooms, wild strawberries, and a cozy wooden woodland post office"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="animate-ken-burns h-full w-full object-cover object-center"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#C8D8D9] via-[#FFF1CB] to-[#A9B69A]/60 p-8 text-center">
              <p className="font-serif text-xl text-[#592A35]">
                Mallow&apos;s Watercolor Meadow Village
              </p>
            </div>
          )}

          {/* Soft atmospheric vignette along top & bottom edges for storybook framing */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#592A35]/28 via-transparent to-[#FFF9EC]/15"
          />

          {/* Floating golden meadow pollen motes */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <span className="animate-float-mote absolute top-[22%] left-[18%] h-2 w-2 rounded-full bg-[#FFF1CB]/90 shadow-[0_0_8px_#FFF1CB]" />
            <span
              className="animate-float-mote absolute top-[35%] left-[52%] h-1.5 w-1.5 rounded-full bg-[#FFF9EC]/85"
              style={{ animationDelay: '1.6s' }}
            />
            <span
              className="animate-float-mote absolute top-[26%] right-[24%] h-2 w-2 rounded-full bg-[#F8C9BA]/90"
              style={{ animationDelay: '3.1s' }}
            />
          </div>

          {/* Vintage 404 Postal Stamp tucked cleanly in upper right sky */}
          <div className="animate-stamp-settle absolute top-3 right-3 z-20 sm:top-5 sm:right-5">
            <PostalStamp variant="lost-404" />
          </div>

          {/* SECRET DISCOVERY #1: Tiny hidden mailbox tucked behind the spotted mushroom on the bottom-left */}
          <button
            type="button"
            onClick={onMailboxClick}
            aria-label="Inspect tiny hidden mailbox tucked behind the red spotted mushroom"
            title="A tiny wooden mailbox peeks out behind this mushroom..."
            className="group absolute bottom-[6%] left-[4%] z-20 flex min-h-[44px] min-w-[44px] cursor-pointer items-end justify-center rounded-lg p-1.5 transition-transform duration-200 hover:scale-110 focus-visible:bg-[#FFF9EC]/80 sm:bottom-[8%] sm:left-[7%]"
          >
            <svg
              viewBox="0 0 64 64"
              className="h-12 w-12 drop-shadow-[0_4px_6px_rgba(89,42,53,0.28)] sm:h-14 sm:w-14"
              aria-hidden="true"
            >
              <rect x="29" y="34" width="6" height="24" rx="2" fill="#8C5845" stroke="#592A35" strokeWidth="1.8" />
              <path
                d="M 16 26 C 16 17, 22 14, 32 14 L 46 14 C 50 14, 52 18, 52 24 L 52 36 L 16 36 Z"
                fill={mailboxDiscovered ? '#F8C9BA' : '#C8D8D9'}
                stroke="#592A35"
                strokeWidth="2"
              />
              <rect x="21" y="21" width="12" height="3" rx="1.5" fill="#592A35" />
              <path
                d={mailboxDiscovered ? 'M 43 22 V 8 L 51 11 L 43 14' : 'M 43 25 H 55 L 52 30 H 43'}
                fill="#B87579"
                stroke="#592A35"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path
                d="M 6 52 C 8 40, 26 40, 28 52 Z"
                fill="#C96B70"
                stroke="#592A35"
                strokeWidth="1.6"
              />
              <circle cx="13" cy="47" r="2" fill="#FFF9EC" />
              <circle cx="21" cy="46" r="1.8" fill="#FFF9EC" />
            </svg>
            <span className="sr-only">
              {mailboxDiscovered ? 'Hidden mushroom mailbox discovered' : 'Open hidden mushroom mailbox'}
            </span>
          </button>

          {/* Mallow standing outside in the foreground holding the returned envelope */}
          <div className="animate-gentle-sway absolute right-[4%] bottom-[-4%] z-20 w-[108px] sm:right-[6%] sm:bottom-[-3%] sm:w-[148px] md:w-[172px]">
            <MallowCharacter
              mood={bloomed ? 'proud' : 'curious'}
              holdingEnvelope={!bloomed}
              onHatClick={onHatClick}
              hatDiscovered={hatDiscovered}
            />
          </div>
        </div>

        {/* Storybook Caption Strip anchored cleanly beneath the watercolor plate */}
        <div className="paper-grain relative border-t border-[#592A35]/12 bg-[#FFF9EC] px-5 py-6 sm:px-8 sm:py-7">
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:gap-10">
            <div className="space-y-4">
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8E535C]">
                {isLiveHttp404
                  ? `Village Post Office Dispatch · HTTP 404 · ${visitGreeting.badgeText}`
                  : `Interactive 404 Storybook · ${visitGreeting.badgeText}`}
              </p>

              <h1
                id="lost-page-heading"
                className="font-serif text-3xl leading-[1.15] font-semibold tracking-tight text-[#592A35] sm:text-4xl lg:text-[2.5rem]"
              >
                Oh dear! This little page has wandered away.
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-[#6B3B45]">
                Don&apos;t worry, little traveller. Mallow couldn&apos;t find the page you were looking for.{' '}
                {visitGreeting.whisper}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {onOpenGame && (
                  <button
                    type="button"
                    onClick={onOpenGame}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md bg-[#592A35] px-5 py-2.5 text-sm font-semibold text-[#FFF9EC] transition-colors duration-150 hover:bg-[#6E3643]"
                  >
                    <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Begin Story: Catch Lost Letters</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                )}

                {onBellClick && (
                  <button
                    type="button"
                    onClick={onBellClick}
                    aria-label="Ring the wooden counter brass bell"
                    title="Ring for postmaster service!"
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-[#592A35]/25 bg-[#FFF1CB] px-4 py-2.5 text-xs font-semibold text-[#592A35] transition-colors hover:bg-[#FFF9EC]"
                  >
                    <Bell className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Ring Desk Bell</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onScrollToSeed}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#592A35]/20 bg-[#FFF9EC] px-3.5 py-2.5 text-xs font-semibold text-[#592A35] transition-colors hover:bg-[#FFF1CB]"
                >
                  <Flower2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{bloomed ? 'Bloomed Seed' : 'Plant Lost Seed'}</span>
                </button>

                {onOpenTrivia && (
                  <button
                    type="button"
                    onClick={onOpenTrivia}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#592A35]/20 bg-[#FFF9EC] px-3.5 py-2.5 text-xs font-semibold text-[#592A35] transition-colors hover:bg-[#FFF1CB]"
                  >
                    <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Riddle Trial</span>
                  </button>
                )}

                {onOpenGuestbook && (
                  <button
                    type="button"
                    onClick={onOpenGuestbook}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#592A35]/20 bg-[#FFF9EC] px-3.5 py-2.5 text-xs font-semibold text-[#592A35] transition-colors hover:bg-[#FFF1CB]"
                  >
                    <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Guestbook</span>
                  </button>
                )}
              </div>
            </div>

            {/* Handwritten Missing-URL Address Label */}
            <div className="flex flex-col items-start lg:items-end">
              <AddressLabel parcel={parcel} />
              <p className="mt-2.5 text-xs text-[#7C4B55] lg:text-right">
                {parcel.postmarkNote}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
