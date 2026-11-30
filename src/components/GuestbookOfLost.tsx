import React, { useState, useEffect, useCallback } from 'react';
import {
  Heart,
  Send,
  Sparkles,
  Trash2,
  Compass,
  CheckCircle2,
} from 'lucide-react';
import {
  type GuestbookEntry,
  type GuestbookStamp,
  MAX_GUESTBOOK_MESSAGE_LENGTH,
  MAX_GUESTBOOK_AUTHOR_LENGTH,
  addGuestbookEntry,
  createGuestbookEntry,
  formatEntryTimestamp,
  loadGuestbookEntries,
  removeGuestbookEntry,
  saveGuestbookEntries,
  toggleEntryLantern,
  validateGuestbookMessage,
} from '../utils/guestbook';
import { playGardenChime } from '../utils/gardenAudio';

interface GuestbookOfLostProps {
  currentPath: string;
  soundEnabled: boolean;
  onGoHome?: () => void;
  onNoteSigned?: () => void;
}

const STAMP_OPTIONS: Array<{
  id: GuestbookStamp;
  label: string;
  symbol: string;
  hint: string;
  color: string;
}> = [
  {
    id: 'clover',
    label: 'Clover',
    symbol: '🍀',
    hint: 'Gentle luck on the road',
    color: '#A9B69A',
  },
  {
    id: 'rose',
    label: 'Wild Rose',
    symbol: '🌸',
    hint: 'Warmth and sweet tea',
    color: '#B87579',
  },
  {
    id: 'lantern',
    label: 'Guiding Lantern',
    symbol: '🏮',
    hint: 'Light in the woods',
    color: '#8C5845',
  },
  {
    id: 'acorn',
    label: 'Pocket Acorn',
    symbol: '🌰',
    hint: 'Safe shelter & rest',
    color: '#7C4B55',
  },
];

export const GuestbookOfLost: React.FC<GuestbookOfLostProps> = ({
  currentPath,
  soundEnabled,
  onGoHome,
  onNoteSigned,
}) => {
  const [entries, setEntries] = useState<GuestbookEntry[]>([]);
  const [author, setAuthor] = useState('');
  const [message, setMessage] = useState('');
  const [selectedStamp, setSelectedStamp] = useState<GuestbookStamp>('clover');
  const [formError, setFormError] = useState<string | null>(null);
  const [justShared, setJustShared] = useState(false);

  useEffect(() => {
    setEntries(loadGuestbookEntries());
  }, []);

  const handleWarmLantern = useCallback(
    (entryId: string) => {
      playGardenChime('secret', soundEnabled);
      setEntries((prev) => {
        const next = toggleEntryLantern(prev, entryId);
        saveGuestbookEntries(next);
        return next;
      });
    },
    [soundEnabled],
  );

  const handleDeleteMyEntry = useCallback((entryId: string) => {
    setEntries((prev) => {
      const next = removeGuestbookEntry(prev, entryId);
      saveGuestbookEntries(next);
      return next;
    });
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateGuestbookMessage(message);
    if (!validation.valid) {
      setFormError(validation.error);
      return;
    }
    setFormError(null);

    const newEntry = createGuestbookEntry({
      author: author.trim() || 'A Wandering Traveller',
      message: message.trim(),
      lostPath: currentPath,
      stamp: selectedStamp,
    });

    playGardenChime('bloom', soundEnabled);

    const updated = addGuestbookEntry(entries, newEntry);
    setEntries(updated);
    saveGuestbookEntries(updated);
    onNoteSigned?.();

    setMessage('');
    setJustShared(true);
    setTimeout(() => setJustShared(false), 4500);
  };

  const totalLanterns = entries.reduce((acc, curr) => acc + curr.lanterns, 0);

  return (
    <section
      id="guestbook-of-the-lost"
      aria-labelledby="guestbook-heading"
      className="storybook-plate paper-grain relative mx-auto w-full max-w-6xl overflow-hidden rounded-xl border border-[#592A35]/15 bg-[#FFF9EC] p-5 sm:p-8"
    >
      {/* Editorial Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#592A35]/12 pb-6 md:flex-row md:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#8E535C]">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>POST OFFICE REGISTRY · 404 WISH LEDGER</span>
          </div>
          <h2
            id="guestbook-heading"
            className="mt-1 font-serif text-2xl font-semibold text-[#592A35] sm:text-3xl"
          >
            Guestbook of the Lost
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#6B3B45]">
            When you land on a page that doesn&apos;t exist, leave a note for the next person who
            loses their way. Every warm thought stays tucked in Barnaby&apos;s wooden bureau.
          </p>
        </div>

        {/* Quiet unboxed metadata */}
        <div className="flex items-center gap-3 text-xs text-[#7C4B55]">
          <span>
            <strong className="font-semibold text-[#592A35] tabular-nums">{entries.length}</strong>{' '}
            wishes recorded
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-semibold text-[#592A35] tabular-nums">{totalLanterns}</strong>{' '}
            lanterns lit
          </span>
        </div>
      </div>

      <div className="mt-7 grid items-start gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        {/* Left Column: Public Notes Board */}
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-[#7C4B55]">
            <span className="font-medium">Wishes left by previous wanderers:</span>
            <span>Saved in visitor ledger</span>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="List of visitor wishes"
            className="flex max-h-[580px] flex-col gap-4 overflow-y-auto pr-1 focus-visible:outline-[#592A35]"
          >
            {entries.map((entry) => {
              const stampMeta =
                STAMP_OPTIONS.find((s) => s.id === entry.stamp) || STAMP_OPTIONS[0];

              return (
                <article
                  key={entry.id}
                  className="group relative rounded-lg border border-[#592A35]/15 bg-[#FFF1CB]/40 p-4 transition-all duration-150 hover:border-[#592A35]/30 hover:bg-[#FFF1CB]/60 sm:p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-[#592A35]/20 bg-[#FFF9EC] text-sm shadow-xs"
                        aria-hidden="true"
                        title={stampMeta.hint}
                      >
                        {stampMeta.symbol}
                      </span>
                      <div>
                        <h3 className="font-serif text-sm font-semibold text-[#592A35]">
                          {entry.author}
                        </h3>
                        <p className="text-[11px] text-[#7C4B55]">
                          Lost from <span className="font-mono text-[#592A35]">{entry.lostPath}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-[#8E535C]">
                        {formatEntryTimestamp(entry.createdAt)}
                      </span>

                      {entry.authoredByMe && (
                        <button
                          type="button"
                          onClick={() => handleDeleteMyEntry(entry.id)}
                          title="Remove my note"
                          aria-label="Remove my note"
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-[#8E535C] opacity-60 hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p
                    className="mt-3 text-lg leading-snug text-[#592A35] sm:text-xl"
                    style={{ fontFamily: 'var(--font-hand)' }}
                  >
                    &ldquo;{entry.message}&rdquo;
                  </p>

                  <div className="mt-3.5 flex items-center justify-between border-t border-[#592A35]/10 pt-2.5">
                    <span className="text-[11px] text-[#8E535C] italic">
                      {stampMeta.hint}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleWarmLantern(entry.id)}
                      className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        entry.lanternedByMe
                          ? 'bg-[#B87579] text-[#FFF9EC]'
                          : 'border border-[#592A35]/20 bg-[#FFF9EC] text-[#592A35] hover:bg-[#FFF1CB]'
                      }`}
                      aria-label={`Warm lantern for ${entry.author}. Currently ${entry.lanterns} lanterns.`}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          entry.lanternedByMe ? 'fill-current text-[#FFF9EC]' : 'text-[#B87579]'
                        }`}
                      />
                      <span className="tabular-nums font-semibold">{entry.lanterns}</span>
                      <span className="hidden sm:inline">
                        {entry.lanternedByMe ? 'Warmed' : 'Warm'}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Right Column: Write a Wish Form */}
        <div className="sticky top-20 rounded-lg border border-[#592A35]/15 bg-[#FFF1CB]/30 p-5 sm:p-6">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-[#8E535C]">
            <Sparkles className="h-3.5 w-3.5 text-[#B87579]" aria-hidden="true" />
            <span>LEAVE YOUR WISH BEHIND</span>
          </div>

          <h3 className="mt-1 font-serif text-xl font-semibold text-[#592A35]">
            Pen a note to the next visitor
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#6B3B45]">
            Your note will be displayed here whenever someone takes a wrong turn into{' '}
            <span className="font-mono font-medium text-[#592A35]">{currentPath}</span>.
          </p>

          {justShared && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-md border border-[#A9B69A] bg-[#FFF9EC] p-3 text-xs font-medium text-[#425335]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6A8059]" />
              <span>Your wish has been pinned to the village registry!</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="guestbook-author"
                className="block text-xs font-semibold text-[#592A35]"
              >
                Your Traveler Name or Pen Name
              </label>
              <input
                id="guestbook-author"
                type="text"
                maxLength={MAX_GUESTBOOK_AUTHOR_LENGTH}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g. Robin of the Brambles, Lost Explorer"
                className="mt-1.5 w-full rounded-md border border-[#592A35]/25 bg-[#FFF9EC] px-3.5 py-2 text-sm text-[#592A35] placeholder-[#7C4B55]/60 focus-visible:border-[#592A35] focus-visible:outline-hidden"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="guestbook-message"
                  className="block text-xs font-semibold text-[#592A35]"
                >
                  Your Wish or Encouragement
                </label>
                <span className="text-[11px] tabular-nums text-[#8E535C]">
                  {message.length}/{MAX_GUESTBOOK_MESSAGE_LENGTH}
                </span>
              </div>
              <textarea
                id="guestbook-message"
                rows={3}
                required
                maxLength={MAX_GUESTBOOK_MESSAGE_LENGTH}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="May you find the warm tea and peaceful gardens you were searching for..."
                className="mt-1.5 w-full resize-none rounded-md border border-[#592A35]/25 bg-[#FFF9EC] p-3 text-sm text-[#592A35] placeholder-[#7C4B55]/60 focus-visible:border-[#592A35] focus-visible:outline-hidden"
              />
              {formError && (
                <p className="mt-1 text-xs font-medium text-[#B87579]">{formError}</p>
              )}
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#592A35]">
                Pick a Botanical Postmark Stamp
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {STAMP_OPTIONS.map((stamp) => {
                  const isSelected = selectedStamp === stamp.id;
                  return (
                    <button
                      key={stamp.id}
                      type="button"
                      onClick={() => setSelectedStamp(stamp.id)}
                      className={`flex cursor-pointer items-center gap-2 rounded-md border p-2 text-left text-xs transition-colors ${
                        isSelected
                          ? 'border-[#592A35] bg-[#FFF9EC] font-semibold text-[#592A35] shadow-xs'
                          : 'border-[#592A35]/15 bg-[#FFF1CB]/40 text-[#6B3B45] hover:bg-[#FFF9EC]'
                      }`}
                    >
                      <span className="text-base" aria-hidden="true">
                        {stamp.symbol}
                      </span>
                      <span className="truncate">{stamp.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#592A35] px-4 py-2.5 text-sm font-semibold text-[#FFF9EC] transition-colors hover:bg-[#6E3643]"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Pin Wish to Post Office</span>
              </button>
            </div>
          </form>

          {onGoHome && (
            <div className="mt-5 border-t border-[#592A35]/10 pt-4 text-center">
              <button
                type="button"
                onClick={onGoHome}
                className="text-xs text-[#6B3B45] underline-offset-4 hover:text-[#592A35] hover:underline"
              >
                Ready to head back? Return to Village Home →
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
