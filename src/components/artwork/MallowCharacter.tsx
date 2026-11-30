import React, { useState } from 'react';

interface MallowCharacterProps {
  mood?: 'curious' | 'happy' | 'proud';
  holdingEnvelope?: boolean;
  onHatClick?: () => void;
  hatDiscovered?: boolean;
  className?: string;
}

/**
 * Original hand-inked storybook SVG illustration of Mallow the Village Mouse.
 * Clicking Mallow's little knitted berry hat triggers a playful tip animation
 * and unlocks a secret message for curious travellers.
 */
export const MallowCharacter: React.FC<MallowCharacterProps> = ({
  mood = 'curious',
  holdingEnvelope = true,
  onHatClick,
  hatDiscovered = false,
  className = '',
}) => {
  const [hatTipped, setHatTipped] = useState(false);

  const handleHatActivate = () => {
    setHatTipped(true);
    onHatClick?.();
    window.setTimeout(() => setHatTipped(false), 750);
  };

  return (
    <div className={`relative inline-flex flex-col items-center select-none ${className}`}>
      {/* Accessible interactive button strictly over Mallow's little hat */}
      {onHatClick && (
        <button
          type="button"
          onClick={handleHatActivate}
          aria-label="Tip Mallow's little knitted berry hat for a secret note"
          title="Tip Mallow's hat"
          className="group absolute top-[2%] left-[29%] z-20 h-[26%] w-[42%] cursor-pointer rounded-full bg-transparent focus-visible:outline-2 focus-visible:outline-[#592A35]"
        >
          <span className="sr-only">Click Mallow&apos;s hat to reveal a secret message</span>
        </button>
      )}

      <svg
        viewBox="0 0 210 240"
        className="h-full w-full overflow-visible drop-shadow-[0_10px_18px_rgba(89,42,53,0.14)]"
        role="img"
        aria-label={
          holdingEnvelope
            ? 'Mallow the little village mouse holding a wax-sealed lost envelope'
            : 'Mallow the little village mouse smiling beside the blooming flower'
        }
      >
        <defs>
          <radialGradient id="mallowFur" cx="42%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFFBF0" />
            <stop offset="68%" stopColor="#F6E5CF" />
            <stop offset="100%" stopColor="#E6C9B0" />
          </radialGradient>
          <radialGradient id="mallowEarInner" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#F8C9BA" />
            <stop offset="100%" stopColor="#DF9E99" />
          </radialGradient>
          <linearGradient id="mallowVest" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#B8C5A8" />
            <stop offset="100%" stopColor="#8E9E7D" />
          </linearGradient>
          <linearGradient id="mallowHat" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D3898C" />
            <stop offset="100%" stopColor="#A65E64" />
          </linearGradient>
        </defs>

        {/* Soft watercolor ground shadow */}
        <ellipse cx="105" cy="224" rx="56" ry="10" fill="#592A35" opacity="0.14" />

        {/* Curled rosy tail */}
        <path
          d="M 136 188 C 174 190, 193 166, 184 140 C 178 122, 160 124, 164 139"
          fill="none"
          stroke="#D7A19E"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M 136 188 C 174 190, 193 166, 184 140 C 178 122, 160 124, 164 139"
          fill="none"
          stroke="#592A35"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Little paws/feet */}
        <ellipse cx="86" cy="216" rx="16" ry="8" fill="#F2D2C4" stroke="#592A35" strokeWidth="2" />
        <ellipse cx="122" cy="216" rx="16" ry="8" fill="#F2D2C4" stroke="#592A35" strokeWidth="2" />

        {/* Plump storybook mouse body */}
        <ellipse cx="104" cy="166" rx="46" ry="50" fill="url(#mallowFur)" stroke="#592A35" strokeWidth="2.2" />

        {/* Cozy sage-green garden keeper waistcoat */}
        <path
          d="M 65 144 C 60 176, 68 205, 88 211 L 103 206 L 103 142 Z"
          fill="url(#mallowVest)"
          stroke="#592A35"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M 143 144 C 148 176, 140 205, 120 211 L 105 206 L 105 142 Z"
          fill="url(#mallowVest)"
          stroke="#592A35"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Brass buttons */}
        <circle cx="96" cy="164" r="2.7" fill="#FFF1CB" stroke="#592A35" strokeWidth="1.4" />
        <circle cx="96" cy="180" r="2.7" fill="#FFF1CB" stroke="#592A35" strokeWidth="1.4" />
        <circle cx="96" cy="196" r="2.7" fill="#FFF1CB" stroke="#592A35" strokeWidth="1.4" />

        {/* Woven postal satchel strap */}
        <path
          d="M 76 134 C 95 154, 122 170, 142 184"
          fill="none"
          stroke="#8C5845"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <rect
          x="130"
          y="170"
          width="24"
          height="22"
          rx="5"
          transform="rotate(-8 142 181)"
          fill="#C7926A"
          stroke="#592A35"
          strokeWidth="2"
        />
        <path
          d="M 131 176 L 143 183 L 154 174"
          fill="none"
          stroke="#592A35"
          strokeWidth="1.6"
        />

        {/* Round storybook mouse ears */}
        <g>
          <circle cx="66" cy="74" r="26" fill="url(#mallowFur)" stroke="#592A35" strokeWidth="2.2" />
          <circle cx="67" cy="76" r="16" fill="url(#mallowEarInner)" />
          <circle cx="142" cy="74" r="26" fill="url(#mallowFur)" stroke="#592A35" strokeWidth="2.2" />
          <circle cx="141" cy="76" r="16" fill="url(#mallowEarInner)" />
        </g>

        {/* Head */}
        <ellipse cx="104" cy="104" rx="40" ry="35" fill="url(#mallowFur)" stroke="#592A35" strokeWidth="2.2" />

        {/* Rosy cheeks */}
        <ellipse cx="77" cy="112" rx="8.5" ry="5.5" fill="#F8C9BA" opacity="0.85" />
        <ellipse cx="131" cy="112" rx="8.5" ry="5.5" fill="#F8C9BA" opacity="0.85" />

        {/* Expressive eyes */}
        {mood === 'proud' ? (
          <>
            <path d="M 83 100 Q 89 94 95 100" fill="none" stroke="#592A35" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M 113 100 Q 119 94 125 100" fill="none" stroke="#592A35" strokeWidth="2.6" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="89" cy="99" r="5" fill="#592A35" />
            <circle cx="87.2" cy="97.2" r="1.7" fill="#FFF9EC" />
            <circle cx="119" cy="99" r="5" fill="#592A35" />
            <circle cx="117.2" cy="97.2" r="1.7" fill="#FFF9EC" />
          </>
        )}

        {/* Tiny pink nose & gentle smile */}
        <ellipse cx="104" cy="109" rx="5.2" ry="3.8" fill="#C9767C" stroke="#592A35" strokeWidth="1.5" />
        <path
          d={mood === 'curious' ? 'M 97 117 Q 104 122 111 117' : 'M 95 116 Q 104 126 113 116'}
          fill="none"
          stroke="#592A35"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Delicate whiskers */}
        <g stroke="#592A35" strokeWidth="1.35" strokeLinecap="round" opacity="0.72">
          <line x1="76" y1="108" x2="54" y2="104" />
          <line x1="75" y1="113" x2="52" y2="115" />
          <line x1="132" y1="108" x2="154" y2="104" />
          <line x1="133" y1="113" x2="156" y2="115" />
        </g>

        {/* Knitted berry postal cap (tips playfully when clicked) */}
        <g
          style={{
            transformOrigin: '104px 66px',
            transform: hatTipped ? 'translateY(-10px) rotate(-14deg)' : 'rotate(-3deg)',
            transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Cap dome */}
          <path
            d="M 74 68 C 76 34, 128 32, 134 68 Z"
            fill="url(#mallowHat)"
            stroke="#592A35"
            strokeWidth="2.2"
          />
          {/* Knitted rib brim */}
          <rect
            x="70"
            y="63"
            width="68"
            height="12"
            rx="6"
            fill="#FFF1CB"
            stroke="#592A35"
            strokeWidth="2"
          />
          {/* Little leaf & strawberry pom-pom */}
          <path
            d="M 103 36 C 110 24, 125 25, 122 36 C 115 39, 108 40, 103 36 Z"
            fill="#A9B69A"
            stroke="#592A35"
            strokeWidth="1.6"
          />
          <circle cx="102" cy="36" r="5.5" fill="#F8C9BA" stroke="#592A35" strokeWidth="1.6" />
          {hatDiscovered && (
            <circle cx="102" cy="36" r="2" fill="#592A35" />
          )}
        </g>

        {/* Tiny returned envelope held in Mallow's paws */}
        {holdingEnvelope ? (
          <g transform="translate(52, 152) rotate(-7)">
            <rect
              x="0"
              y="0"
              width="58"
              height="38"
              rx="4"
              fill="#FFF9EC"
              stroke="#592A35"
              strokeWidth="2"
            />
            <path d="M 2 3 L 29 22 L 56 3" fill="none" stroke="#592A35" strokeWidth="1.7" />
            <circle cx="29" cy="21" r="5.5" fill="#B87579" stroke="#592A35" strokeWidth="1.4" />
            {/* Front paws clasping envelope */}
            <ellipse cx="7" cy="21" rx="8" ry="6" fill="#F2D2C4" stroke="#592A35" strokeWidth="1.8" />
            <ellipse cx="51" cy="21" rx="8" ry="6" fill="#F2D2C4" stroke="#592A35" strokeWidth="1.8" />
          </g>
        ) : (
          <>
            <ellipse cx="72" cy="166" rx="10" ry="7" transform="rotate(-24 72 166)" fill="#F2D2C4" stroke="#592A35" strokeWidth="1.8" />
            <ellipse cx="136" cy="166" rx="10" ry="7" transform="rotate(24 136 166)" fill="#F2D2C4" stroke="#592A35" strokeWidth="1.8" />
          </>
        )}
      </svg>
    </div>
  );
};
