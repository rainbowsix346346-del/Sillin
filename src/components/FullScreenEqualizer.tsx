import { useCallback, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, Sliders, Sparkles, Volume2 } from 'lucide-react';
import {
  AccentPalette,
  EqBands,
  EqPresetId,
  EqState,
} from '../types/music';
import {
  BOUNCY_SPRING,
  STUDIO_EQ_PRESETS,
  triggerHaptic,
} from '../data/catalog';
import { detectEqPreset } from '../utils/musicLogic';
import { Translations } from '../utils/i18n';
import { BubbleBackButton } from './BubbleBackButton';

interface FullScreenEqualizerProps {
  isOpen: boolean;
  eqState: EqState;
  accentPalette: AccentPalette;
  hapticFeedback: boolean;
  t: Translations;
  onClose: () => void;
  onChangeEqState: (next: EqState) => void;
}

const BAND_META: {
  key: keyof EqBands;
  freq: string;
  label: string;
}[] = [
  { key: 'sub', freq: '60Hz', label: 'Sub' },
  { key: 'bass', freq: '230Hz', label: 'Bass' },
  { key: 'mid', freq: '910Hz', label: 'Mid' },
  { key: 'presence', freq: '3.6kHz', label: 'Pres' },
  { key: 'air', freq: '14kHz', label: 'Air' },
];

const PRESET_ORDER: EqPresetId[] = [
  'normal',
  'bass-boost',
  'pop',
  'rock',
  'jazz',
  'classical',
  'custom',
];

function VerticalBandFader({
  bandKey,
  freq,
  label,
  value,
  disabled,
  hapticFeedback,
  onChange,
}: {
  bandKey: keyof EqBands;
  freq: string;
  label: string;
  value: number;
  disabled: boolean;
  hapticFeedback: boolean;
  onChange: (val: number) => void;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const updateFromClientY = useCallback(
    (clientY: number) => {
      const rail = railRef.current;
      if (!rail) return;
      const rect = rail.getBoundingClientRect();
      const ratio = 1 - Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      // Snap cleanly to 0.5 dB steps between -12 and +12
      const rawDb = ratio * 24 - 12;
      const snapped = Math.round(rawDb * 2) / 2;
      onChange(Math.max(-12, Math.min(12, snapped)));
    },
    [onChange]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    triggerHaptic(hapticFeedback, 6);
    updateFromClientY(e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || disabled) return;
    updateFromClientY(e.clientY);
  };

  const handlePointerUp = () => {
    if (dragging) setDragging(false);
  };

  // Normalized position from bottom (0% = -12dB, 50% = 0dB, 100% = +12dB)
  const pct = ((value + 12) / 24) * 100;
  const fillBottom = Math.min(50, pct);
  const fillHeight = Math.abs(pct - 50);

  const formattedDb =
    value > 0
      ? `+${value.toFixed(1)}`
      : value < 0
        ? value.toFixed(1)
        : '0.0';

  return (
    <div
      className="flex flex-col items-center gap-2.5 select-none"
      style={{ opacity: disabled ? 0.45 : 1 }}
    >
      {/* Clear dB Value Pill */}
      <span
        data-testid={`eq-db-${bandKey}`}
        className="text-[11px] sm:text-xs font-semibold tabular-nums px-2 py-0.5 rounded-full min-w-[46px] text-center"
        style={{
          backgroundColor:
            Math.abs(value) > 0.05 && !disabled
              ? 'var(--accent-tint)'
              : 'var(--surface-elevated)',
          color:
            Math.abs(value) > 0.05 && !disabled
              ? 'var(--accent)'
              : 'var(--ink-secondary)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {formattedDb}
      </span>

      {/* Wide, Tall Touch-Friendly Vertical Fader Column */}
      <div
        ref={railRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={`${label} ${freq}`}
        aria-valuemin={-12}
        aria-valuemax={12}
        aria-valuenow={value}
        aria-orientation="vertical"
        data-testid={`eq-slider-${bandKey}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            onChange(Math.min(12, value + 1));
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            onChange(Math.max(-12, value - 1));
          }
        }}
        className="relative w-12 sm:w-14 h-[200px] sm:h-[236px] flex items-center justify-center touch-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-2xl"
      >
        {/* Background Rail Track */}
        <div
          className="relative w-3 h-full rounded-full overflow-hidden"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {/* Center 0 dB Tick Line */}
          <div
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px]"
            style={{ backgroundColor: 'var(--border-subtle)' }}
          />

          {/* Active Theme Fill from 0dB Center */}
          <div
            className="absolute inset-x-0 rounded-full accent-transition"
            style={{
              bottom: `${fillBottom}%`,
              height: `${Math.max(1, fillHeight)}%`,
              backgroundColor: 'var(--accent)',
              opacity: disabled ? 0.4 : 0.92,
            }}
          />
        </div>

        {/* Large Tactile Finger Thumb */}
        <div
          className="absolute left-1/2 w-7 h-7 rounded-full shadow-md flex items-center justify-center pointer-events-none transition-transform duration-100"
          style={{
            bottom: `calc(${pct}% - 14px)`,
            transform: `translateX(-50%) scale(${dragging ? 1.15 : 1})`,
            backgroundColor: 'var(--accent)',
            border: '2.5px solid rgba(255, 255, 255, 0.92)',
          }}
        >
          <span className="w-2 h-2 rounded-full bg-white/90" />
        </div>
      </div>

      {/* Frequency & Band Label */}
      <div className="text-center leading-tight">
        <span
          className="block text-xs font-semibold tabular-nums"
          style={{ color: 'var(--ink)' }}
        >
          {freq}
        </span>
        <span
          className="block text-[10px] font-medium mt-0.5"
          style={{ color: 'var(--ink-muted)' }}
        >
          {label}
        </span>
      </div>
    </div>
  );
}

function TactilePercentBar({
  label,
  value,
  icon: Icon,
  disabled,
  hapticFeedback,
  testId,
  onChange,
}: {
  label: string;
  value: number;
  icon: typeof Volume2;
  disabled: boolean;
  hapticFeedback: boolean;
  testId: string;
  onChange: (val: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const ratio = Math.max(
        0,
        Math.min(1, (clientX - rect.left) / rect.width)
      );
      onChange(Math.round((ratio * 100) / 5) * 5);
    },
    [onChange]
  );

  return (
    <div
      className="vinyl-card p-4 space-y-3"
      style={{ opacity: disabled ? 0.5 : 1 }}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-2 text-sm font-semibold"
          style={{ color: 'var(--ink)' }}
        >
          <span
            className="w-8 h-8 rounded-full flex items-center justify-center"
            style={{
              backgroundColor: 'var(--accent-tint)',
              color: 'var(--accent)',
            }}
          >
            <Icon className="w-4 h-4" />
          </span>
          {label}
        </span>

        <span
          data-testid={`${testId}-value`}
          className="text-sm font-semibold tabular-nums px-2.5 py-0.5 rounded-full"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            color: 'var(--accent)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {value}%
        </span>
      </div>

      {/* Large Touch-Friendly Horizontal Track (Strict LTR) */}
      <div
        ref={trackRef}
        dir="ltr"
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        data-testid={testId}
        onPointerDown={(e) => {
          if (disabled) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          triggerHaptic(hapticFeedback, 6);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (!dragging || disabled) return;
          updateFromClientX(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            onChange(Math.min(100, value + 5));
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            onChange(Math.max(0, value - 5));
          }
        }}
        className="relative h-10 flex items-center touch-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-full"
      >
        <div
          className="w-full h-3 rounded-full overflow-hidden"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div
            className="h-full rounded-full accent-transition"
            style={{
              width: `${value}%`,
              backgroundColor: 'var(--accent)',
            }}
          />
        </div>

        <div
          className="absolute top-1/2 w-6 h-6 rounded-full shadow-md pointer-events-none transition-transform duration-100"
          style={{
            left: `calc(${value}% - 12px)`,
            transform: `translateY(-50%) scale(${dragging ? 1.15 : 1})`,
            backgroundColor: 'var(--accent)',
            border: '2.5px solid rgba(255, 255, 255, 0.92)',
          }}
        />
      </div>
    </div>
  );
}

/**
 * Dedicated Full-Screen, Touch-Friendly Equalizer View:
 * - Prominent Universal Bubble Back Button at top.
 * - Large, well-spaced preset pills (Normal, Bass Boost, Pop, Rock, Jazz, Classical, Custom).
 * - Tall, wide pointer-draggable 5-band frequency faders with live dB indicators.
 * - Spacious Bass Boost & 3D Virtualizer touch sliders.
 */
export function FullScreenEqualizer({
  isOpen,
  eqState,
  accentPalette,
  hapticFeedback,
  t,
  onClose,
  onChangeEqState,
}: FullScreenEqualizerProps) {
  const handleSelectPreset = (presetId: EqPresetId) => {
    triggerHaptic(hapticFeedback, 8);
    if (presetId === 'custom') {
      onChangeEqState({ ...eqState, enabled: true, preset: 'custom' });
      return;
    }
    onChangeEqState({
      ...eqState,
      enabled: true,
      preset: presetId,
      bands: { ...STUDIO_EQ_PRESETS[presetId] },
    });
  };

  const handleBandChange = (key: keyof EqBands, val: number) => {
    const nextBands: EqBands = { ...eqState.bands, [key]: val };
    const matchedPreset = detectEqPreset(nextBands, STUDIO_EQ_PRESETS);
    onChangeEqState({
      ...eqState,
      enabled: true,
      preset: matchedPreset,
      bands: nextBands,
    });
  };

  const handleReset = () => {
    triggerHaptic(hapticFeedback, 10);
    onChangeEqState({
      enabled: true,
      preset: 'normal',
      bands: { ...STUDIO_EQ_PRESETS.normal },
      bassBoost: 0,
      virtualizer: 0,
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={t.eqTitle}
          data-testid="fullscreen-equalizer"
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0, transition: BOUNCY_SPRING }}
          exit={{
            opacity: 0,
            y: 20,
            transition: { duration: 0.16, ease: [0.32, 0.72, 0, 1] },
          }}
          className="fixed inset-0 z-[60] h-[100dvh] w-full flex flex-col overflow-hidden accent-transition"
          style={{
            backgroundColor: 'var(--canvas)',
            color: 'var(--ink)',
          }}
        >
          {/* Subtle Cover-Art Atmospheric Wash */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[280px]"
            style={{
              background: accentPalette.isDark
                ? `radial-gradient(ellipse 85% 65% at 50% -10%, rgba(${accentPalette.rgb.join(',')}, 0.28) 0%, transparent 72%)`
                : `radial-gradient(ellipse 85% 65% at 50% -10%, rgba(${accentPalette.rgb.join(',')}, 0.2) 0%, transparent 72%)`,
            }}
            aria-hidden="true"
          />

          {/* Top Bar with Universal Bubble Back Button + Title + Master Toggle */}
          <header className="relative z-10 shrink-0 w-full max-w-2xl mx-auto px-4 sm:px-6 pt-4 pb-3 flex items-center justify-between gap-3">
            <BubbleBackButton
              onClick={onClose}
              ariaLabel={t.backBtn}
              hapticEnabled={hapticFeedback}
              testId="eq-back-button"
            />

            <div className="flex items-center gap-2 min-w-0">
              <Sliders
                className="w-4 h-4 shrink-0"
                style={{ color: 'var(--accent)' }}
              />
              <h1
                className="font-serif text-xl sm:text-2xl font-semibold truncate"
                style={{ color: 'var(--ink)' }}
              >
                {t.eqTitle}
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                transition={BOUNCY_SPRING}
                onClick={handleReset}
                aria-label={t.eqResetBtn}
                title={t.eqResetBtn}
                data-testid="eq-reset-btn"
                className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer"
                style={{
                  backgroundColor: 'var(--surface)',
                  color: 'var(--ink-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <RotateCcw className="w-4 h-4" />
              </motion.button>

              <button
                type="button"
                role="switch"
                aria-checked={eqState.enabled}
                aria-label={t.eqEnabledLabel}
                data-testid="eq-master-toggle"
                dir="ltr"
                onClick={() => {
                  triggerHaptic(hapticFeedback, 8);
                  onChangeEqState({ ...eqState, enabled: !eqState.enabled });
                }}
                className="w-12 h-7 rounded-full p-0.5 flex items-center cursor-pointer transition-colors"
                style={{
                  backgroundColor: eqState.enabled
                    ? 'var(--accent)'
                    : 'var(--border-subtle)',
                }}
              >
                <motion.span
                  animate={{ x: eqState.enabled ? 20 : 0 }}
                  transition={BOUNCY_SPRING}
                  className="w-6 h-6 rounded-full bg-white shadow-sm block"
                />
              </button>
            </div>
          </header>

          {/* Main Scrollable Equalizer Studio Content */}
          <div className="relative z-10 flex-1 min-h-0 overflow-y-auto no-scrollbar w-full max-w-2xl mx-auto px-4 sm:px-6 pb-8 space-y-5">
            {/* Large, Well-Spaced Preset Pills */}
            <section aria-label="Equalizer presets">
              <div
                className="flex flex-wrap gap-2"
                data-testid="eq-presets-grid"
              >
                {PRESET_ORDER.map((presetId) => {
                  const active = eqState.preset === presetId;
                  return (
                    <motion.button
                      key={presetId}
                      type="button"
                      whileTap={{ scale: 0.93 }}
                      transition={BOUNCY_SPRING}
                      aria-pressed={active}
                      data-testid={`eq-preset-${presetId}`}
                      onClick={() => handleSelectPreset(presetId)}
                      className="min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer accent-transition"
                      style={{
                        backgroundColor: active
                          ? 'var(--accent)'
                          : 'var(--surface)',
                        color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                        border: active
                          ? '1px solid transparent'
                          : '1px solid var(--border-subtle)',
                      }}
                    >
                      {t.eqPresets[presetId]}
                    </motion.button>
                  );
                })}
              </div>
            </section>

            {/* Tall, Wide 5-Band Touch Vertical Sliders (Always Strict LTR Low -> High) */}
            <section
              aria-label="5-Band frequency sliders"
              dir="ltr"
              className="vinyl-card px-3 sm:px-6 py-5"
            >
              <div className="flex items-center justify-between mb-3 px-1">
                <span
                  className="text-[11px] font-semibold tabular-nums"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  +12 dB
                </span>
                <span
                  className="text-[11px] font-semibold"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  0 dB
                </span>
                <span
                  className="text-[11px] font-semibold tabular-nums"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  -12 dB
                </span>
              </div>

              <div className="grid grid-cols-5 gap-1 sm:gap-3 items-center justify-items-center">
                {BAND_META.map((band) => (
                  <VerticalBandFader
                    key={band.key}
                    bandKey={band.key}
                    freq={band.freq}
                    label={band.label}
                    value={eqState.bands[band.key]}
                    disabled={!eqState.enabled}
                    hapticFeedback={hapticFeedback}
                    onChange={(val) => handleBandChange(band.key, val)}
                  />
                ))}
              </div>
            </section>

            {/* Large Touch-Friendly Bass Boost & 3D Virtualizer Sliders */}
            <section
              aria-label="Bass Boost and 3D Virtualizer"
              className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
            >
              <TactilePercentBar
                label={t.eqBassBoost}
                value={eqState.bassBoost}
                icon={Volume2}
                disabled={!eqState.enabled}
                hapticFeedback={hapticFeedback}
                testId="eq-bass-boost-slider"
                onChange={(bassBoost) =>
                  onChangeEqState({ ...eqState, enabled: true, bassBoost })
                }
              />

              <TactilePercentBar
                label={t.eqVirtualizer}
                value={eqState.virtualizer}
                icon={Sparkles}
                disabled={!eqState.enabled}
                hapticFeedback={hapticFeedback}
                testId="eq-virtualizer-slider"
                onChange={(virtualizer) =>
                  onChangeEqState({ ...eqState, enabled: true, virtualizer })
                }
              />
            </section>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
