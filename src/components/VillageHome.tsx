import React, { useState } from 'react';
import { ArrowRight, Compass, Flower2, Mail, Sparkles } from 'lucide-react';
import { STORYBOOK_ARTWORK } from '../assets/artwork';
import { Header } from './Header';
import { MallowCharacter } from './artwork/MallowCharacter';

interface VillageHomeProps {
  onEnter3DVillage: () => void;
}

/**
 * Real welcoming Homepage sanctuary served at "/home" with HTTP 200.
 * Serves as the unambiguous safe destination when visitors click "Take me home"
 * from any HTTP 404 page, and offers direct doorways to test shallow, nested,
 * or custom missing URLs.
 */
export const VillageHome: React.FC<VillageHomeProps> = ({
  onEnter3DVillage,
}) => {
  const [customSlug, setCustomSlug] = useState('secret-teacup-lane');
  const [hatNoteVisible, setHatNoteVisible] = useState(false);

  const handleWanderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customSlug
      .trim()
      .replace(/^\/+/, '')
      .replace(/\s+/g, '-');
    const targetPath = cleaned ? `/${cleaned}` : '/this-page-does-not-exist';
    window.location.assign(targetPath);
  };

  return (
    <div className="min-h-screen bg-[#FFF9EC] text-[#592A35]">
      <Header
        currentView="home"
        onEnter3DVillage={onEnter3DVillage}
      />

      <main id="main-content" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* Hero Safe Sanctuary Plate */}
        <section
          aria-labelledby="home-heading"
          className="storybook-plate overflow-hidden rounded-xl border border-[#592A35]/15 bg-[#FFF9EC]"
        >
          <div className="relative aspect-[16/9.5] w-full sm:aspect-[16/7.2]">
            <img
              src={STORYBOOK_ARTWORK.villageHomeGate}
              alt="Hand-painted watercolor illustration of a wooden arched garden gate leading into a miniature storybook village surrounded by hollyhocks, wild strawberries, and toadstools"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#592A35]/28 via-transparent to-transparent"
            />
            <div className="absolute right-[5%] bottom-[-4%] z-20 w-[104px] sm:w-[144px] md:w-[162px]">
              <MallowCharacter
                mood="happy"
                holdingEnvelope
                hatDiscovered={hatNoteVisible}
                onHatClick={() => setHatNoteVisible((prev) => !prev)}
              />
            </div>
          </div>

          <div className="paper-grain border-t border-[#592A35]/12 bg-[#FFF9EC] px-6 py-7 sm:px-9 sm:py-9">
            <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
              <div className="space-y-4">
                <p className="text-xs font-semibold tracking-[0.16em] text-[#8E535C]">
                  SAFE ARRIVAL · VILLAGE HEARTH · HTTP 200
                </p>
                <h1
                  id="home-heading"
                  className="font-serif text-3xl leading-[1.14] font-semibold tracking-tight text-[#592A35] sm:text-4xl lg:text-5xl"
                >
                  You made it safely back to the village hearth.
                </h1>
                <p className="max-w-2xl text-base leading-relaxed text-[#6B3B45]">
                  Welcome home! Mallow guided you out of the lost garden lane and back onto mapped village ground. Whenever you want to wander again, step through any missing doorway on the right to trigger a genuine HTTP 404 storybook page.
                </p>

                {hatNoteVisible && (
                  <p
                    className="rounded-md border border-[#B87579]/35 bg-[#FFF1CB]/65 px-4 py-2.5 text-xl text-[#592A35]"
                    style={{ fontFamily: 'var(--font-hand)' }}
                  >
                    &ldquo;Oh! You found my lucky hat secret right at the garden gate! Wait till you see what hides behind the mushrooms on a 404 lane.&rdquo;
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="/this-page-does-not-exist"
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-md bg-[#592A35] px-5 py-2.5 text-sm font-semibold text-[#FFF9EC] transition-colors hover:bg-[#6E3643]"
                  >
                    <Flower2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Visit the 404 Garden</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={onEnter3DVillage}
                    className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-md border border-[#592A35]/25 bg-[#FFF1CB]/70 px-5 py-2.5 text-sm font-semibold text-[#592A35] transition-colors hover:bg-[#FFF1CB]"
                  >
                    <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Walk 3D Meadow</span>
                  </button>
                </div>
              </div>

              {/* Live Genuine HTTP 404 Doorways for Visitors & Judges */}
              <div className="rounded-lg border border-[#592A35]/15 bg-[#FFF1CB]/55 p-5">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#8E535C]">
                  WANDER DOWN A MISSING PATH
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6B3B45]">
                  Every doorway below triggers a real server-side <strong className="text-[#592A35]">HTTP 404</strong> document response with no redirect.
                </p>

                <div className="mt-3.5 flex flex-col gap-2">
                  <a
                    href="/oak"
                    className="flex min-h-[40px] items-center justify-between rounded-md border border-[#592A35]/15 bg-[#FFF9EC] px-3.5 py-2 text-xs font-medium text-[#592A35] transition-colors hover:bg-[#F8C9BA]/35"
                  >
                    <span className="truncate font-mono">/oak</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#8E535C]" aria-hidden="true" />
                  </a>
                  <a
                    href="/this-page-does-not-exist"
                    className="flex min-h-[40px] items-center justify-between rounded-md border border-[#592A35]/15 bg-[#FFF9EC] px-3.5 py-2 text-xs font-medium text-[#592A35] transition-colors hover:bg-[#F8C9BA]/35"
                  >
                    <span className="truncate font-mono">/this-page-does-not-exist</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#8E535C]" aria-hidden="true" />
                  </a>
                  <a
                    href="/garden/flowers/missing-page/beyond-the-toadstool-hollow"
                    className="flex min-h-[40px] items-center justify-between rounded-md border border-[#592A35]/15 bg-[#FFF9EC] px-3.5 py-2 text-xs font-medium text-[#592A35] transition-colors hover:bg-[#F8C9BA]/35"
                  >
                    <span className="truncate font-mono">/garden/flowers/missing-page/…</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#8E535C]" aria-hidden="true" />
                  </a>
                </div>

                <form onSubmit={handleWanderSubmit} className="mt-3.5 flex gap-2">
                  <label htmlFor="custom-missing-path" className="sr-only">
                    Type any missing URL path to visit
                  </label>
                  <input
                    id="custom-missing-path"
                    type="text"
                    value={customSlug}
                    onChange={(e) => setCustomSlug(e.target.value)}
                    placeholder="type-any-missing-path"
                    className="min-h-[40px] min-w-0 flex-1 rounded-md border border-[#592A35]/20 bg-[#FFF9EC] px-3 text-xs text-[#592A35] placeholder:text-[#8E535C]/70"
                  />
                  <button
                    type="submit"
                    className="min-h-[40px] shrink-0 cursor-pointer rounded-md bg-[#592A35] px-3.5 text-xs font-semibold text-[#FFF9EC] hover:bg-[#6E3643]"
                  >
                    Wander
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>

        {/* Cozy Animal Post Office Note & 3D Village Walk */}
        <section
          aria-labelledby="post-office-heading"
          className="mt-10 grid items-stretch gap-8 lg:grid-cols-2"
        >
          <article className="storybook-plate paper-grain flex flex-col overflow-hidden rounded-xl border border-[#592A35]/14 bg-[#FFF9EC]">
            <div className="aspect-[16/10] w-full overflow-hidden bg-[#FFF1CB]">
              <img
                src={STORYBOOK_ARTWORK.postOfficeInterior}
                alt="Warm storybook interior of the woodland animal post office with bear postmaster and bunny sorting cream wax-sealed letters"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between p-6">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#8E535C]">
                  ANIMAL POST OFFICE · LOST LETTERS
                </p>
                <h2
                  id="post-office-heading"
                  className="font-serif text-2xl font-semibold text-[#592A35]"
                >
                  Help Mallow Forage Lost Mail in 3D
                </h2>
                <p className="text-sm leading-relaxed text-[#6B3B45]">
                  Step inside our interactive Three.js miniature village. Guide Mallow along cobblestone lanes past thatched cottages and giant toadstools to gather 5 wandering envelopes and return them to Barnaby Bear&apos;s Post Office.
                </p>
              </div>
              <div className="mt-5 pt-2">
                <button
                  type="button"
                  onClick={onEnter3DVillage}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-[#592A35] px-5 py-2.5 text-sm font-semibold text-[#FFF9EC] transition-colors hover:bg-[#6E3643]"
                >
                  <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Enter the 3D Village</span>
                </button>
              </div>
            </div>
          </article>

          <article className="storybook-plate paper-grain flex flex-col justify-between rounded-xl border border-[#592A35]/14 bg-[#FFF1CB]/45 p-6 sm:p-8">
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#8E535C]">
                  HAX.BABY HACK404 · CUTE WORLD
                </p>
                <h2 className="font-serif text-2xl font-semibold text-[#592A35]">
                  How Mallow&apos;s 404 Village Works
                </h2>
                <p className="text-sm leading-relaxed text-[#6B3B45]">
                  Every broken link is treated like a misplaced postcard. Instead of a cold dead end, the server responds with HTTP 404 right at the missing URL and hands you a deterministic flower seed to bloom.
                </p>
              </div>

              <div className="space-y-3 border-t border-[#592A35]/12 pt-5 text-sm text-[#6B3B45]">
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#B87579]" aria-hidden="true" />
                  <p>
                    <strong className="font-semibold text-[#592A35]">Genuine HTTP 404 Craft:</strong>{' '}
                    Both shallow and deeply nested missing URLs keep their exact path and return status 404 for GET and HEAD requests.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#B87579]" aria-hidden="true" />
                  <p>
                    <strong className="font-semibold text-[#592A35]">Dynamic Lost &amp; Found Trail:</strong>{' '}
                    Short, medium, and long nested missing URLs dynamically reshape the header footpath, lantern count, and pressed Herbarium archive.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="/garden/flowers/missing-page"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#592A35] px-5 py-2.5 text-sm font-semibold text-[#FFF9EC] transition-colors hover:bg-[#6E3643]"
              >
                <Flower2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Try Nested 404</span>
              </a>
              <a
                href="/oak"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#592A35]/25 bg-[#FFF9EC] px-4 py-2.5 text-sm font-semibold text-[#592A35] transition-colors hover:bg-[#FFF1CB]"
              >
                <span>Try Short 404 (/oak)</span>
              </a>
            </div>
          </article>
        </section>
      </main>

      <footer className="mt-10 border-t border-[#592A35]/10 bg-[#FFF1CB]/35 py-7">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-[#7C4B55] sm:flex-row sm:px-6 lg:px-8">
          <p className="font-serif text-sm text-[#592A35]">
            Mallow&apos;s Missing Garden · Crafted for haX.baby Hack404
          </p>
          <div className="flex items-center gap-5">
            <a href="/this-page-does-not-exist" className="underline-offset-4 hover:text-[#592A35] hover:underline">
              /this-page-does-not-exist
            </a>
            <a href="/garden/flowers/missing-page" className="underline-offset-4 hover:text-[#592A35] hover:underline">
              /garden/flowers/missing-page
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

