import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { formatMissingPath } from '../utils/routing';
import {
  INITIAL_RITUAL_STATE,
  advanceGrowthStage,
  completeBloomImmediately,
  markSecretDiscovery,
  openEnvelope,
  startPlantingSeed,
  type RitualState,
} from '../utils/seedRitual';
import { playGardenChime } from '../utils/gardenAudio';
import {
  EMPTY_VISIT_MEMORY,
  getVisitGreeting,
  loadVisitMemory,
  recordLostVisit,
  recordRescuedBloom,
  saveVisitMemory,
  type VisitMemoryState,
} from '../utils/visitMemory';
import { LostAndFoundHeader } from './LostAndFoundHeader';
import { ThreeStory404World } from './ThreeStory404World';
import { LostSeedRitual } from './LostSeedRitual';
import { GuestbookOfLost } from './GuestbookOfLost';
import { SecretDiscovery } from './SecretDiscovery';

interface NotFoundExperienceProps {
  requestedPath: string;
  isLiveHttp404: boolean;
  onEnter3DVillage: () => void;
}

type StoryDrawer = 'guestbook' | 'seed' | null;

/**
 * Complete custom HTTP 404 3D storybook adventure for Mallow's Missing Garden.
 * Opens directly into the playable 3D pastel meadow village with Mallow, Barnaby Bear,
 * floating missing-URL letters, real-time 3D blooming seed ritual, Guestbook Lectern,
 * and always-visible escape routes back to /home.
 */
export const NotFoundExperience: React.FC<NotFoundExperienceProps> = ({
  requestedPath,
  isLiveHttp404,
  onEnter3DVillage,
}) => {
  const parcel = useMemo(() => formatMissingPath(requestedPath), [requestedPath]);
  const [ritual, setRitual] = useState<RitualState>(INITIAL_RITUAL_STATE);
  const [activeDrawer, setActiveDrawer] = useState<StoryDrawer>(null);
  const [activeNotice, setActiveNotice] = useState<'hat' | 'mailbox' | null>(null);
  const [journalOpen, setJournalOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false); // Strictly silent by default
  const [visitMemory, setVisitMemory] = useState<VisitMemoryState>(EMPTY_VISIT_MEMORY);
  const bloomRecordedRef = useRef(false);

  // Record returning visits once on mount so Mallow remembers returning travellers
  useEffect(() => {
    const loaded = loadVisitMemory();
    const updated = recordLostVisit(loaded);
    saveVisitMemory(updated);
    setVisitMemory(updated);
  }, []);

  const recordBloomInHerbarium = useCallback(() => {
    if (bloomRecordedRef.current) return;
    bloomRecordedRef.current = true;
    setRitual((prev) => completeBloomImmediately(prev));
    setVisitMemory((prev) => {
      const next = recordRescuedBloom(prev, {
        path: parcel.displayPath,
        seedVariety: parcel.seedVariety,
        parcelCode: parcel.parcelCode,
      });
      saveVisitMemory(next);
      return next;
    });
  }, [parcel.displayPath, parcel.parcelCode, parcel.seedVariety]);

  useEffect(() => {
    if (ritual.step === 'bloomed' && !bloomRecordedRef.current) {
      playGardenChime('bloom', soundEnabled);
      recordBloomInHerbarium();
    }
  }, [recordBloomInHerbarium, ritual.step, soundEnabled]);

  // Close open drawer cleanly on Escape
  useEffect(() => {
    if (!activeDrawer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveDrawer(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeDrawer]);

  const visitGreeting = useMemo(() => getVisitGreeting(visitMemory), [visitMemory]);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        playGardenChime('toggle', true);
      }
      return next;
    });
  }, []);

  const handleOpenLetter = useCallback(() => {
    playGardenChime('envelope', soundEnabled);
    setRitual((prev) => openEnvelope(prev));
  }, [soundEnabled]);

  const handlePlantSeed = useCallback(() => {
    playGardenChime('plant', soundEnabled);
    setRitual((prev) => startPlantingSeed(prev));
  }, [soundEnabled]);

  const handleAdvanceGrowth = useCallback(() => {
    setRitual((prev) => advanceGrowthStage(prev));
  }, []);

  const handleCompleteImmediately = useCallback(() => {
    setRitual((prev) => completeBloomImmediately(prev));
  }, []);

  const handleSecretDiscovered = useCallback(() => {
    setRitual((prev) => markSecretDiscovery(prev, 'mushroomMailboxFound'));
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col bg-[#FFF9EC] text-[#592A35]">
      {/* Dynamic hand-painted Lost & Found header adapting to missing URL length */}
      <LostAndFoundHeader
        requestedPath={requestedPath}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onEnter3DVillage={onEnter3DVillage}
      />

      {/* Full-Viewport Playable 3D Storybook 404 Adventure */}
      <main id="main-content" className="relative flex-1">
        <ThreeStory404World
          requestedPath={requestedPath}
          parcel={parcel}
          isLiveHttp404={isLiveHttp404}
          visitGreeting={visitGreeting}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onOpenGuestbook={() => setActiveDrawer('guestbook')}
          onOpenSeedModal={() => setActiveDrawer('seed')}
          onBloomCompleted={recordBloomInHerbarium}
          onSecretDiscovered={handleSecretDiscovered}
        />

        {/* Dismissible Parchment Modal for Guestbook of the Lost & Seed Keepsake Drawer */}
        {activeDrawer && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={
              activeDrawer === 'guestbook'
                ? 'Guestbook of the Lost'
                : 'Lost Seed Ritual & Keepsake Postcard'
            }
            className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#592A35]/45 p-3 pt-6 sm:p-6 sm:pt-10"
            onClick={(e) => {
              if (e.target === e.currentTarget) setActiveDrawer(null);
            }}
          >
            <div className="animate-storybook-reveal relative w-full max-w-5xl rounded-2xl border border-[#592A35]/25 bg-[#FFF9EC] shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#592A35]/12 bg-[#FFF1CB]/55 px-5 py-3">
                <span className="font-serif text-base font-semibold text-[#592A35]">
                  {activeDrawer === 'guestbook'
                    ? 'Barnaby’s Guestbook of the Lost'
                    : 'Mallow’s Lost Seed & Postcard Drawer'}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveDrawer(null)}
                  aria-label="Return to 3D Meadow"
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md border border-[#592A35]/20 bg-[#FFF9EC] px-3 py-1.5 text-xs font-semibold text-[#592A35] hover:bg-[#FFF1CB]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span>Back to 3D Story</span>
                </button>
              </div>

              <div className="p-3 sm:p-5">
                {activeDrawer === 'guestbook' ? (
                  <GuestbookOfLost
                    currentPath={parcel.displayPath}
                    soundEnabled={soundEnabled}
                    onGoHome={() => window.location.assign('/home')}
                  />
                ) : (
                  <LostSeedRitual
                    requestedPath={requestedPath}
                    parcel={parcel}
                    ritual={ritual}
                    onOpenLetter={handleOpenLetter}
                    onPlantSeed={handlePlantSeed}
                    onAdvanceGrowth={handleAdvanceGrowth}
                    onCompleteImmediately={handleCompleteImmediately}
                    onOpenJournal={() => {
                      setActiveDrawer(null);
                      setJournalOpen(true);
                    }}
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {/* Hidden Herbarium Journal Modal */}
        <SecretDiscovery
          parcel={parcel}
          discoveries={ritual.discoveries}
          visitGreeting={visitGreeting}
          rescuedBlooms={visitMemory.rescuedBlooms}
          activeNotice={activeNotice}
          journalOpen={journalOpen}
          onDismissNotice={() => setActiveNotice(null)}
          onOpenJournal={() => setJournalOpen(true)}
          onCloseJournal={() => setJournalOpen(false)}
        />
      </main>
    </div>
  );
};
