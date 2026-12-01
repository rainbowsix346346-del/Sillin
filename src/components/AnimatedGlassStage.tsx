import { useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import {
  AccentPalette,
  AuraIntensity,
  PerformanceProfile,
  SeekbarStyle,
  Track,
  VisualizerStyle,
} from '../types/music';
import { BOUNCY_SPRING } from '../data/catalog';
import { Translations } from '../utils/i18n';
import { CoverArt } from './CoverArt';
import { FavoriteHeartButton } from './FavoriteHeartButton';
import { AudioVisualizerCanvas } from './AudioVisualizerCanvas';
import { StyleAndWavePanel } from './StyleAndWavePanel';

interface AnimatedGlassStageProps {
  track: Track;
  palette: AccentPalette;
  isPlaying: boolean;
  auraIntensity: AuraIntensity;
  seekbarStyle: SeekbarStyle;
  visualizerStyle: VisualizerStyle;
  performance: PerformanceProfile;
  hapticFeedback: boolean;
  t: Translations;
  onToggleFavorite: () => void;
  onSelectSeekbarStyle: (style: SeekbarStyle) => void;
  onSelectVisualizerStyle: (style: VisualizerStyle) => void;
}

/**
 * Mode 3: Animated Glass Mode
 * - Large frosted glass frame around the hero album cover with softly drifting,
 *   beat-reactive cover color orbs/auras (GPU transform + opacity, zero full-screen blur).
 * - Embedded live 5-style Canvas visualizer ribbon at the bottom edge of the glass frame.
 * - Tap directly on the cover to 3D-flip (`rotateY(180deg)`) to customize Seekbar & Visualizer styles.
 */
export function AnimatedGlassStage({
  track,
  palette,
  isPlaying,
  auraIntensity,
  seekbarStyle,
  visualizerStyle,
  performance,
  hapticFeedback,
  t,
  onToggleFavorite,
  onSelectSeekbarStyle,
  onSelectVisualizerStyle,
}: AnimatedGlassStageProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  const auraOpacityScale =
    auraIntensity === 'minimal' ? 0.25 : auraIntensity === 'subtle' ? 0.55 : 0.92;
  const driftRange =
    auraIntensity === 'minimal' ? 4 : auraIntensity === 'subtle' ? 12 : 22;

  return (
    <div
      data-testid="animated-glass-stage"
      data-aura-intensity={auraIntensity}
      className="relative w-full flex items-center justify-center py-2 select-none"
    >
      {/* Drifting Beat-Reactive Cover-Color Orbs (GPU transform + opacity only) */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
        aria-hidden="true"
      >
        <motion.div
          animate={
            isPlaying
              ? {
                  x: [-driftRange, driftRange, -driftRange * 0.5],
                  y: [-driftRange * 0.6, driftRange * 0.5, -driftRange * 0.6],
                  scale: [1, 1.12, 1],
                }
              : { x: -driftRange * 0.4, y: -driftRange * 0.3, scale: 0.98 }
          }
          transition={{
            duration: 6.5,
            repeat: isPlaying ? Infinity : 0,
            ease: 'easeInOut',
          }}
          className="absolute w-56 h-56 rounded-full will-change-transform"
          style={{
            background: `radial-gradient(circle, rgba(${palette.rgb.join(',')}, ${0.42 * auraOpacityScale}) 0%, transparent 70%)`,
          }}
        />
        <motion.div
          animate={
            isPlaying
              ? {
                  x: [driftRange, -driftRange * 0.8, driftRange],
                  y: [driftRange * 0.5, -driftRange * 0.7, driftRange * 0.5],
                  scale: [1.06, 0.94, 1.06],
                }
              : { x: driftRange * 0.4, y: driftRange * 0.3, scale: 0.96 }
          }
          transition={{
            duration: 8.2,
            repeat: isPlaying ? Infinity : 0,
            ease: 'easeInOut',
          }}
          className="absolute w-64 h-64 rounded-full will-change-transform"
          style={{
            background: `radial-gradient(circle, ${palette.auraSecondary} 0%, transparent 72%)`,
            opacity: auraOpacityScale,
          }}
        />
      </div>

      {/* 3D Perspective Frosted Glass Frame (Tap to Flip to Seekbar/Visualizer Panel) */}
      <div
        className="relative z-10 w-[292px] sm:w-[328px] max-w-[82vw] aspect-square"
        style={{ perspective: 1100 }}
      >
        <motion.div
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={BOUNCY_SPRING}
          className="relative w-full h-full will-change-transform"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* FRONT FACE: Frosted Glass Frame + Large Cover + Live Visualizer Strip */}
          <div
            onClick={() => setIsFlipped(true)}
            role="button"
            tabIndex={0}
            aria-label={t.tapCoverToFlipHint}
            data-testid="animated-glass-front"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsFlipped(true);
              }
            }}
            className="absolute inset-0 rounded-[30px] p-3 flex flex-col justify-between cursor-pointer overflow-hidden"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              backgroundColor: palette.isDark
                ? 'rgba(255, 255, 255, 0.08)'
                : 'rgba(255, 255, 255, 0.64)',
              border: palette.isDark
                ? '1.5px solid rgba(255, 255, 255, 0.2)'
                : '1.5px solid rgba(255, 255, 255, 0.92)',
              boxShadow: `0 26px 52px -18px rgba(${palette.rgb.join(',')}, ${palette.isDark ? 0.52 : 0.34})`,
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
            }}
          >
            {/* Inner Hero Cover */}
            <div className="relative flex-1 min-h-0 rounded-[22px] overflow-hidden">
              <CoverArt
                src={track.coverUrl}
                alt={track.title}
                fallbackGradient={track.fallbackGradient}
                className="w-full h-full"
              />

              {/* Subtle Top Glass Mode Indicator */}
              <span
                className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[10px] font-semibold inline-flex items-center gap-1 text-white/95"
                style={{ backgroundColor: 'rgba(17, 19, 24, 0.48)' }}
              >
                <Sparkles className="w-3 h-3" />
                <span>{t.modeAnimatedGlass}</span>
              </span>

              {/* Floating Heart Button Inside Bottom-Right Corner of Cover */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute bottom-2.5 right-2.5 rounded-full p-0.5"
                style={{
                  backgroundColor: 'rgba(17, 19, 24, 0.52)',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                }}
              >
                <FavoriteHeartButton
                  isFavorite={track.isFavorite}
                  ariaLabel={track.title}
                  onToggle={onToggleFavorite}
                  className="w-9 h-9"
                />
              </div>
            </div>

            {/* Embedded Live Canvas Audio Visualizer Strip */}
            <div className="pt-2 px-1 shrink-0">
              <AudioVisualizerCanvas
                style={visualizerStyle}
                palette={palette}
                isPlaying={isPlaying}
                performance={performance}
                height={34}
              />
            </div>
          </div>

          {/* BACK FACE: 3D Flipped Unified 8 Seekbar Styles + 5 Visualizers Panel */}
          <div
            className="absolute inset-0 rounded-[30px] overflow-hidden"
            style={{
              transform: 'rotateY(180deg)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              backgroundColor: 'var(--surface-elevated)',
              border: '1.5px solid var(--border-subtle)',
              boxShadow: `0 24px 48px -16px rgba(${palette.rgb.join(',')}, 0.32)`,
            }}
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
      </div>
    </div>
  );
}
