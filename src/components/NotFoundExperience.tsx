import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { HeroVillageScene } from './HeroVillageScene';
import { HelpfulNavigation } from './HelpfulNavigation';
import { LostSeedRitual } from './LostSeedRitual';
import { SecretDiscovery } from './SecretDiscovery';

interface NotFoundExperienceProps {
  requestedPath: string;
  isLiveHttp404: boolean;
  onEnter3DVillage: () => void;
}

/**
 * Complete custom HTTP 404 storybook page for Mallow's Missing Garden.
 * Rendered directly at the missing URL without redirecting to /404.
 */
export const NotFoundExperience: React.FC<NotFoundExperienceProps> = ({
  requestedPath,
  isLiveHttp404,
  onEnter3DVillage,
}) => {
  const parcel = useMemo(() => formatMissingPath(requestedPath), [requestedPath]);
  const [ritual, setRitual] = useState<RitualState>(INITIAL_RITUAL_STATE);
  const [activeNotice, setActiveNotice] = useState<'hat' | 'mailbox' | null>(null);
  const [journalOpen, setJournalOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false); // Strictly silent by default
  const [visitMemory, setVisitMemory] = useState<VisitMemoryState>(EMPTY_VISIT_MEMORY);
  const bloomChimedRef = useRef(false);

  // Record returning visits once on mount so Mallow surprises visitors on visit 1, 2, and 3+
  useEffect(() => {
    const loaded = loadVisitMemory();
    const updated = recordLostVisit(loaded);
    saveVisitMemory(updated);
    setVisitMemory(updated);
  }, []);

  // Press bloomed flower into the traveller's Herbarium & chime softly if unmuted
  useEffect(() => {
    if (ritual.step === 'bloomed' && !bloomChimedRef.current) {
      bloomChimedRef.current = true;
      playGardenChime('bloom', soundEnabled);
      setVisitMemory((prev) => {
        const next = recordRescuedBloom(prev, {
          path: parcel.displayPath,
          seedVariety: parcel.seedVariety,
          parcelCode: parcel.parcelCode,
        });
        saveVisitMemory(next);
        return next;
      });
    }
  }, [parcel.displayPath, parcel.parcelCode, parcel.seedVariety, ritual.step, soundEnabled]);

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

  const handleHatClick = useCallback(() => {
    playGardenChime('secret', soundEnabled);
    setRitual((prev) => markSecretDiscovery(prev, 'hatWhispered'));
    setActiveNotice('hat');
  }, [soundEnabled]);

  const handleMailboxClick = useCallback(() => {
    playGardenChime('secret', soundEnabled);
    setRitual((prev) => markSecretDiscovery(prev, 'mushroomMailboxFound'));
    setActiveNotice('mailbox');
  }, [soundEnabled]);

  const handleScrollToSeed = useCallback(() => {
    const el = document.getElementById('lost-seed-ritual');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <div className="min-h-screen bg-[#FFF9EC] text-[#592A35]">
      <LostAndFoundHeader
        requestedPath={requestedPath}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onEnter3DVillage={onEnter3DVillage}
      />

      <main id="main-content">
        <HeroVillageScene
          parcel={parcel}
          isLiveHttp404={isLiveHttp404}
          visitGreeting={visitGreeting}
          bloomed={ritual.step === 'bloomed'}
          hatDiscovered={ritual.discoveries.hatWhispered}
          mailboxDiscovered={ritual.discoveries.mushroomMailboxFound}
          onHatClick={handleHatClick}
          onMailboxClick={handleMailboxClick}
          onScrollToSeed={handleScrollToSeed}
        />

        <HelpfulNavigation
          requestedPath={parcel.displayPath}
          onEnter3DVillage={onEnter3DVillage}
        />

        <LostSeedRitual
          requestedPath={requestedPath}
          parcel={parcel}
          ritual={ritual}
          onOpenLetter={handleOpenLetter}
          onPlantSeed={handlePlantSeed}
          onAdvanceGrowth={handleAdvanceGrowth}
          onCompleteImmediately={handleCompleteImmediately}
          onOpenJournal={() => setJournalOpen(true)}
        />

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

      <footer className="border-t border-[#592A35]/10 bg-[#FFF1CB]/35 py-7">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-[#7C4B55] sm:flex-row sm:px-6 lg:px-8">
          <p className="font-serif text-sm text-[#592A35]">
            Mallow&apos;s Missing Garden · Somewhere between lost and found, a little magic grows.
          </p>
          <div className="flex items-center gap-5">
            <a href="/home" className="underline-offset-4 hover:text-[#592A35] hover:underline">
              Village Home
            </a>
            <a
              href="/this-page-does-not-exist"
              className="underline-offset-4 hover:text-[#592A35] hover:underline"
            >
              Clover Lane 404
            </a>
            <a
              href="/garden/flowers/missing-page"
              className="underline-offset-4 hover:text-[#592A35] hover:underline"
            >
              Nested Garden 404
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

