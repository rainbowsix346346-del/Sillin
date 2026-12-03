import { memo } from 'react';
import { motion } from 'motion/react';
import {
  Home,
  Compass,
  Library,
  Settings,
  Disc3,
} from 'lucide-react';
import { AccentPalette, TabId, Track } from '../types/music';
import { BOUNCY_SPRING } from '../data/catalog';
import { Translations } from '../utils/i18n';
import { CoverArt } from './CoverArt';

interface BottomNavProps {
  activeTab: TabId;
  currentTrack: Track | null;
  isPlaying: boolean;
  progressRatio: number;
  accentPalette: AccentPalette;
  t: Translations;
  onSelectTab: (tab: TabId) => void;
  onOpenNowPlaying: () => void;
}

/**
 * 4-Tab Studio Bottom Navigation Bar with a Curved Elevated Center Notch
 * holding the circular spinning album-art disc of the currently playing track.
 * - Zero duplicate floating mini-player above the bar.
 * - Smooth GPU-accelerated CSS rotation paused seamlessly when playback pauses.
 */
function BottomNavInner({
  activeTab,
  currentTrack,
  isPlaying,
  progressRatio,
  accentPalette,
  t,
  onSelectTab,
  onOpenNowPlaying,
}: BottomNavProps) {
  const leftTabs: { id: TabId; label: string; icon: typeof Home }[] = [
    { id: 'home', label: t.navHome, icon: Home },
    { id: 'explore', label: t.navBrowse, icon: Compass },
  ];

  const rightTabs: { id: TabId; label: string; icon: typeof Library }[] = [
    { id: 'library', label: t.navLibrary, icon: Library },
    { id: 'settings', label: t.navSettings, icon: Settings },
  ];

  const clampedProgress = Math.max(0, Math.min(1, progressRatio));
  const ringRadius = 29;
  const circumference = 2 * Math.PI * ringRadius;
  const dashOffset = circumference * (1 - clampedProgress);

  const renderTabButton = (item: {
    id: TabId;
    label: string;
    icon: typeof Home;
  }) => {
    const Icon = item.icon;
    const active =
      activeTab === item.id || (item.id === 'home' && activeTab === 'search');

    return (
      <motion.button
        key={item.id}
        type="button"
        whileTap={{ scale: 0.9 }}
        transition={BOUNCY_SPRING}
        onClick={() => onSelectTab(item.id)}
        aria-current={active ? 'page' : undefined}
        aria-label={item.label}
        data-testid={`nav-tab-${item.id}`}
        className="relative flex flex-col items-center justify-center min-h-[48px] min-w-[56px] px-2 py-1 rounded-2xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        style={{
          color: active ? 'var(--accent)' : 'var(--ink-secondary)',
        }}
      >
        <Icon
          className="w-[21px] h-[21px]"
          strokeWidth={active ? 2.3 : 1.85}
        />
        <span className="text-[10.5px] font-semibold mt-1 leading-none whitespace-nowrap">
          {item.label}
        </span>
        {active && (
          <motion.span
            layoutId="studio-nav-dot"
            transition={BOUNCY_SPRING}
            className="w-4 h-[2.5px] rounded-full mt-1"
            style={{ backgroundColor: 'var(--accent)' }}
            aria-hidden="true"
          />
        )}
      </motion.button>
    );
  };

  return (
    <nav
      aria-label="Primary navigation"
      data-testid="bottom-notched-nav"
      className="relative w-full max-w-[520px] mx-auto select-none"
    >
      {/* Continuous Organic Mountain-Curve Bar Shell (Raised Semi-Circular Center Hill Crest) */}
      <div className="relative h-[86px] flex items-end">
        <svg
          viewBox="0 0 390 86"
          preserveAspectRatio="none"
          aria-hidden="true"
          data-testid="mountain-curve-svg"
          className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_-8px_24px_rgba(0,0,0,0.14)]"
        >
          {/*
            Smooth continuous mountain/hill crest:
            - Bar body sits cleanly from y=22 to y=84 with rounded corners
            - Center smoothly swells UPWARD via organic inflection curves from x=136..254 into a semi-circular hill crest peaking at y=2
          */}
          <path
            d="M 24 22 L 132 22 C 150 22 158 2 195 2 C 232 2 240 22 258 22 L 366 22 C 379 22 390 33 390 46 L 390 62 C 390 75 379 86 366 86 L 24 86 C 11 86 0 75 0 62 L 0 46 C 0 33 11 22 24 22 Z"
            fill="var(--surface-elevated)"
            stroke="var(--border-subtle)"
            strokeWidth="1.2"
            className="accent-transition"
          />
        </svg>

        {/* Left 2 Tabs + Center Mountain Crest Spacer + Right 2 Tabs */}
        <div className="relative z-10 w-full h-[64px] grid grid-cols-5 items-center px-2 pb-0.5">
          {renderTabButton(leftTabs[0])}
          {renderTabButton(leftTabs[1])}

          {/* Center spacer beneath raised mountain crest */}
          <div className="h-10" aria-hidden="true" />

          {renderTabButton(rightTabs[0])}
          {renderTabButton(rightTabs[1])}
        </div>
      </div>

      {/* Spinning Circular Album-Art Disc Nestled Seamlessly Inside the Raised Mountain Crest */}
      <motion.button
        type="button"
        layoutId="now-playing-disc-trigger"
        data-testid="center-disc-button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.92 }}
        transition={BOUNCY_SPRING}
        onClick={onOpenNowPlaying}
        aria-label={
          currentTrack
            ? `${t.openNowPlaying}: ${currentTrack.title} — ${currentTrack.artist}`
            : t.openNowPlaying
        }
        className="absolute left-1/2 -translate-x-1/2 top-[9px] z-20 w-[62px] h-[62px] rounded-full flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--accent)]"
        style={{
          backgroundColor: 'var(--surface-elevated)',
          boxShadow: `0 6px 18px -6px rgba(${accentPalette.rgb.join(',')}, ${accentPalette.isDark ? 0.44 : 0.28})`,
        }}
      >
        {/* Subtle Live Progress Ring Nestled Around the Spinning Disc */}
        <svg
          viewBox="0 0 64 64"
          className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r={ringRadius}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth="2.5"
          />
          {currentTrack && (
            <circle
              cx="32"
              cy="32"
              r={ringRadius}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-150 ease-linear"
            />
          )}
        </svg>

        {/* Spinning Circular Album Cover / Vinyl Hub */}
        <div
          data-testid="center-disc-spinner"
          data-playing={isPlaying ? 'true' : 'false'}
          className="w-[50px] h-[50px] rounded-full overflow-hidden relative sillon-disc-spin flex items-center justify-center"
          style={{
            animationPlayState: isPlaying && currentTrack ? 'running' : 'paused',
            backgroundColor: 'var(--surface)',
          }}
        >
          {currentTrack ? (
            <>
              <CoverArt
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                fallbackGradient={currentTrack.fallbackGradient}
                className="w-full h-full rounded-full"
              />
              {/* Authentic center spindle pinhole */}
              <span
                className="absolute w-3.5 h-3.5 rounded-full border-2 shadow-inner"
                style={{
                  backgroundColor: 'var(--surface-elevated)',
                  borderColor: 'rgba(255,255,255,0.78)',
                }}
                aria-hidden="true"
              />
            </>
          ) : (
            <div
              className="w-full h-full rounded-full flex items-center justify-center"
              style={{
                backgroundColor: 'var(--accent-tint)',
                color: 'var(--accent)',
              }}
            >
              <Disc3 className="w-6 h-6" strokeWidth={1.9} />
            </div>
          )}
        </div>
      </motion.button>
    </nav>
  );
}

export const BottomNav = memo(BottomNavInner);
