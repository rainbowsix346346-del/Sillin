import { useState } from 'react';
import { motion } from 'motion/react';
import { AudioLines, Check, RotateCcw, Waves } from 'lucide-react';
import {
  AccentPalette,
  PerformanceProfile,
  SeekbarStyle,
  VisualizerStyle,
} from '../types/music';
import { BOUNCY_SPRING, SEEKBAR_STYLE_IDS, triggerHaptic } from '../data/catalog';
import { Translations } from '../utils/i18n';
import { AudioVisualizerCanvas } from './AudioVisualizerCanvas';

interface StyleAndWavePanelProps {
  seekbarStyle: SeekbarStyle;
  visualizerStyle: VisualizerStyle;
  palette: AccentPalette;
  isPlaying: boolean;
  performance: PerformanceProfile;
  hapticFeedback: boolean;
  t: Translations;
  compact?: boolean;
  onSelectSeekbarStyle: (style: SeekbarStyle) => void;
  onSelectVisualizerStyle: (style: VisualizerStyle) => void;
  onFlipBack?: () => void;
}

function SeekbarMiniPreview({
  style,
  active,
}: {
  style: SeekbarStyle;
  active: boolean;
}) {
  const stroke = active ? '#FFFFFF' : 'var(--accent)';
  const muted = active ? 'rgba(255,255,255,0.4)' : 'var(--ink-muted)';

  return (
    <svg
      viewBox="0 0 64 18"
      className="w-12 h-4 shrink-0"
      aria-hidden="true"
    >
      {style === 'wavy-sine' && (
        <>
          <path
            d="M2 9 Q 8 3, 14 9 T 26 9 T 38 9"
            fill="none"
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M42 9 Q 47 7, 52 9 T 62 9"
            fill="none"
            stroke={muted}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      )}
      {style === 'equalizer-bars' &&
        [6, 12, 9, 14, 7, 11, 8, 10, 6, 9].map((h, i) => (
          <rect
            key={i}
            x={3 + i * 6}
            y={9 - h / 2}
            width="3.2"
            height={h}
            rx="1.6"
            fill={i < 6 ? stroke : muted}
          />
        ))}
      {style === 'dotted-pulse' &&
        Array.from({ length: 9 }).map((_, i) => (
          <circle
            key={i}
            cx={5 + i * 6.8}
            cy="9"
            r={i < 5 ? (i % 2 === 0 ? 2.4 : 1.9) : 1.5}
            fill={i < 5 ? stroke : muted}
          />
        ))}
      {style === 'segmented-pills' &&
        Array.from({ length: 6 }).map((_, i) => (
          <rect
            key={i}
            x={2 + i * 10.2}
            y="6.5"
            width="7.8"
            height="5"
            rx="2.5"
            fill={i < 4 ? stroke : muted}
          />
        ))}
      {style === 'double-helix' && (
        <>
          <path
            d="M2 9 Q 9 3, 16 9 T 30 9 T 44 9"
            fill="none"
            stroke={stroke}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M2 9 Q 9 15, 16 9 T 30 9 T 44 9"
            fill="none"
            stroke={stroke}
            strokeOpacity="0.55"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line x1="47" y1="9" x2="62" y2="9" stroke={muted} strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {style === 'liquid-sheen' && (
        <>
          <rect x="2" y="6" width="60" height="6" rx="3" fill={muted} />
          <rect x="2" y="6" width="38" height="6" rx="3" fill={stroke} />
          <rect x="18" y="6" width="10" height="6" rx="3" fill="#FFFFFF" fillOpacity="0.45" />
        </>
      )}
      {style === 'heartbeat-ecg' && (
        <>
          <path
            d="M2 9 L 12 9 L 15 4 L 18 14 L 22 2 L 26 13 L 29 9 L 40 9"
            fill="none"
            stroke={stroke}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="43" y1="9" x2="62" y2="9" stroke={muted} strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {style === 'classic-line' && (
        <>
          <line x1="2" y1="9" x2="62" y2="9" stroke={muted} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="2" y1="9" x2="40" y2="9" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/**
 * Unified Style & Wave Panel:
 * Cleanly separates the 8 Animated Playback Seekbar Styles from the 5 Live Canvas Audio Visualizers
 * inside one cohesive tabbed surface — shared by both the Tap-to-Flip Cover Card back face
 * and the "Style / استایل و موج" bottom sheet.
 */
export function StyleAndWavePanel({
  seekbarStyle,
  visualizerStyle,
  palette,
  isPlaying,
  performance,
  hapticFeedback,
  t,
  compact = false,
  onSelectSeekbarStyle,
  onSelectVisualizerStyle,
  onFlipBack,
}: StyleAndWavePanelProps) {
  const [activeTab, setActiveTab] = useState<'seekbar' | 'visualizer'>('seekbar');

  const visualizerOptions: { id: VisualizerStyle; label: string }[] = [
    { id: 'spectrum-bars', label: t.vizSpectrumBars },
    { id: 'classic-waveform', label: t.vizClassicWaveform },
    { id: 'mirrored-spectrum', label: t.vizMirroredSpectrum },
    { id: 'silk-wave', label: t.vizSilkWave },
    { id: 'led-matrix', label: t.vizLedMatrix },
  ];

  return (
    <div
      data-testid={compact ? 'cover-flip-style-panel' : 'style-sheet-panel'}
      className={compact ? 'flex flex-col h-full w-full p-3.5 gap-2.5' : 'space-y-3.5'}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top Row: Segmented Tabs (8 Seekbar Styles vs 5 Live Visualizers) + Optional Flip Back */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div
          role="tablist"
          className="inline-flex items-center p-1 rounded-full flex-1"
          style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'seekbar'}
            data-testid="style-tab-seekbar"
            onClick={() => {
              triggerHaptic(hapticFeedback, 6);
              setActiveTab('seekbar');
            }}
            className="relative flex-1 min-h-[32px] px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            style={{
              color:
                activeTab === 'seekbar' ? '#FFFFFF' : 'var(--ink-secondary)',
            }}
          >
            {activeTab === 'seekbar' && (
              <motion.span
                layoutId={compact ? 'flip-style-tab-pill' : 'sheet-style-tab-pill'}
                transition={BOUNCY_SPRING}
                className="absolute inset-0 rounded-full accent-transition"
                style={{ backgroundColor: 'var(--accent)' }}
              />
            )}
            <Waves className="w-3.5 h-3.5 relative z-10 shrink-0" />
            <span className="relative z-10">{t.seekbarTabLabel}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'visualizer'}
            data-testid="style-tab-visualizer"
            onClick={() => {
              triggerHaptic(hapticFeedback, 6);
              setActiveTab('visualizer');
            }}
            className="relative flex-1 min-h-[32px] px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            style={{
              color:
                activeTab === 'visualizer' ? '#FFFFFF' : 'var(--ink-secondary)',
            }}
          >
            {activeTab === 'visualizer' && (
              <motion.span
                layoutId={compact ? 'flip-style-tab-pill' : 'sheet-style-tab-pill'}
                transition={BOUNCY_SPRING}
                className="absolute inset-0 rounded-full accent-transition"
                style={{ backgroundColor: 'var(--accent)' }}
              />
            )}
            <AudioLines className="w-3.5 h-3.5 relative z-10 shrink-0" />
            <span className="relative z-10">{t.visualizerTabLabel}</span>
          </button>
        </div>

        {onFlipBack && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            transition={BOUNCY_SPRING}
            onClick={() => {
              triggerHaptic(hapticFeedback, 8);
              onFlipBack();
            }}
            aria-label={t.flipBackLabel}
            title={t.flipBackLabel}
            data-testid="cover-flip-back-btn"
            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
            style={{
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--ink)',
            }}
          >
            <RotateCcw className="w-4 h-4" />
          </motion.button>
        )}
      </div>

      {/* Tab Content */}
      <div className={compact ? 'flex-1 min-h-0 overflow-y-auto no-scrollbar' : ''}>
        {activeTab === 'seekbar' ? (
          <div
            className="grid grid-cols-2 gap-2"
            role="radiogroup"
            aria-label={t.seekbarTabLabel}
          >
            {SEEKBAR_STYLE_IDS.map((styleId) => {
              const active = seekbarStyle === styleId;
              return (
                <motion.button
                  key={styleId}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  whileTap={{ scale: 0.95 }}
                  transition={BOUNCY_SPRING}
                  data-testid={`seekbar-style-opt-${styleId}`}
                  onClick={() => {
                    triggerHaptic(hapticFeedback, 7);
                    onSelectSeekbarStyle(styleId);
                  }}
                  className="min-h-[46px] px-3 py-2 rounded-2xl flex flex-col items-start justify-center gap-1 text-start cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active
                      ? 'var(--accent)'
                      : 'var(--surface)',
                    color: active ? '#FFFFFF' : 'var(--ink)',
                    border: active
                      ? '1px solid transparent'
                      : '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="w-full flex items-center justify-between gap-1">
                    <SeekbarMiniPreview style={styleId} active={active} />
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </div>
                  <span className="text-[11px] font-semibold leading-snug text-wrap-full w-full">
                    {t.seekbarStyles[styleId]}
                  </span>
                </motion.button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2.5">
            {/* Live Canvas Visualizer Preview */}
            <div
              className="rounded-2xl px-3 py-2 overflow-hidden"
              style={{
                backgroundColor: palette.isDark
                  ? 'rgba(0,0,0,0.36)'
                  : 'rgba(var(--accent-rgb), 0.08)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <AudioVisualizerCanvas
                style={visualizerStyle}
                palette={palette}
                isPlaying={isPlaying}
                performance={performance}
                previewDemo
                height={compact ? 56 : 74}
              />
            </div>

            {/* 5 Selectable Live Visualizers */}
            <div
              className="grid grid-cols-2 gap-1.5"
              role="radiogroup"
              aria-label={t.visualizerTabLabel}
            >
              {visualizerOptions.map((opt, idx) => {
                const active = visualizerStyle === opt.id;
                const isLastOdd = idx === visualizerOptions.length - 1;
                return (
                  <motion.button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    whileTap={{ scale: 0.95 }}
                    transition={BOUNCY_SPRING}
                    data-testid={`style-viz-opt-${opt.id}`}
                    onClick={() => {
                      triggerHaptic(hapticFeedback, 7);
                      onSelectVisualizerStyle(opt.id);
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-2xl text-[11.5px] font-semibold flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                      isLastOdd ? 'col-span-2' : ''
                    }`}
                    style={{
                      backgroundColor: active
                        ? 'var(--accent)'
                        : 'var(--surface)',
                      color: active ? '#FFFFFF' : 'var(--ink)',
                      border: active
                        ? '1px solid transparent'
                        : '1px solid var(--border-subtle)',
                    }}
                  >
                    <span className="text-start leading-snug text-wrap-full">{opt.label}</span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
