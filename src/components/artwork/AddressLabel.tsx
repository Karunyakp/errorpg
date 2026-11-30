import React from 'react';
import type { LostParcelMetadata } from '../../utils/routing';

interface AddressLabelProps {
  parcel: LostParcelMetadata;
}

/**
 * Tactile handmade luggage tag displaying the actual missing URL in
 * handwritten ink alongside the village parcel code and meadow sector.
 */
export const AddressLabel: React.FC<AddressLabelProps> = ({ parcel }) => {
  return (
    <div
      className="relative inline-flex max-w-full flex-col gap-1.5 rounded-sm border border-[#B87579]/45 bg-[#FFF9EC] px-5 py-3.5 shadow-[0_6px_18px_-12px_rgba(89,42,53,0.3)]"
      aria-label={`Missing address label for ${parcel.displayPath}`}
    >
      {/* Brass eyelet hole */}
      <span
        aria-hidden="true"
        className="absolute top-3 right-3 flex h-4 w-4 items-center justify-center rounded-full border border-[#B87579] bg-[#FFF1CB]"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#592A35]/40" />
      </span>

      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 pr-6 text-xs text-[#7C4B55]">
        <span>Returned Address Label</span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">Parcel {parcel.parcelCode}</span>
        <span aria-hidden="true">·</span>
        <span>{parcel.meadowSector}</span>
      </div>

      <p
        className="break-all font-[var(--font-hand)] text-2xl leading-snug font-semibold text-[#592A35] sm:text-[1.7rem]"
        style={{ fontFamily: 'var(--font-hand)' }}
      >
        {parcel.displayPath}
      </p>

      <p className="text-xs text-[#7C4B55]">
        Seed variety detected: <strong className="font-semibold text-[#592A35]">{parcel.seedVariety}</strong>
      </p>
    </div>
  );
};
