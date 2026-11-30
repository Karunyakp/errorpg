import React from 'react';

interface PostalStampProps {
  variant?: 'lost-404' | 'secret-bloom';
  className?: string;
}

/**
 * Vintage perforated postal stamp SVG.
 * - 'lost-404': Displays the signature "404 — LOST IN THE GARDEN" postmark.
 * - 'secret-bloom': Secret illustrated botanical stamp awarded after blooming the lost seed.
 */
export const PostalStamp: React.FC<PostalStampProps> = ({
  variant = 'lost-404',
  className = '',
}) => {
  if (variant === 'secret-bloom') {
    return (
      <div
        className={`animate-stamp-settle inline-flex items-center gap-3 rounded-sm border border-[#B87579]/60 bg-[#FFF9EC] px-3.5 py-2.5 shadow-sm ${className}`}
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, rgba(248, 201, 186, 0.35), transparent 70%)',
        }}
        role="img"
        aria-label="Secret illustrated postal stamp: Bloom Keeper of Mallow's Missing Garden"
      >
        <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0" aria-hidden="true">
          <rect
            x="4"
            y="4"
            width="56"
            height="56"
            rx="4"
            fill="#FFF1CB"
            stroke="#592A35"
            strokeWidth="1.8"
            strokeDasharray="3 2"
          />
          <circle cx="32" cy="32" r="21" fill="none" stroke="#B87579" strokeWidth="1.4" />
          {/* Little blooming blossom */}
          <path d="M32 45 V30" stroke="#6E825E" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M32 39 C26 37 24 33 27 31 C29 30 31 33 32 36" fill="#A9B69A" stroke="#592A35" strokeWidth="1.2" />
          <path d="M32 37 C38 35 40 31 37 29 C35 28 33 31 32 34" fill="#A9B69A" stroke="#592A35" strokeWidth="1.2" />
          <circle cx="32" cy="24" r="5" fill="#F8C9BA" stroke="#592A35" strokeWidth="1.2" />
          <circle cx="26" cy="27" r="4.5" fill="#F8C9BA" stroke="#592A35" strokeWidth="1.2" />
          <circle cx="38" cy="27" r="4.5" fill="#F8C9BA" stroke="#592A35" strokeWidth="1.2" />
          <circle cx="32" cy="27" r="3.4" fill="#FFF1CB" stroke="#592A35" strokeWidth="1.2" />
        </svg>
        <div className="leading-tight">
          <p className="font-serif text-sm font-semibold tracking-wide text-[#592A35]">
            Secret Botanical Stamp
          </p>
          <p className="mt-0.5 text-xs text-[#7D4B55]">
            Keeper of the Lost Bloom · Post Office Seal
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`inline-block -rotate-2 select-none ${className}`}
      role="img"
      aria-label="Postal stamp reading 404 — Lost in the Garden"
    >
      <svg
        viewBox="0 0 248 84"
        className="h-auto w-[144px] sm:w-[216px] lg:w-[244px] drop-shadow-[0_4px_10px_rgba(89,42,53,0.12)]"
      >
        {/* Perforated vintage stamp outer edge */}
        <path
          d="M 8 6 L 240 6 L 242 8 L 242 76 L 240 78 L 8 78 L 6 76 L 6 8 Z"
          fill="#FFF1CB"
          stroke="#592A35"
          strokeWidth="2"
          strokeDasharray="6 4"
        />
        <rect
          x="13"
          y="13"
          width="222"
          height="58"
          rx="2"
          fill="#FFF9EC"
          stroke="#B87579"
          strokeWidth="1.4"
        />
        {/* Tiny strawberry botanical emblem on the left */}
        <g transform="translate(26, 23)">
          <circle cx="17" cy="19" r="16" fill="#F8C9BA" opacity="0.45" />
          <path
            d="M 17 10 C 12 10, 9 16, 11 22 C 13 27, 17 30, 17 30 C 17 30, 21 27, 23 22 C 25 16, 22 10, 17 10 Z"
            fill="#C96B70"
            stroke="#592A35"
            strokeWidth="1.4"
          />
          <path
            d="M 12 11 Q 17 14 22 11 Q 19 8 17 7 Q 15 8 12 11 Z"
            fill="#A9B69A"
            stroke="#592A35"
            strokeWidth="1.2"
          />
          <circle cx="15" cy="18" r="0.9" fill="#FFF1CB" />
          <circle cx="19" cy="19" r="0.9" fill="#FFF1CB" />
          <circle cx="17" cy="24" r="0.9" fill="#FFF1CB" />
        </g>

        {/* Stamp text */}
        <text
          x="68"
          y="37"
          fill="#592A35"
          fontFamily="Fraunces, Georgia, serif"
          fontSize="15.5"
          fontWeight="700"
          letterSpacing="0.8"
        >
          404 — LOST IN
        </text>
        <text
          x="68"
          y="55"
          fill="#592A35"
          fontFamily="Fraunces, Georgia, serif"
          fontSize="15.5"
          fontWeight="700"
          letterSpacing="0.8"
        >
          THE GARDEN
        </text>

        {/* Subtle circular postmark cancel waves */}
        <path
          d="M 192 22 Q 204 18 216 22 M 192 30 Q 204 26 216 30 M 192 38 Q 204 34 216 38"
          fill="none"
          stroke="#B87579"
          strokeWidth="1.2"
          opacity="0.65"
        />
      </svg>
    </div>
  );
};
