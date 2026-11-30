import React from 'react';
import { Compass, Flower2, Home } from 'lucide-react';

interface HeaderProps {
  currentView: 'home' | 'not-found' | 'village-3d';
  onEnter3DVillage: () => void;
}

/**
 * Editorial top navigation bar for Mallow's Missing Garden safe home sanctuary.
 */
export const Header: React.FC<HeaderProps> = ({
  currentView,
  onEnter3DVillage,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[#592A35]/10 bg-[#FFF9EC]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 sm:py-3 lg:px-8">
        <a
          href="/home"
          className="group flex min-w-0 items-center gap-2.5 text-left focus-visible:outline-[#592A35] sm:gap-3"
        >
          <svg
            viewBox="0 0 44 44"
            className="h-8 w-8 shrink-0 transition-transform duration-200 group-hover:-rotate-3 sm:h-10 sm:w-10"
            aria-hidden="true"
          >
            <circle cx="22" cy="22" r="20" fill="#FFF1CB" stroke="#592A35" strokeWidth="1.6" />
            <rect
              x="10"
              y="18"
              width="24"
              height="16"
              rx="2.5"
              fill="#FFF9EC"
              stroke="#592A35"
              strokeWidth="1.6"
            />
            <path d="M11 19 L22 27 L33 19" fill="none" stroke="#592A35" strokeWidth="1.5" />
            <circle cx="22" cy="26" r="2.6" fill="#B87579" />
            <path d="M22 18 V11" stroke="#592A35" strokeWidth="1.6" strokeLinecap="round" />
            <path
              d="M22 14 C17 13 15 10 17 8 C19 7 21 10 22 13"
              fill="#A9B69A"
              stroke="#592A35"
              strokeWidth="1.2"
            />
            <path
              d="M22 13 C27 12 29 9 27 7 C25 6 23 9 22 12"
              fill="#A9B69A"
              stroke="#592A35"
              strokeWidth="1.2"
            />
          </svg>
          <div className="min-w-0">
            <span className="block truncate font-serif text-[15px] leading-tight font-semibold tracking-tight text-[#592A35] sm:text-xl">
              Mallow&apos;s Missing Garden
            </span>
            <span className="block truncate text-[9px] font-medium tracking-[0.13em] text-[#8A545E] sm:text-[10px] sm:tracking-[0.18em]">
              VILLAGE HEARTH SANCTUARY
            </span>
          </div>
        </a>

        <nav aria-label="Village navigation" className="hidden items-center gap-7 text-sm font-medium text-[#6B3A45] md:flex">
          <a
            href="/home"
            className={`whitespace-nowrap transition-colors hover:text-[#592A35] ${
              currentView === 'home' ? 'text-[#592A35] underline decoration-[#B87579] underline-offset-4' : ''
            }`}
          >
            Village Home
          </a>
          <a
            href="/this-page-does-not-exist"
            className="inline-flex items-center gap-1.5 whitespace-nowrap transition-colors hover:text-[#592A35]"
          >
            <Flower2 className="h-3.5 w-3.5" aria-hidden="true" />
            404 Garden
          </a>
          <button
            type="button"
            onClick={onEnter3DVillage}
            className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors hover:text-[#592A35] ${
              currentView === 'village-3d' ? 'text-[#592A35] underline decoration-[#B87579] underline-offset-4' : ''
            }`}
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            3D Meadow
          </button>
        </nav>

        <div className="flex shrink-0 items-center">
          <a
            href="/this-page-does-not-exist"
            className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-md bg-[#592A35] px-3 py-1.5 text-xs font-semibold text-[#FFF9EC] transition-colors duration-150 hover:bg-[#6E3643] sm:min-h-[40px] sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
          >
            <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Visit 404 Page</span>
          </a>
        </div>
      </div>
    </header>
  );
};

