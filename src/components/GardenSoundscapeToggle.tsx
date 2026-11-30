import React, { useState, useEffect, useCallback } from 'react';
import { Wind } from 'lucide-react';
import {
  isGardenSoundscapeActive,
  startGardenSoundscape,
  stopGardenSoundscape,
} from '../utils/gardenAudio';

interface GardenSoundscapeToggleProps {
  className?: string;
}

export const GardenSoundscapeToggle: React.FC<GardenSoundscapeToggleProps> = ({
  className = '',
}) => {
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    setIsPlaying(isGardenSoundscapeActive());
    return () => {
      stopGardenSoundscape();
    };
  }, []);

  const handleToggle = useCallback(() => {
    if (isPlaying) {
      stopGardenSoundscape();
      setIsPlaying(false);
    } else {
      const started = startGardenSoundscape();
      setIsPlaying(started);
    }
  }, [isPlaying]);

  return (
    <div
      className={`fixed right-4 bottom-4 z-40 transition-transform sm:right-6 sm:bottom-5 ${className}`}
    >
      <div className="storybook-plate flex items-center gap-3 rounded-xl border border-[#592A35]/20 bg-[#FFF9EC]/95 px-3.5 py-2 shadow-[0_8px_20px_rgba(89,42,53,0.14)] backdrop-blur-xs">
        {/* Soft wind emblem with gentle animated breeze bars when active */}
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#592A35]/15 bg-[#FFF1CB]">
          {isPlaying ? (
            <div className="flex h-4 items-end gap-0.5" aria-hidden="true">
              <span
                className="animate-sound-bar h-3 w-0.5 rounded-full bg-[#592A35]"
                style={{ animationDelay: '0ms' }}
              />
              <span
                className="animate-sound-bar h-4 w-0.5 rounded-full bg-[#B87579]"
                style={{ animationDelay: '180ms' }}
              />
              <span
                className="animate-sound-bar h-2.5 w-0.5 rounded-full bg-[#5B724E]"
                style={{ animationDelay: '340ms' }}
              />
            </div>
          ) : (
            <Wind className="h-4 w-4 text-[#592A35] opacity-75" aria-hidden="true" />
          )}
        </div>

        {/* Text descriptions */}
        <div className="flex flex-col text-left">
          <span className="font-serif text-xs leading-tight font-semibold text-[#592A35]">
            Garden Soundscape
          </span>
          <span className="text-[11px] text-[#7C4B55]">
            {isPlaying ? 'Soft wind & crickets' : 'Nature sounds off'}
          </span>
        </div>

        {/* Tactile Toggle Switch */}
        <button
          type="button"
          role="switch"
          aria-checked={isPlaying}
          aria-label={
            isPlaying
              ? 'Turn off ambient garden soundscape'
              : 'Turn on ambient garden soundscape (soft wind and distant crickets)'
          }
          onClick={handleToggle}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-[#592A35]/30 transition-colors focus-visible:outline-[#592A35] ${
            isPlaying ? 'bg-[#592A35]' : 'bg-[#EAD7BC]'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-[#FFF9EC] shadow-sm transition-transform ${
              isPlaying ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>
    </div>
  );
};
