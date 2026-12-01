import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  SlidersHorizontal,
  Quote,
  Disc3,
  Upload,
  Check,
  Share2,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  AccentPalette,
  AppSettings,
  LyricLine,
  NowPlayingMode,
  PerformanceProfile,
  RepeatMode,
  SeekbarStyle,
  Track,
  VisualizerStyle,
} from '../types/music';
import {
  BOUNCY_SPRING,
  POPUP_SPRING,
  triggerHaptic,
} from '../data/catalog';
import {
  getActiveLyricIndex,
  getNextNowPlayingMode,
  getTrackQualityLabel,
} from '../utils/musicLogic';
import { parseLrcOrPlainLyrics } from '../utils/lrcParser';
import { Translations } from '../utils/i18n';
import { CoverCarouselStage } from './CoverCarouselStage';
import { Turntable } from './Turntable';
import { AnimatedGlassStage } from './AnimatedGlassStage';
import { WavySeekbar } from './WavySeekbar';
import { MarqueeText } from './MarqueeText';
import { BubbleBackButton } from './BubbleBackButton';
import {
  ToolsSectionAnchor,
  ToolsStudioOverlay,
} from './ToolsStudioOverlay';

interface NowPlayingSheetProps {
  isOpen: boolean;
  track: Track | null;
  queue: Track[];
  sourceName: string;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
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
  onChangeMode: (mode: NowPlayingMode) => void;
  onChangeSeekbarStyle: (style: SeekbarStyle) => void;
  onChangeVisualizerStyle: (style: VisualizerStyle) => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (seconds: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: (trackId: string) => void;
  onSelectTrack: (track: Track) => void;
  onReorderQueue: (fromIndex: number, toIndex: number) => void;
  onSetPlaybackRate: (rate: number) => void;
  onSetSleepTimer: (minutes: number | null) => void;
  onSelectOutput: (id: string) => void;
  onUpdateTrackLyrics: (trackId: string, lyrics: LyricLine[]) => void;
  onShareTrack: (track: Track) => void;
}

export function NowPlayingSheet({
  isOpen,
  track,
  queue,
  sourceName,
  isPlaying,
  currentTime,
  duration,
  shuffle,
  repeat,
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
  onChangeMode,
  onChangeSeekbarStyle,
  onChangeVisualizerStyle,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onSelectTrack,
  onReorderQueue,
  onSetPlaybackRate,
  onSetSleepTimer,
  onSelectOutput,
  onUpdateTrackLyrics,
  onShareTrack,
}: NowPlayingSheetProps) {
  const [isToolsOpen, setIsToolsOpen] = useState(false);
  const [toolsInitialSection, setToolsInitialSection] =
    useState<ToolsSectionAnchor | null>(null);
  const [isLyricsOpen, setIsLyricsOpen] = useState(false);
  const [isEditingLyrics, setIsEditingLyrics] = useState(false);
  const [lyricsDraft, setLyricsDraft] = useState('');
  const [dismissDragY, setDismissDragY] = useState(0);

  const dismissStartRef = useRef<{ x: number; y: number } | null>(null);
  const lrcFileInputRef = useRef<HTMLInputElement>(null);
  const lyricsStageRef = useRef<HTMLDivElement | null>(null);
  const activeLyricRef = useRef<HTMLButtonElement | null>(null);

  const stageMode: NowPlayingMode =
    settings.nowPlayingMode === 'turntable' ||
    settings.nowPlayingMode === 'animated-glass'
      ? settings.nowPlayingMode
      : 'glass-cover';

  const activeLyricIdx = track
    ? getActiveLyricIndex(track.lyrics, currentTime)
    : -1;

  useEffect(() => {
    if (
      isLyricsOpen &&
      !isEditingLyrics &&
      activeLyricRef.current &&
      lyricsStageRef.current
    ) {
      const container = lyricsStageRef.current;
      const lineEl = activeLyricRef.current;
      const targetTop =
        lineEl.offsetTop -
        container.clientHeight / 2 +
        lineEl.clientHeight / 2;
      container.scrollTo({
        top: Math.max(0, targetTop),
        behavior: 'smooth',
      });
    }
  }, [activeLyricIdx, isLyricsOpen, isEditingLyrics]);

  useEffect(() => {
    if (!isOpen) {
      setIsToolsOpen(false);
      setIsLyricsOpen(false);
    }
  }, [isOpen]);

  if (!track) return null;

  const currentIdx = Math.max(
    0,
    queue.findIndex((item) => item.id === track.id)
  );
  const totalInQueue = Math.max(1, queue.length);
  const prevTrack =
    queue.length > 1
      ? queue[(currentIdx - 1 + queue.length) % queue.length]
      : null;
  const nextTrack =
    queue.length > 1 ? queue[(currentIdx + 1) % queue.length] : null;

  const qualityLabel = getTrackQualityLabel(track);

  const openToolsOverlay = (section: ToolsSectionAnchor | null = null) => {
    setToolsInitialSection(section);
    setIsLyricsOpen(false);
    setIsToolsOpen(true);
  };

  const handleSaveLyricsDraft = () => {
    const parsed = parseLrcOrPlainLyrics(lyricsDraft, duration);
    onUpdateTrackLyrics(track.id, parsed);
    setIsEditingLyrics(false);
    setLyricsDraft('');
  };

  const handleImportLrcFile = async (file: File) => {
    const text = await file.text();
    const parsed = parseLrcOrPlainLyrics(text, duration);
    if (parsed.length > 0) {
      onUpdateTrackLyrics(track.id, parsed);
      setIsEditingLyrics(false);
      setLyricsDraft('');
    }
  };

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dismissStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dismissStartRef.current) return;
    const dy = e.clientY - dismissStartRef.current.y;
    const dx = e.clientX - dismissStartRef.current.x;
    if (dy > 8 && Math.abs(dy) > Math.abs(dx)) {
      setDismissDragY(Math.min(240, dy));
    }
  };

  const handleHeaderPointerUp = () => {
    if (!dismissStartRef.current) return;
    const shouldClose = dismissDragY > 88;
    dismissStartRef.current = null;
    setDismissDragY(0);
    if (shouldClose) {
      setIsToolsOpen(false);
      setIsLyricsOpen(false);
      onClose();
    }
  };

  const hasActiveStudioTool =
    sleepMinutesLeft !== null || playbackRate !== 1 || eqEnabled;

  const nextStageMode = getNextNowPlayingMode(stageMode);
  const nextStageLabel =
    nextStageMode === 'turntable'
      ? t.modeTurntable
      : nextStageMode === 'animated-glass'
        ? t.modeAnimatedGlass
        : t.modeGlassCover;

  const handleTapHaptic = () => triggerHaptic(settings.hapticFeedback, 10);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Now Playing"
          data-testid="now-playing-sheet"
          data-stage-mode={stageMode}
          initial={{ y: '100%', opacity: 0.7 }}
          animate={{ y: dismissDragY, opacity: 1 - dismissDragY / 620 }}
          exit={{ y: '100%', opacity: 0.5 }}
          transition={
            dismissDragY > 0
              ? { duration: 0 }
              : { type: 'spring', stiffness: 360, damping: 32, mass: 0.85 }
          }
          className="fixed inset-0 z-50 h-[100dvh] overflow-hidden flex flex-col accent-transition"
          style={{
            backgroundColor: 'var(--canvas)',
          }}
        >
          {/* Subtle top studio cover-art radial wash (GPU-light gradient, zero full-screen blur) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(ellipse 92% 54% at 50% 18%, ${accentPalette.auraPrimary} 0%, transparent 68%)`,
            }}
          />

          <input
            ref={lrcFileInputRef}
            type="file"
            accept=".lrc,.txt,text/plain"
            className="hidden"
            aria-label="Import LRC or text lyrics file"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void handleImportLrcFile(file);
                e.target.value = '';
              }
            }}
          />

          {/* Main 100dvh Zero-Scroll Column */}
          <div className="relative z-10 w-full max-w-lg mx-auto flex-1 min-h-0 flex flex-col justify-between px-4 sm:px-6 pt-2 pb-0">
            {/* 1. Top Bar (Swipe-down handle + Bubble Back + Queue Dropdown + Share + 3-Mode Toggle) */}
            <div
              onPointerDown={handleHeaderPointerDown}
              onPointerMove={handleHeaderPointerMove}
              onPointerUp={handleHeaderPointerUp}
              onPointerCancel={() => {
                dismissStartRef.current = null;
                setDismissDragY(0);
              }}
              className="shrink-0 touch-none select-none"
            >
              <div
                className="w-10 h-1 rounded-full mx-auto mb-2 opacity-35"
                style={{ backgroundColor: 'var(--ink-secondary)' }}
              />

              <div className="flex items-center justify-between gap-2">
                {/* Universal White-Ringed Bubble Back Button */}
                <BubbleBackButton
                  onClick={() => {
                    setIsToolsOpen(false);
                    setIsLyricsOpen(false);
                    onClose();
                  }}
                  ariaLabel={t.backBtn}
                  hapticEnabled={settings.hapticFeedback}
                  testId="close-now-playing"
                />

                {/* Centered Source Dropdown & Track Index (Auto-Scrolling Single-Line Header, Zero Ellipsis) */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  transition={BOUNCY_SPRING}
                  onClick={() => {
                    handleTapHaptic();
                    openToolsOverlay('queue');
                  }}
                  data-testid="now-playing-queue-dropdown"
                  className="min-w-0 max-w-[205px] px-3 py-1.5 rounded-full flex flex-col items-center justify-center cursor-pointer accent-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  style={{
                    backgroundColor: 'var(--surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <span
                    className="flex items-center gap-1 text-[11px] font-semibold w-full max-w-full"
                    style={{ color: 'var(--ink)' }}
                  >
                    <span className="min-w-0 flex-1">
                      <MarqueeText
                        text={sourceName}
                        className="text-[11px] font-semibold"
                        style={{ color: 'var(--ink)' }}
                      />
                    </span>
                    <ChevronDown className="w-3 h-3 shrink-0 opacity-70" />
                  </span>
                  <span
                    className="text-[10px] font-medium tabular-nums leading-tight"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    {currentIdx + 1} {t.ofWord} {totalInQueue}
                  </span>
                </motion.button>

                {/* Right Action Cluster: Share + 3-Mode View Toggle (Carousel -> Turntable -> Animated Glass) */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    transition={BOUNCY_SPRING}
                    onClick={() => {
                      handleTapHaptic();
                      onShareTrack(track);
                    }}
                    data-testid="now-playing-share-btn"
                    aria-label={t.shareTrack}
                    className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer accent-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    style={{
                      backgroundColor: 'var(--surface)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--ink)',
                    }}
                  >
                    <Share2 className="w-[17px] h-[17px]" />
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    transition={BOUNCY_SPRING}
                    onClick={() => {
                      handleTapHaptic();
                      onChangeMode(nextStageMode);
                    }}
                    data-testid="now-playing-mode-toggle"
                    aria-label={nextStageLabel}
                    title={nextStageLabel}
                    className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer accent-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    style={{
                      backgroundColor:
                        stageMode !== 'glass-cover'
                          ? 'var(--accent)'
                          : 'var(--surface)',
                      border: '1px solid var(--border-subtle)',
                      color:
                        stageMode !== 'glass-cover' ? '#FFFFFF' : 'var(--ink)',
                    }}
                  >
                    {stageMode === 'glass-cover' ? (
                      <Disc3 className="w-[18px] h-[18px]" />
                    ) : stageMode === 'turntable' ? (
                      <Sparkles className="w-[18px] h-[18px]" />
                    ) : (
                      <Layers className="w-[18px] h-[18px]" />
                    )}
                  </motion.button>
                </div>
              </div>
            </div>

            {/* 2. Large Hero Centerpiece Stage (3 Modes: Cover Carousel / Vinyl Turntable / Animated Glass) */}
            <div className="flex-1 min-h-0 flex items-center justify-center py-1.5">
              <AnimatePresence mode="wait" initial={false}>
                {stageMode === 'glass-cover' && (
                  <motion.div
                    key="mode-carousel"
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="w-full flex items-center justify-center pb-3"
                  >
                    <CoverCarouselStage
                      track={track}
                      prevTrack={prevTrack}
                      nextTrack={nextTrack}
                      palette={accentPalette}
                      isPlaying={isPlaying}
                      seekbarStyle={settings.seekbarStyle}
                      visualizerStyle={settings.visualizerStyle}
                      performance={performance}
                      hapticFeedback={settings.hapticFeedback}
                      t={t}
                      onSwipeNext={() => {
                        handleTapHaptic();
                        onNext();
                      }}
                      onSwipePrev={() => {
                        handleTapHaptic();
                        onPrev();
                      }}
                      onToggleFavorite={() => {
                        handleTapHaptic();
                        onToggleFavorite(track.id);
                      }}
                      onOpenOptions={() => {
                        handleTapHaptic();
                        openToolsOverlay('style');
                      }}
                      onSelectSeekbarStyle={onChangeSeekbarStyle}
                      onSelectVisualizerStyle={onChangeVisualizerStyle}
                    />
                  </motion.div>
                )}

                {stageMode === 'turntable' && (
                  <motion.div
                    key="mode-turntable"
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="w-full flex items-center justify-center"
                  >
                    <Turntable
                      track={track}
                      palette={accentPalette}
                      isPlaying={isPlaying}
                      playbackRate={playbackRate}
                      vinylRpm={settings.vinylRpm}
                      tonearmPauseBehavior={settings.tonearmPauseBehavior}
                      scratchSensitivity={settings.scratchSensitivity}
                      physics={settings.animationPhysics}
                      currentTime={currentTime}
                      duration={duration}
                      onTogglePlay={() => {
                        handleTapHaptic();
                        onTogglePlay();
                      }}
                      onScrubTime={onSeek}
                    />
                  </motion.div>
                )}

                {stageMode === 'animated-glass' && (
                  <motion.div
                    key="mode-animated-glass"
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="w-full flex items-center justify-center pb-2"
                  >
                    <AnimatedGlassStage
                      track={track}
                      palette={accentPalette}
                      isPlaying={isPlaying}
                      auraIntensity={settings.auraIntensity}
                      seekbarStyle={settings.seekbarStyle}
                      visualizerStyle={settings.visualizerStyle}
                      performance={performance}
                      hapticFeedback={settings.hapticFeedback}
                      t={t}
                      onToggleFavorite={() => {
                        handleTapHaptic();
                        onToggleFavorite(track.id);
                      }}
                      onSelectSeekbarStyle={onChangeSeekbarStyle}
                      onSelectVisualizerStyle={onChangeVisualizerStyle}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 3. Marquee Title + Artist/Album + 8-Style Animated Seekbar + Strict LTR Transport + Centered Tools Pill */}
            <div className="shrink-0 space-y-2.5 pb-1.5">
              {/* Auto-Scrolling Marquee Title & Artist · Album (Zero Ellipsis) */}
              <div className="text-center px-2 space-y-0.5">
                <MarqueeText
                  text={track.title}
                  className="font-serif text-[21px] sm:text-[25px] font-semibold leading-tight"
                  style={{ color: 'var(--ink)' }}
                />
                <MarqueeText
                  text={
                    track.albumTitle
                      ? `${track.artist} · ${track.albumTitle}`
                      : track.artist
                  }
                  className="text-xs sm:text-sm font-medium"
                  style={{ color: 'var(--ink-secondary)' }}
                />
              </div>

              {/* Strict LTR 8-Style Seekbar + Transport Row */}
              <div
                dir="ltr"
                data-testid="now-playing-ltr-controls"
                className="space-y-2.5"
              >
                <WavySeekbar
                  currentTime={currentTime}
                  duration={duration}
                  isPlaying={isPlaying}
                  palette={accentPalette}
                  qualityLabel={qualityLabel}
                  seekbarStyle={settings.seekbarStyle}
                  performance={performance}
                  onSeek={onSeek}
                />

                {/* Tactile Transport Row (Strict LTR: Shuffle | Prev | Play/Pause Halo | Next | Repeat) */}
                <div
                  dir="ltr"
                  data-testid="transport-controls-row"
                  className="flex items-center justify-center gap-3 sm:gap-5 pt-0.5"
                >
                  <motion.button
                    type="button"
                    data-testid="transport-btn-shuffle"
                    whileTap={{ scale: 0.9 }}
                    transition={BOUNCY_SPRING}
                    onClick={() => {
                      handleTapHaptic();
                      onToggleShuffle();
                    }}
                    aria-label="Toggle shuffle"
                    aria-pressed={shuffle}
                    className="w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    style={{
                      backgroundColor: shuffle
                        ? 'var(--accent-tint)'
                        : 'transparent',
                      color: shuffle ? 'var(--accent)' : 'var(--ink-secondary)',
                    }}
                  >
                    <Shuffle className="w-[18px] h-[18px]" />
                  </motion.button>

                  <motion.button
                    type="button"
                    data-testid="transport-btn-prev"
                    whileTap={{ scale: 0.9 }}
                    transition={BOUNCY_SPRING}
                    onClick={() => {
                      handleTapHaptic();
                      onPrev();
                    }}
                    aria-label="Previous track"
                    className="w-12 h-12 rounded-full flex items-center justify-center cursor-pointer accent-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    style={{
                      backgroundColor: 'var(--surface)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--ink)',
                    }}
                  >
                    <SkipBack className="w-5 h-5 fill-current" />
                  </motion.button>

                  {/* Tactile Play/Pause with Soft Halo Ring & Morphing Icon */}
                  <div className="relative flex items-center justify-center">
                    <motion.span
                      aria-hidden="true"
                      animate={{
                        scale: isPlaying ? 1.16 : 1.0,
                        opacity: isPlaying ? 0.34 : 0.14,
                      }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                      className="pointer-events-none absolute inset-0 rounded-full will-change-transform"
                      style={{
                        backgroundColor: 'var(--accent)',
                      }}
                    />
                    <motion.button
                      type="button"
                      data-testid="transport-btn-play"
                      whileTap={{ scale: 0.92 }}
                      transition={BOUNCY_SPRING}
                      onClick={() => {
                        handleTapHaptic();
                        onTogglePlay();
                      }}
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                      className="relative z-10 w-[60px] h-[60px] rounded-full text-white flex items-center justify-center accent-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--accent)]"
                      style={{
                        backgroundColor: 'var(--accent)',
                        boxShadow: `0 12px 26px -8px rgba(${accentPalette.rgb.join(',')}, 0.55)`,
                      }}
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        {isPlaying ? (
                          <motion.span
                            key="icon-pause"
                            initial={{ scale: 0.65, rotate: -20, opacity: 0 }}
                            animate={{ scale: 1, rotate: 0, opacity: 1 }}
                            exit={{ scale: 0.65, rotate: 20, opacity: 0 }}
                            transition={{ duration: 0.14 }}
                          >
                            <Pause className="w-6 h-6 fill-current" />
                          </motion.span>
                        ) : (
                          <motion.span
                            key="icon-play"
                            initial={{ scale: 0.65, rotate: 20, opacity: 0 }}
                            animate={{ scale: 1, rotate: 0, opacity: 1 }}
                            exit={{ scale: 0.65, rotate: -20, opacity: 0 }}
                            transition={{ duration: 0.14 }}
                          >
                            <Play className="w-6 h-6 fill-current ml-0.5" />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </motion.button>
                  </div>

                  <motion.button
                    type="button"
                    data-testid="transport-btn-next"
                    whileTap={{ scale: 0.9 }}
                    transition={BOUNCY_SPRING}
                    onClick={() => {
                      handleTapHaptic();
                      onNext();
                    }}
                    aria-label="Next track"
                    className="w-12 h-12 rounded-full flex items-center justify-center cursor-pointer accent-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    style={{
                      backgroundColor: 'var(--surface)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--ink)',
                    }}
                  >
                    <SkipForward className="w-5 h-5 fill-current" />
                  </motion.button>

                  <motion.button
                    type="button"
                    data-testid="transport-btn-repeat"
                    whileTap={{ scale: 0.9 }}
                    transition={BOUNCY_SPRING}
                    onClick={() => {
                      handleTapHaptic();
                      onCycleRepeat();
                    }}
                    aria-label={`Repeat mode: ${repeat}`}
                    className="w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    style={{
                      backgroundColor:
                        repeat !== 'off' ? 'var(--accent-tint)' : 'transparent',
                      color:
                        repeat !== 'off'
                          ? 'var(--accent)'
                          : 'var(--ink-secondary)',
                    }}
                  >
                    {repeat === 'one' ? (
                      <Repeat1 className="w-[18px] h-[18px]" />
                    ) : (
                      <Repeat className="w-[18px] h-[18px]" />
                    )}
                  </motion.button>
                </div>
              </div>

              {/* Single Centered Sleek Glass "Tools / ابزارها" Pill Button */}
              <div className="flex items-center justify-center pt-1">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.93 }}
                  transition={BOUNCY_SPRING}
                  onClick={() => {
                    handleTapHaptic();
                    openToolsOverlay(null);
                  }}
                  data-testid="now-playing-tools-btn"
                  aria-expanded={isToolsOpen}
                  className="min-h-[38px] px-5 py-2 rounded-full text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-2 backdrop-blur-md cursor-pointer accent-transition shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  style={{
                    backgroundColor: 'rgba(var(--surface-rgb), 0.78)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--ink)',
                  }}
                >
                  <SlidersHorizontal
                    className="w-3.5 h-3.5 shrink-0"
                    style={{ color: 'var(--accent)' }}
                  />
                  <span>{t.toolsButtonLabel}</span>
                  {hasActiveStudioTool && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: 'var(--accent)' }}
                    />
                  )}
                </motion.button>
              </div>
            </div>

            {/* 4. Curved Translucent Bottom "Lyric" Pull-Up Arch */}
            <div className="shrink-0 flex justify-center pt-0.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={BOUNCY_SPRING}
                onClick={() => {
                  handleTapHaptic();
                  setIsToolsOpen(false);
                  setIsLyricsOpen(true);
                }}
                data-testid="lyric-pullup-arch"
                className="w-[70%] max-w-[250px] h-[34px] rounded-t-[26px] flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer accent-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderTop: '1px solid var(--border-subtle)',
                  borderLeft: '1px solid var(--border-subtle)',
                  borderRight: '1px solid var(--border-subtle)',
                  color: 'var(--ink-secondary)',
                }}
              >
                <ChevronUp className="w-3.5 h-3.5" />
                <Quote className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                <span>{t.lyricDrawerLabel}</span>
              </motion.button>
            </div>
          </div>

          {/* 5. Full-Screen Tools & Studio Overlay (Style & Visualizer, Audio & EQ, Timer & Output, Queue) */}
          <ToolsStudioOverlay
            isOpen={isToolsOpen}
            initialSection={toolsInitialSection}
            track={track}
            queue={queue}
            isPlaying={isPlaying}
            playbackRate={playbackRate}
            sleepMinutesLeft={sleepMinutesLeft}
            eqEnabled={eqEnabled}
            outputId={outputId}
            accentPalette={accentPalette}
            settings={settings}
            performance={performance}
            t={t}
            onClose={() => setIsToolsOpen(false)}
            onOpenEqualizer={onOpenEqualizer}
            onChangeSeekbarStyle={onChangeSeekbarStyle}
            onChangeVisualizerStyle={onChangeVisualizerStyle}
            onSetPlaybackRate={onSetPlaybackRate}
            onSetSleepTimer={onSetSleepTimer}
            onSelectOutput={onSelectOutput}
            onSelectTrack={(item) => {
              onSelectTrack(item);
              setIsToolsOpen(false);
            }}
            onReorderQueue={onReorderQueue}
          />

          {/* 6. Floating Synced Lyrics Sheet (Triggered from Bottom Curved Arch) */}
          <AnimatePresence>
            {isLyricsOpen && (
              <>
                <motion.div
                  key="lyrics-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  onClick={() => setIsLyricsOpen(false)}
                  className="fixed inset-0 z-40 bg-black/40"
                />

                <motion.div
                  key="utility-popup-lyrics"
                  role="dialog"
                  aria-label={t.lyricsTitle}
                  data-testid="now-playing-utility-popup"
                  initial={{ opacity: 0, y: 36, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{
                    opacity: 0,
                    y: 28,
                    scale: 0.96,
                    transition: { duration: 0.15, ease: 'easeIn' },
                  }}
                  transition={POPUP_SPRING}
                  className="fixed inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 bottom-4 z-50 w-auto sm:w-[460px] max-h-[68dvh] frosted-modal rounded-[26px] p-4 sm:p-5 flex flex-col overflow-hidden"
                >
                  <div
                    className="flex items-center justify-between gap-2 pb-3 border-b shrink-0"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <BubbleBackButton
                        size="sm"
                        onClick={() => setIsLyricsOpen(false)}
                        ariaLabel={t.backBtn}
                        hapticEnabled={settings.hapticFeedback}
                        testId="utility-drawer-back-btn"
                      />
                      <h3
                        className="font-serif text-lg font-semibold leading-snug text-wrap-full"
                        style={{ color: 'var(--ink)' }}
                      >
                        {t.lyricsTitle}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => lrcFileInputRef.current?.click()}
                        className="text-xs font-semibold px-2.5 py-1.5 rounded-full inline-flex items-center gap-1 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--surface)',
                          color: 'var(--ink)',
                        }}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{t.importLrc}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingLyrics((e) => !e);
                          setLyricsDraft(
                            track.lyrics.map((l) => l.text).join('\n')
                          );
                        }}
                        className="text-xs font-semibold px-2.5 py-1.5 rounded-full cursor-pointer"
                        style={{
                          backgroundColor: 'var(--accent-tint)',
                          color: 'var(--accent)',
                        }}
                      >
                        {isEditingLyrics ? t.viewLyrics : t.pasteLyrics}
                      </button>
                    </div>
                  </div>

                  {/* Lyrics Scrollable Body */}
                  <div className="flex-1 min-h-0 overflow-y-auto pt-3.5 no-scrollbar">
                    {isEditingLyrics ? (
                      <div className="space-y-3">
                        <p
                          className="text-xs"
                          style={{ color: 'var(--ink-secondary)' }}
                        >
                          {t.lyricsHelp}
                        </p>
                        <textarea
                          value={lyricsDraft}
                          onChange={(e) => setLyricsDraft(e.target.value)}
                          rows={6}
                          placeholder="[00:12.00] First line..."
                          className="w-full rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                          style={{
                            backgroundColor: 'var(--surface)',
                            color: 'var(--ink)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setIsEditingLyrics(false)}
                            className="px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
                            style={{
                              backgroundColor: 'var(--surface)',
                              color: 'var(--ink-secondary)',
                            }}
                          >
                            {t.cancel}
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveLyricsDraft}
                            className="px-4 py-2 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                            style={{ backgroundColor: 'var(--accent)' }}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{t.saveLyrics}</span>
                          </button>
                        </div>
                      </div>
                    ) : track.lyrics.length === 0 ? (
                      <div className="py-6 text-center space-y-3">
                        <p
                          className="text-sm"
                          style={{ color: 'var(--ink-secondary)' }}
                        >
                          {t.noLyricsYet}
                        </p>
                        <button
                          type="button"
                          onClick={() => setIsEditingLyrics(true)}
                          className="px-4 py-2 rounded-full text-xs font-semibold text-white cursor-pointer"
                          style={{ backgroundColor: 'var(--accent)' }}
                        >
                          {t.pasteLyrics}
                        </button>
                      </div>
                    ) : (
                      <div
                        ref={lyricsStageRef}
                        className="space-y-2.5 max-h-[42dvh] overflow-y-auto no-scrollbar py-2"
                      >
                        {track.lyrics.map((line, i) => {
                          const active = i === activeLyricIdx;
                          return (
                            <button
                              key={`${line.time}-${i}`}
                              ref={active ? activeLyricRef : null}
                              type="button"
                              onClick={() => onSeek(line.time)}
                              className="block w-full text-start px-3 py-1.5 rounded-xl transition-all cursor-pointer text-wrap-full"
                              style={{
                                color: active
                                  ? 'var(--accent)'
                                  : 'var(--ink-secondary)',
                                backgroundColor: active
                                  ? 'var(--accent-tint)'
                                  : 'transparent',
                                fontWeight: active ? 700 : 500,
                                fontSize: active ? '16px' : '14px',
                              }}
                            >
                              {line.text}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
