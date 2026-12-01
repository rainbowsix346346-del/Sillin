import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  Bluetooth,
  Check,
  ChevronRight,
  Disc3,
  Gauge,
  Headphones,
  ListMusic,
  Moon,
  Radio,
  Sliders,
  Speaker,
  Timer,
  Waves,
} from 'lucide-react';
import {
  AccentPalette,
  AppSettings,
  AudioOutputDevice,
  PerformanceProfile,
  SeekbarStyle,
  Track,
  VisualizerStyle,
} from '../types/music';
import { AUDIO_OUTPUTS, BOUNCY_SPRING, triggerHaptic } from '../data/catalog';
import { formatTime } from '../utils/musicLogic';
import { Translations } from '../utils/i18n';
import { BubbleBackButton } from './BubbleBackButton';
import { StyleAndWavePanel } from './StyleAndWavePanel';
import { CoverArt } from './CoverArt';
import { LiveEqualizerBars } from './LiveEqualizerBars';
import { MarqueeText } from './MarqueeText';

export type ToolsSectionAnchor = 'style' | 'audio' | 'timer' | 'queue';

interface ToolsStudioOverlayProps {
  isOpen: boolean;
  initialSection?: ToolsSectionAnchor | null;
  track: Track;
  queue: Track[];
  isPlaying: boolean;
  playbackRate: number;
  sleepMinutesLeft: number | null;
  eqEnabled: boolean;
  outputId: string;
  accentPalette: AccentPalette;
  settings: AppSettings;
  performance: PerformanceProfile;
  t: Translations;
  onClose: () => void;
  onOpenEqualizer: () => void;
  onChangeSeekbarStyle: (style: SeekbarStyle) => void;
  onChangeVisualizerStyle: (style: VisualizerStyle) => void;
  onSetPlaybackRate: (rate: number) => void;
  onSetSleepTimer: (minutes: number | null) => void;
  onSelectOutput: (id: string) => void;
  onSelectTrack: (track: Track) => void;
  onReorderQueue: (fromIndex: number, toIndex: number) => void;
}

const SPEED_OPTIONS = [0.75, 0.9, 1.0, 1.25, 1.5, 2.0];
const SLEEP_OPTIONS: (number | null)[] = [null, 10, 15, 30, 45, 60];

export function ToolsStudioOverlay({
  isOpen,
  initialSection = null,
  track,
  queue,
  isPlaying,
  playbackRate,
  sleepMinutesLeft,
  eqEnabled,
  outputId,
  accentPalette,
  settings,
  performance,
  t,
  onClose,
  onOpenEqualizer,
  onChangeSeekbarStyle,
  onChangeVisualizerStyle,
  onSetPlaybackRate,
  onSetSleepTimer,
  onSelectOutput,
  onSelectTrack,
  onReorderQueue,
}: ToolsStudioOverlayProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<ToolsSectionAnchor, HTMLElement | null>>({
    style: null,
    audio: null,
    timer: null,
    queue: null,
  });

  const handleTapHaptic = () => triggerHaptic(settings.hapticFeedback, 8);

  const scrollToSection = (section: ToolsSectionAnchor) => {
    const el = sectionRefs.current[section];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  useEffect(() => {
    if (!isOpen || !initialSection) return;
    const timer = window.setTimeout(() => {
      scrollToSection(initialSection);
    }, 140);
    return () => window.clearTimeout(timer);
  }, [isOpen, initialSection]);

  const getOutputIcon = (type: AudioOutputDevice['type']) => {
    switch (type) {
      case 'headphones':
        return Headphones;
      case 'airplay':
        return Radio;
      case 'turntable':
        return Disc3;
      default:
        return Speaker;
    }
  };

  const quickJumpChips: { id: ToolsSectionAnchor; label: string; icon: typeof Waves }[] = [
    { id: 'style', label: t.utilStyle, icon: Waves },
    { id: 'audio', label: t.utilAudioEq, icon: Sliders },
    { id: 'timer', label: t.utilTimerOutput, icon: Timer },
    { id: 'queue', label: t.utilQueue, icon: ListMusic },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={t.toolsOverlayTitle}
          data-testid="tools-studio-overlay"
          initial={{ y: '100%', opacity: 0.6 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0.5 }}
          transition={{ type: 'spring', stiffness: 360, damping: 34, mass: 0.85 }}
          className="fixed inset-0 z-50 h-[100dvh] flex flex-col overflow-hidden accent-transition will-change-transform"
          style={{ backgroundColor: 'var(--canvas)' }}
        >
          {/* Subtle cover-palette radial top glow (GPU-light, zero blur) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[260px]"
            style={{
              background: `radial-gradient(ellipse 90% 70% at 50% -8%, ${accentPalette.auraPrimary} 0%, transparent 72%)`,
            }}
          />

          {/* Sticky Top Bar with Circular White-Rimmed Bubble Back Button */}
          <header
            className="relative z-10 shrink-0 px-4 sm:px-6 pt-4 pb-3 border-b"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--canvas)',
            }}
          >
            <div className="w-full max-w-2xl mx-auto space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <BubbleBackButton
                    onClick={onClose}
                    ariaLabel={t.backBtn}
                    hapticEnabled={settings.hapticFeedback}
                    testId="tools-studio-back-btn"
                  />
                  <div className="min-w-0 flex-1">
                    <h2
                      className="font-serif text-xl sm:text-2xl font-semibold leading-tight text-wrap-full"
                      style={{ color: 'var(--ink)' }}
                    >
                      {t.toolsOverlayTitle}
                    </h2>
                    <p
                      className="text-xs leading-snug mt-0.5 text-wrap-full"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {t.toolsOverlaySubtitle}
                    </p>
                  </div>
                </div>

                {/* Compact active track context */}
                <div
                  className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-full max-w-[220px] shrink-0"
                  style={{
                    backgroundColor: 'var(--surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0">
                    <CoverArt
                      src={track.coverUrl}
                      alt={track.title}
                      fallbackGradient={track.fallbackGradient}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <MarqueeText
                      text={track.title}
                      className="text-xs font-semibold"
                      style={{ color: 'var(--ink)' }}
                    />
                  </div>
                </div>
              </div>

              {/* Clean 2x2 (mobile) / 4-col (desktop) Section Jump Grid — zero clipped pills */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {quickJumpChips.map((chip) => {
                  const Icon = chip.icon;
                  return (
                    <motion.button
                      key={chip.id}
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      transition={BOUNCY_SPRING}
                      onClick={() => {
                        handleTapHaptic();
                        scrollToSection(chip.id);
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-2xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer accent-transition text-center"
                      style={{
                        backgroundColor: 'var(--surface)',
                        color: 'var(--ink)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <Icon
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: 'var(--accent)' }}
                      />
                      <span className="leading-snug text-wrap-full">{chip.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </header>

          {/* Scrollable Spacious 4-Section Tools & Studio Content */}
          <div
            ref={scrollContainerRef}
            className="relative z-10 flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-5 pb-10"
          >
            <div className="w-full max-w-2xl mx-auto space-y-5">
              {/* SECTION 1: Seekbar & Visualizer (8 Animated Seekbar styles + 5 Live Audio Visualizers) */}
              <section
                ref={(el) => {
                  sectionRefs.current.style = el;
                }}
                aria-labelledby="tools-sec-style"
                data-testid="tools-section-style"
                className="vinyl-card p-4 sm:p-5 space-y-3.5 scroll-mt-4"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: 'var(--accent-tint)',
                      color: 'var(--accent)',
                    }}
                  >
                    <Waves className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3
                      id="tools-sec-style"
                      className="font-serif text-base sm:text-lg font-semibold leading-snug text-wrap-full"
                      style={{ color: 'var(--ink)' }}
                    >
                      {t.styleSheetTitle}
                    </h3>
                  </div>
                </div>

                <StyleAndWavePanel
                  seekbarStyle={settings.seekbarStyle}
                  visualizerStyle={settings.visualizerStyle}
                  palette={accentPalette}
                  isPlaying={isPlaying}
                  performance={performance}
                  hapticFeedback={settings.hapticFeedback}
                  t={t}
                  onSelectSeekbarStyle={onChangeSeekbarStyle}
                  onSelectVisualizerStyle={onChangeVisualizerStyle}
                />
              </section>

              {/* SECTION 2: Audio & Equalizer (Playback Speed 0.75x - 2.0x + Launch Full-Screen EQ) */}
              <section
                ref={(el) => {
                  sectionRefs.current.audio = el;
                }}
                aria-labelledby="tools-sec-audio"
                data-testid="tools-section-audio"
                className="vinyl-card p-4 sm:p-5 space-y-4 scroll-mt-4"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: 'var(--accent-tint)',
                      color: 'var(--accent)',
                    }}
                  >
                    <Sliders className="w-4 h-4" />
                  </span>
                  <h3
                    id="tools-sec-audio"
                    className="font-serif text-base sm:text-lg font-semibold leading-snug text-wrap-full"
                    style={{ color: 'var(--ink)' }}
                  >
                    {t.audioEqSheetTitle}
                  </h3>
                </div>

                {/* Playback Speed (0.75x – 2.0x) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-semibold"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      <Gauge
                        className="w-3.5 h-3.5"
                        style={{ color: 'var(--accent)' }}
                      />
                      {t.speedTitle}
                    </span>
                    <span
                      className="text-xs font-semibold tabular-nums px-2.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor: 'var(--accent-tint)',
                        color: 'var(--accent)',
                      }}
                    >
                      {playbackRate}x
                    </span>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2" dir="ltr">
                    {SPEED_OPTIONS.map((rate) => {
                      const active = playbackRate === rate;
                      return (
                        <motion.button
                          key={rate}
                          type="button"
                          whileTap={{ scale: 0.93 }}
                          transition={BOUNCY_SPRING}
                          data-testid={`tools-speed-${rate}`}
                          onClick={() => {
                            handleTapHaptic();
                            onSetPlaybackRate(rate);
                          }}
                          className="min-h-[44px] rounded-2xl text-sm font-semibold tabular-nums cursor-pointer accent-transition"
                          style={{
                            backgroundColor: active
                              ? 'var(--accent)'
                              : 'var(--surface-elevated)',
                            color: active ? '#FFFFFF' : 'var(--ink)',
                            border: active
                              ? '1px solid transparent'
                              : '1px solid var(--border-subtle)',
                          }}
                        >
                          {rate}x
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Full-Screen Equalizer Launch Card */}
                <div
                  className="pt-3 border-t"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    transition={BOUNCY_SPRING}
                    data-testid="launch-fullscreen-eq-btn"
                    onClick={() => {
                      handleTapHaptic();
                      onClose();
                      onOpenEqualizer();
                    }}
                    className="w-full min-h-[56px] px-4 py-3.5 rounded-2xl flex items-center justify-between gap-3 cursor-pointer accent-transition shadow-sm"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: '#FFFFFF',
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                        <Sliders className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 text-start">
                        <span className="block text-sm font-semibold leading-snug text-wrap-full">
                          {t.openEqualizerBtn}
                        </span>
                        <span className="block text-[11px] opacity-85 mt-0.5 leading-snug text-wrap-full">
                          {t.eqTitle} ·{' '}
                          {eqEnabled
                            ? settings.language === 'fa'
                              ? 'فعال'
                              : 'Active'
                            : settings.language === 'fa'
                              ? 'غیرفعال'
                              : 'Off'}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 shrink-0 rtl:rotate-180" />
                  </motion.button>
                </div>
              </section>

              {/* SECTION 3: Timer & Output (Sleep Timer + Bluetooth/Speaker Output Switcher) */}
              <section
                ref={(el) => {
                  sectionRefs.current.timer = el;
                }}
                aria-labelledby="tools-sec-timer"
                data-testid="tools-section-timer"
                className="vinyl-card p-4 sm:p-5 space-y-4 scroll-mt-4"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: 'var(--accent-tint)',
                      color: 'var(--accent)',
                    }}
                  >
                    <Timer className="w-4 h-4" />
                  </span>
                  <h3
                    id="tools-sec-timer"
                    className="font-serif text-base sm:text-lg font-semibold leading-snug text-wrap-full"
                    style={{ color: 'var(--ink)' }}
                  >
                    {t.timerOutputSheetTitle}
                  </h3>
                </div>

                {/* Sleep Timer */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-semibold"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      <Moon
                        className="w-3.5 h-3.5"
                        style={{ color: 'var(--accent)' }}
                      />
                      {t.sleepTitle}
                    </span>
                    {sleepMinutesLeft !== null && (
                      <span
                        className="text-xs font-semibold tabular-nums px-2.5 py-0.5 rounded-full"
                        style={{
                          backgroundColor: 'var(--accent-tint)',
                          color: 'var(--accent)',
                        }}
                      >
                        {sleepMinutesLeft} {t.sleepRemaining}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {SLEEP_OPTIONS.map((mins) => {
                      const active = sleepMinutesLeft === mins;
                      return (
                        <motion.button
                          key={mins ?? 'off'}
                          type="button"
                          whileTap={{ scale: 0.93 }}
                          transition={BOUNCY_SPRING}
                          data-testid={`tools-sleep-${mins ?? 'off'}`}
                          onClick={() => {
                            handleTapHaptic();
                            onSetSleepTimer(mins);
                          }}
                          className="min-h-[44px] rounded-2xl text-xs sm:text-sm font-semibold tabular-nums cursor-pointer accent-transition"
                          style={{
                            backgroundColor: active
                              ? 'var(--accent)'
                              : 'var(--surface-elevated)',
                            color: active ? '#FFFFFF' : 'var(--ink)',
                            border: active
                              ? '1px solid transparent'
                              : '1px solid var(--border-subtle)',
                          }}
                        >
                          {mins === null ? t.sleepOff : `${mins}m`}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Audio Output Switcher */}
                <div
                  className="pt-3.5 border-t space-y-2.5"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-semibold"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    <Bluetooth
                      className="w-3.5 h-3.5"
                      style={{ color: 'var(--accent)' }}
                    />
                    {t.outputTitle}
                  </span>
                  <div className="space-y-2">
                    {AUDIO_OUTPUTS.map((out) => {
                      const Icon = getOutputIcon(out.type);
                      const active = outputId === out.id;
                      return (
                        <motion.button
                          key={out.id}
                          type="button"
                          whileTap={{ scale: 0.98 }}
                          transition={BOUNCY_SPRING}
                          onClick={() => {
                            handleTapHaptic();
                            onSelectOutput(out.id);
                          }}
                          className="w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl text-start cursor-pointer accent-transition"
                          style={{
                            backgroundColor: active
                              ? 'var(--accent-tint)'
                              : 'var(--surface-elevated)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <span
                              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                              style={{
                                backgroundColor: active
                                  ? 'var(--accent)'
                                  : 'var(--surface)',
                                color: active ? '#FFFFFF' : 'var(--ink)',
                              }}
                            >
                              <Icon className="w-4 h-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <span
                                className="block text-sm font-semibold leading-snug text-wrap-full"
                                style={{ color: 'var(--ink)' }}
                              >
                                {out.name}
                              </span>
                              <span
                                className="block text-xs leading-snug mt-0.5 text-wrap-full"
                                style={{ color: 'var(--ink-secondary)' }}
                              >
                                {out.detail}
                              </span>
                            </div>
                          </div>
                          {active && (
                            <Check
                              className="w-4 h-4 shrink-0"
                              style={{ color: 'var(--accent)' }}
                            />
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* SECTION 4: Playback Queue (View + Tap to Play + Reorder Up/Down, Zero Truncation) */}
              <section
                ref={(el) => {
                  sectionRefs.current.queue = el;
                }}
                aria-labelledby="tools-sec-queue"
                data-testid="tools-section-queue"
                className="vinyl-card p-4 sm:p-5 space-y-3.5 scroll-mt-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'var(--accent-tint)',
                        color: 'var(--accent)',
                      }}
                    >
                      <ListMusic className="w-4 h-4" />
                    </span>
                    <h3
                      id="tools-sec-queue"
                      className="font-serif text-base sm:text-lg font-semibold leading-snug text-wrap-full"
                      style={{ color: 'var(--ink)' }}
                    >
                      {t.queueTitle}
                    </h3>
                  </div>
                  <span
                    className="text-xs font-semibold tabular-nums px-2.5 py-1 rounded-full shrink-0"
                    style={{
                      backgroundColor: 'var(--surface-elevated)',
                      color: 'var(--ink-secondary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    {queue.length} {t.tracksReady}
                  </span>
                </div>

                <div className="space-y-1.5" data-testid="tools-queue-list">
                  {queue.map((item, idx) => {
                    const isCurrent = item.id === track.id;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-2xl transition-colors"
                        style={{
                          backgroundColor: isCurrent
                            ? 'var(--accent-tint)'
                            : 'var(--surface-elevated)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            handleTapHaptic();
                            onSelectTrack(item);
                          }}
                          className="flex items-center gap-3 min-w-0 flex-1 text-start cursor-pointer"
                        >
                          <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0">
                            <CoverArt
                              src={item.coverUrl}
                              alt={item.title}
                              fallbackGradient={item.fallbackGradient}
                              className="w-full h-full"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className="text-sm font-semibold leading-snug text-wrap-full"
                                style={{
                                  color: isCurrent
                                    ? 'var(--accent)'
                                    : 'var(--ink)',
                                }}
                              >
                                {item.title}
                              </span>
                              {isCurrent && (
                                <LiveEqualizerBars isPlaying={isPlaying} />
                              )}
                            </div>
                            <span
                              className="block text-xs leading-snug mt-0.5 text-wrap-full"
                              style={{ color: 'var(--ink-secondary)' }}
                            >
                              {item.artist}
                              {item.albumTitle ? ` · ${item.albumTitle}` : ''}
                            </span>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className="text-[11px] tabular-nums me-1 hidden sm:inline"
                            style={{ color: 'var(--ink-muted)' }}
                          >
                            {formatTime(item.duration)}
                          </span>
                          {queue.length > 1 && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => {
                                  handleTapHaptic();
                                  onReorderQueue(idx, idx - 1);
                                }}
                                aria-label={`${t.moveUpLabel} ${item.title}`}
                                data-testid={`queue-move-up-${idx}`}
                                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition-opacity"
                                style={{
                                  backgroundColor: 'var(--surface)',
                                  color: 'var(--ink)',
                                  border: '1px solid var(--border-subtle)',
                                }}
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === queue.length - 1}
                                onClick={() => {
                                  handleTapHaptic();
                                  onReorderQueue(idx, idx + 1);
                                }}
                                aria-label={`${t.moveDownLabel} ${item.title}`}
                                data-testid={`queue-move-down-${idx}`}
                                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition-opacity"
                                style={{
                                  backgroundColor: 'var(--surface)',
                                  color: 'var(--ink)',
                                  border: '1px solid var(--border-subtle)',
                                }}
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
