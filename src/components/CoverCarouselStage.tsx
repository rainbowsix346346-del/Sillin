import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { MoreHorizontal, Waves } from 'lucide-react';
import {
  AccentPalette,
  PerformanceProfile,
  SeekbarStyle,
  Track,
  VisualizerStyle,
} from '../types/music';
import { BOUNCY_SPRING, triggerHaptic } from '../data/catalog';
import { Translations } from '../utils/i18n';
import { CoverArt } from './CoverArt';
import { FavoriteHeartButton } from './FavoriteHeartButton';
import { StyleAndWavePanel } from './StyleAndWavePanel';

interface CoverCarouselStageProps {
  track: Track;
  prevTrack: Track | null;
  nextTrack: Track | null;
  palette: AccentPalette;
  isPlaying: boolean;
  seekbarStyle: SeekbarStyle;
  visualizerStyle: VisualizerStyle;
  performance: PerformanceProfile;
  hapticFeedback: boolean;
  t: Translations;
  onSwipeNext: () => void;
  onSwipePrev: () => void;
  onToggleFavorite: () => void;
  onOpenOptions: () => void;
  onSelectSeekbarStyle: (style: SeekbarStyle) => void;
  onSelectVisualizerStyle: (style: VisualizerStyle) => void;
}

/**
 * Mode 1: Modern Swipeable Hero Cover Carousel + 3D Tap-to-Flip
 * - Larger hero album artwork filling the upper-middle canvas cleanly
 * - Horizontal swipe switches tracks with spring depth scaling and peeking adjacent covers
 * - Tapping directly on the active album cover smoothly 3D-flips (rotateY 180deg)
 *   to reveal live Seekbar Style (8 styles) & Visualizer (5 styles) customization
 */
export function CoverCarouselStage({
  track,
  prevTrack,
  nextTrack,
  palette,
  isPlaying,
  seekbarStyle,
  visualizerStyle,
  performance,
  hapticFeedback,
  t,
  onSwipeNext,
  onSwipePrev,
  onToggleFavorite,
  onOpenOptions,
  onSelectSeekbarStyle,
  onSelectVisualizerStyle,
}: CoverCarouselStageProps) {
  const [dragX, setDragX] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const startRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  // Reset flip gently when switching tracks
  useEffect(() => {
    setIsFlipped(false);
  }, [track.id]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isFlipped) return;
    startRef.current = { x: e.clientX, y: e.clientY, moved: false };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isFlipped || !startRef.current) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
      startRef.current.moved = true;
    }
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 6) {
      setDragX(Math.max(-118, Math.min(118, dx)));
    }
  };

  const handlePointerUp = () => {
    if (isFlipped || !startRef.current) return;
    const finalDragX = dragX;
    startRef.current = null;
    setDragX(0);

    if (finalDragX <= -54) {
      onSwipeNext();
    } else if (finalDragX >= 54) {
      onSwipePrev();
    }
  };

  const handleFlipToggle = () => {
    if (Math.abs(dragX) > 10) return;
    triggerHaptic(hapticFeedback, 8);
    setIsFlipped((prev) => !prev);
  };

  return (
    <div
      dir="ltr"
      data-testid="cover-carousel-stage"
      data-flipped={isFlipped ? 'true' : 'false'}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        startRef.current = null;
        setDragX(0);
      }}
      className="relative w-full h-full max-h-[346px] flex items-center justify-center overflow-visible touch-pan-y select-none"
    >
      {/* Peeking Previous Cover Card (Left) */}
      {prevTrack && (
        <motion.button
          type="button"
          onClick={() => {
            if (!isFlipped) onSwipePrev();
          }}
          aria-label={`Previous: ${prevTrack.title}`}
          animate={{
            x: -198 + dragX * 0.45,
            scale: isFlipped ? 0.72 : 0.78 + Math.max(0, dragX / 600),
            opacity: isFlipped ? 0.16 : 0.42 + Math.max(0, dragX / 260),
          }}
          transition={BOUNCY_SPRING}
          className="absolute w-[240px] sm:w-[272px] aspect-square rounded-[26px] overflow-hidden cursor-pointer will-change-transform"
          style={{
            border: '1px solid var(--border-subtle)',
          }}
        >
          <CoverArt
            src={prevTrack.coverUrl}
            alt={prevTrack.title}
            fallbackGradient={prevTrack.fallbackGradient}
            className="w-full h-full"
          />
          <div className="absolute inset-0 bg-black/30" aria-hidden="true" />
        </motion.button>
      )}

      {/* Peeking Next Cover Card (Right) */}
      {nextTrack && (
        <motion.button
          type="button"
          onClick={() => {
            if (!isFlipped) onSwipeNext();
          }}
          aria-label={`Next: ${nextTrack.title}`}
          animate={{
            x: 198 + dragX * 0.45,
            scale: isFlipped ? 0.72 : 0.78 + Math.max(0, -dragX / 600),
            opacity: isFlipped ? 0.16 : 0.42 + Math.max(0, -dragX / 260),
          }}
          transition={BOUNCY_SPRING}
          className="absolute w-[240px] sm:w-[272px] aspect-square rounded-[26px] overflow-hidden cursor-pointer will-change-transform"
          style={{
            border: '1px solid var(--border-subtle)',
          }}
        >
          <CoverArt
            src={nextTrack.coverUrl}
            alt={nextTrack.title}
            fallbackGradient={nextTrack.fallbackGradient}
            className="w-full h-full"
          />
          <div className="absolute inset-0 bg-black/30" aria-hidden="true" />
        </motion.button>
      )}

      {/* Active Hero Center Album Card with 3D Tap-to-Flip */}
      <motion.div
        key={track.id}
        data-testid="active-carousel-card"
        initial={{ scale: 0.92, opacity: 0.7 }}
        animate={{
          x: dragX,
          scale: 1 - Math.abs(dragX) * 0.0007,
          rotate: dragX * 0.04,
          opacity: 1,
        }}
        transition={BOUNCY_SPRING}
        className="relative z-10 w-[282px] sm:w-[322px] max-w-[78vw] aspect-square will-change-transform"
        style={{ perspective: 1200 }}
      >
        <motion.div
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 250, damping: 26, mass: 0.85 }}
          style={{ transformStyle: 'preserve-3d' }}
          className="relative w-full h-full will-change-transform"
        >
          {/* FRONT FACE: Hero Album Artwork */}
          <div
            data-testid="cover-flip-trigger"
            role="button"
            tabIndex={0}
            aria-label={t.tapCoverToFlipHint}
            onClick={handleFlipToggle}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleFlipToggle();
              }
            }}
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              border: '1px solid var(--border-subtle)',
              boxShadow: `0 28px 54px -18px rgba(${palette.rgb.join(',')}, ${
                palette.isDark ? 0.5 : 0.36
              })`,
            }}
            className="absolute inset-0 rounded-[28px] overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <CoverArt
              src={track.coverUrl}
              alt={track.title}
              fallbackGradient={track.fallbackGradient}
              className="w-full h-full"
            />

            {/* Subtle Top Scrim */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/32 to-transparent"
              aria-hidden="true"
            />

            {/* Top-Left Subtle Style Flip Pill Badge */}
            <span
              className="absolute top-3 left-3 h-8 px-2.5 rounded-full inline-flex items-center gap-1.5 text-[11px] font-semibold text-white/95"
              style={{ backgroundColor: 'rgba(17, 19, 24, 0.5)' }}
              aria-hidden="true"
            >
              <Waves className="w-3.5 h-3.5" strokeWidth={2} />
              <span>{t.utilStyle}</span>
            </span>

            {/* Top-Right Menu Dots */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              transition={BOUNCY_SPRING}
              onClick={(e) => {
                e.stopPropagation();
                onOpenOptions();
              }}
              aria-label="Track options and queue"
              className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center text-white/95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              style={{ backgroundColor: 'rgba(17, 19, 24, 0.5)' }}
            >
              <MoreHorizontal className="w-4 h-4" />
            </motion.button>
          </div>

          {/* BACK FACE: Unified Seekbar (8 styles) & Visualizer (5 styles) Panel */}
          <div
            data-testid="cover-flip-style-panel"
            dir="auto"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              backgroundColor: 'var(--surface-elevated)',
              border: '1px solid var(--border-subtle)',
              boxShadow: `0 24px 48px -18px rgba(${palette.rgb.join(',')}, ${
                palette.isDark ? 0.44 : 0.28
              })`,
            }}
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-0 rounded-[28px] overflow-hidden flex flex-col"
          >
            <StyleAndWavePanel
              seekbarStyle={seekbarStyle}
              visualizerStyle={visualizerStyle}
              palette={palette}
              isPlaying={isPlaying}
              performance={performance}
              hapticFeedback={hapticFeedback}
              t={t}
              compact
              onSelectSeekbarStyle={onSelectSeekbarStyle}
              onSelectVisualizerStyle={onSelectVisualizerStyle}
              onFlipBack={() => setIsFlipped(false)}
            />
          </div>
        </motion.div>

        {/* Floating Circular Favorite (Heart) Button Overlapping Bottom Center Edge (hidden while flipped) */}
        {!isFlipped && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute -bottom-5 left-1/2 -translate-x-1/2 z-20 rounded-full p-0.5"
            style={{
              backgroundColor: 'var(--surface-elevated)',
              border: '1px solid var(--border-subtle)',
              boxShadow: '0 8px 20px -6px rgba(0,0,0,0.28)',
            }}
          >
            <FavoriteHeartButton
              isFavorite={track.isFavorite}
              ariaLabel={track.title}
              onToggle={onToggleFavorite}
              className="w-11 h-11"
            />
          </div>
        )}
      </motion.div>
    </div>
  );
}
