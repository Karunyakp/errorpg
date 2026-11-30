import React from 'react';
import { BookOpen, Feather, Mail, Sparkles, X } from 'lucide-react';
import { STORYBOOK_ARTWORK } from '../assets/artwork';
import type { LostParcelMetadata } from '../utils/routing';
import { countDiscoveries, type SecretDiscoveries } from '../utils/seedRitual';
import type { RescuedBloomEntry, VisitGreeting } from '../utils/visitMemory';

interface SecretDiscoveryProps {
  parcel: LostParcelMetadata;
  discoveries: SecretDiscoveries;
  visitGreeting: VisitGreeting;
  rescuedBlooms: RescuedBloomEntry[];
  activeNotice: 'hat' | 'mailbox' | null;
  journalOpen: boolean;
  onDismissNotice: () => void;
  onOpenJournal: () => void;
  onCloseJournal: () => void;
}

/**
 * Displays gentle storybook discovery notes (Mallow's Hat whisper & Hidden
 * Mushroom Mailbox letter), the Field Curiosities strip, and the Hidden Garden
 * Journal modal unlocked when the flower blooms.
 */
export const SecretDiscovery: React.FC<SecretDiscoveryProps> = ({
  parcel,
  discoveries,
  visitGreeting,
  rescuedBlooms,
  activeNotice,
  journalOpen,
  onDismissNotice,
  onOpenJournal,
  onCloseJournal,
}) => {
  const { found, total } = countDiscoveries(discoveries);

  return (
    <>
      {/* Active Secret Whisper / Hidden Mailbox Card */}
      {activeNotice && (
        <section
          aria-live="polite"
          className="mx-auto max-w-6xl px-4 pb-6 sm:px-6 lg:px-8"
        >
          <div className="paper-grain relative flex flex-col justify-between gap-4 rounded-xl border border-[#B87579]/55 bg-[#FFF9EC] px-5 py-4 shadow-sm sm:flex-row sm:items-center sm:px-7">
            <div className="flex items-start gap-3.5">
              <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F8C9BA]/55 text-[#592A35]">
                {activeNotice === 'hat' ? (
                  <Feather className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Mail className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#8E535C]">
                  {activeNotice === 'hat'
                    ? "SECRET DISCOVERY · MALLOW'S BERRY HAT"
                    : 'SECRET DISCOVERY · HIDDEN MUSHROOM MAILBOX'}
                </p>
                {activeNotice === 'hat' ? (
                  <p
                    className="text-2xl leading-snug text-[#592A35]"
                    style={{ fontFamily: 'var(--font-hand)' }}
                  >
                    &ldquo;Hehe! Careful—I keep two spare clover seeds and a tiny thimble compass tucked under my cap!&rdquo;
                  </p>
                ) : (
                  <p
                    className="text-2xl leading-snug text-[#592A35]"
                    style={{ fontFamily: 'var(--font-hand)' }}
                  >
                    &ldquo;Postmaster Barnaby&apos;s Secret Note: Any traveller who checks behind the red toadstool earns extra strawberry jam at the Post Office counter.&rdquo;
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onDismissNotice}
              aria-label="Close secret discovery note"
              className="inline-flex min-h-[40px] min-w-[40px] shrink-0 cursor-pointer items-center justify-center self-end rounded-md border border-[#592A35]/15 bg-[#FFF1CB]/60 text-[#592A35] transition-colors hover:bg-[#FFF1CB] sm:self-center"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* Quiet Storybook Field Curiosities Strip */}
      <section
        aria-label="Village secrets tracker"
        className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-4 border-t border-[#592A35]/12 pt-6 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#8E535C]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>VILLAGE CURIOSITIES DISCOVERED</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-[#592A35]">
                {found} of {total}
              </span>
            </div>
            <p className="text-sm text-[#6B3B45]">
              {found === total
                ? 'You uncovered every hidden corner of Mallow’s lost meadow.'
                : 'Curious visitors can tip Mallow’s berry hat, peek into the mushroom mailbox, and bloom the lost seed.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenJournal}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 self-start whitespace-nowrap rounded-md border border-[#592A35]/25 bg-[#FFF9EC] px-4 py-2 text-xs font-semibold text-[#592A35] transition-colors hover:bg-[#FFF1CB] sm:self-center sm:text-sm"
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {discoveries.journalUnlocked ? 'Open Hidden Garden Journal' : 'Peek at Field Ledger'}
            </span>
          </button>
        </div>
      </section>

      {/* Hidden Garden Journal Modal */}
      {journalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#592A35]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="garden-journal-title"
        >
          <div className="paper-grain max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#592A35]/25 bg-[#FFF9EC] p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-[#592A35]/12 pb-4">
              <div>
                <p className="text-xs font-semibold tracking-[0.16em] text-[#8E535C]">
                  KEEPER&apos;S ARCHIVE · ENTRY {parcel.parcelCode}
                </p>
                <h2
                  id="garden-journal-title"
                  className="mt-1 font-serif text-2xl font-semibold text-[#592A35] sm:text-3xl"
                >
                  Mallow&apos;s Hidden Garden Journal
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseJournal}
                aria-label="Close Hidden Garden Journal"
                className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-md border border-[#592A35]/20 bg-[#FFF1CB]/60 text-[#592A35] hover:bg-[#FFF1CB]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-[0.9fr_1.1fr]">
              <div className="overflow-hidden rounded-lg border border-[#592A35]/15 bg-[#FFF1CB]">
                <img
                  src={STORYBOOK_ARTWORK.postOfficeInterior}
                  alt="Cozy interior of the woodland animal post office with bear postmaster and bunny helper sorting wax-sealed envelopes"
                  referrerPolicy="no-referrer"
                  className="h-full min-h-[190px] w-full object-cover"
                />
              </div>

              <div className="space-y-3 text-sm leading-relaxed text-[#6B3B45]">
                <p className="font-serif text-base font-semibold text-[#592A35]">
                  Note on Wandering Pages
                </p>
                <p>
                  Whenever a visitor steps onto an unmapped garden lane like{' '}
                  <span className="font-medium text-[#592A35]">{parcel.displayPath}</span>, Barnaby Bear stamps the ledger with HTTP 404 and slides a tiny seed across the lacy postal counter.
                </p>
                <p>
                  Today&apos;s specimen in {parcel.meadowSector} is the{' '}
                  <strong className="font-semibold text-[#592A35]">{parcel.seedVariety}</strong>.
                </p>
              </div>
            </div>

            {/* Discovery checklist inside journal */}
            <div className="mt-6 space-y-2.5 border-t border-[#592A35]/12 pt-5">
              <h3 className="font-serif text-base font-semibold text-[#592A35]">
                Field Discoveries Recorded ({found}/{total})
              </h3>
              <ul className="space-y-2 text-sm">
                <li className="flex items-baseline justify-between gap-3 border-b border-[#592A35]/8 pb-2">
                  <span className="font-medium text-[#592A35]">1. Mallow&apos;s Knitted Berry Hat</span>
                  <span className="text-xs text-[#7C4B55]">
                    {discoveries.hatWhispered ? 'Discovered — spare clover seeds found' : 'Still waiting — click Mallow’s hat'}
                  </span>
                </li>
                <li className="flex items-baseline justify-between gap-3 border-b border-[#592A35]/8 pb-2">
                  <span className="font-medium text-[#592A35]">2. Hidden Mushroom Mailbox</span>
                  <span className="text-xs text-[#7C4B55]">
                    {discoveries.mushroomMailboxFound ? 'Discovered — Barnaby’s jam note read' : 'Still hidden behind the left toadstool'}
                  </span>
                </li>
                <li className="flex items-baseline justify-between gap-3 pb-1">
                  <span className="font-medium text-[#592A35]">3. Secret Botanical Stamp</span>
                  <span className="text-xs text-[#7C4B55]">
                    {discoveries.secretStampEarned ? 'Earned — flower bloomed in full' : 'Plant the missing seed to unlock'}
                  </span>
                </li>
              </ul>
            </div>

            {/* Multi-visit Herbarium archive */}
            <div className="mt-5 space-y-2 border-t border-[#592A35]/12 pt-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-serif text-base font-semibold text-[#592A35]">
                  Pressed Lost-Page Herbarium
                </h3>
                <span className="text-xs font-medium text-[#8E535C]">
                  {visitGreeting.badgeText}
                </span>
              </div>
              {rescuedBlooms.length === 0 ? (
                <p className="text-xs text-[#7C4B55]">
                  Plant and bloom this missing page&apos;s seed to press your first specimen into the ledger.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {rescuedBlooms.map((entry) => (
                    <li
                      key={entry.path}
                      className="flex items-baseline justify-between gap-3 border-b border-[#592A35]/8 pb-1.5"
                    >
                      <a
                        href={entry.path}
                        className="truncate font-mono font-medium text-[#592A35] underline decoration-[#B87579]/60 underline-offset-4 hover:text-[#7D3A47]"
                      >
                        {entry.path}
                      </a>
                      <span className="shrink-0 text-[#7C4B55]">
                        {entry.seedVariety} · {entry.parcelCode}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={onCloseJournal}
                className="inline-flex min-h-[42px] cursor-pointer items-center rounded-md bg-[#592A35] px-5 py-2 text-sm font-semibold text-[#FFF9EC] hover:bg-[#6E3643]"
              >
                Close Journal
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
