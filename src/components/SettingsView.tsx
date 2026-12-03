import { useEffect, useRef, useState, memo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { createPortal } from 'react-dom';
import {
  Languages,
  Filter,
  Tag,
  ImagePlus,
  Check,
  Plus,
  FolderSearch,
  Disc3,
  AudioLines,
  Info,
  Upload,
  Palette,
  Sun,
  Moon,
  Monitor,
  Sliders,
  Sparkles,
  Gauge,
  LifeBuoy,
  Copy,
  Mail,
  ChevronRight,
  ChevronDown,
  Headphones,
  Layers,
} from 'lucide-react';
import {
  AccentPalette,
  AppearanceMode,
  AppSettings,
  AuraIntensity,
  EqState,
  LanguagePreference,
  NowPlayingMode,
  PerformanceMode,
  PerformanceProfile,
  ShortClipThreshold,
  SpatialSoundPreset,
  Track,
  VinylRpm,
  VisualizerStyle,
} from '../types/music';
import {
  AUDIO_OUTPUTS,
  BOUNCY_SPRING,
  POPUP_SPRING,
  STUDIO_32_PALETTES,
  resolveLanguage,
  triggerHaptic,
} from '../data/catalog';
import { Translations } from '../utils/i18n';
import { formatCacheSize } from '../utils/localScanner';
import { CHANGELOG, APP_VERSION, APP_VERSION_CODE, toPersianDigits } from '../data/changelog';
import { CoverArt } from './CoverArt';
import { AudioVisualizerCanvas } from './AudioVisualizerCanvas';
import { BubbleBackButton } from './BubbleBackButton';

interface SettingsViewProps {
  settings: AppSettings;
  allTracks: Track[];
  albumsCount: number;
  hiddenTracksCount: number;
  coverCacheBytes: number;
  isScanning: boolean;
  isPlaying: boolean;
  accentPalette: AccentPalette;
  eqState: EqState;
  outputId: string;
  performance: PerformanceProfile;
  t: Translations;
  onBack: () => void;
  onOpenEqualizer: () => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onUpdateTrackMeta: (
    trackId: string,
    updates: {
      title: string;
      artist: string;
      albumTitle: string;
      coverUrl?: string;
      coverBytes?: number;
    }
  ) => void;
  onClearCoverCache: () => void;
  onScanDeviceMusic: () => void;
  onTriggerUploadFiles: () => void;
  onShowNotice: (msg: string) => void;
}

const PRESET_FOLDERS = [
  'WhatsApp Audio',
  'Telegram',
  'Voice Recorder',
  'Call Recordings',
];

function StudioToggle({
  checked,
  onChange,
  label,
  testId,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  testId?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-testid={testId}
      onClick={() => onChange(!checked)}
      dir="ltr"
      className="w-12 h-7 rounded-full p-0.5 transition-colors flex items-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      style={{
        backgroundColor: checked ? 'var(--accent)' : 'var(--border-subtle)',
      }}
    >
      <motion.span
        animate={{ x: checked ? 20 : 0 }}
        transition={BOUNCY_SPRING}
        className="w-6 h-6 rounded-full bg-white shadow-sm block"
      />
    </button>
  );
}

function SettingsViewInner({
  settings,
  allTracks,
  albumsCount,
  hiddenTracksCount,
  coverCacheBytes,
  isScanning,
  isPlaying,
  accentPalette,
  eqState,
  outputId,
  performance,
  t,
  onBack,
  onOpenEqualizer,
  onUpdateSettings,
  onUpdateTrackMeta,
  onClearCoverCache,
  onScanDeviceMusic,
  onTriggerUploadFiles,
  onShowNotice,
}: SettingsViewProps) {
  const [selectedTrackId, setSelectedTrackId] = useState<string>(
    allTracks[0]?.id || ''
  );
  const [draftTitle, setDraftTitle] = useState('');
  const [draftArtist, setDraftArtist] = useState('');
  const [draftAlbum, setDraftAlbum] = useState('');
  const [draftCoverUrl, setDraftCoverUrl] = useState<string | undefined>(
    undefined
  );
  const [draftCoverBytes, setDraftCoverBytes] = useState<number | undefined>(
    undefined
  );
  const [customFolderInput, setCustomFolderInput] = useState('');
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [showLibraryTools, setShowLibraryTools] = useState(false);
  const [showWhatsNew, setShowWhatsNew] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);

  const coverFileRef = useRef<HTMLInputElement>(null);

  const activeEditTrack =
    allTracks.find((tr) => tr.id === selectedTrackId) || allTracks[0] || null;

  useEffect(() => {
    if (activeEditTrack) {
      setSelectedTrackId(activeEditTrack.id);
      setDraftTitle(activeEditTrack.title);
      setDraftArtist(activeEditTrack.artist);
      setDraftAlbum(activeEditTrack.albumTitle);
      setDraftCoverUrl(undefined);
      setDraftCoverBytes(undefined);
    }
  }, [activeEditTrack?.id]);

  const currentOutput =
    AUDIO_OUTPUTS.find((o) => o.id === outputId) || AUDIO_OUTPUTS[0];

  const activeSwatch =
    STUDIO_32_PALETTES.find(
      (s) => s.hex.toLowerCase() === settings.fixedThemeHex.toLowerCase()
    ) || STUDIO_32_PALETTES[0];

  const allFolderChips = Array.from(
    new Set([...PRESET_FOLDERS, ...settings.excludedFolders])
  );

  const toggleExcludedFolder = (folder: string) => {
    triggerHaptic(settings.hapticFeedback, 8);
    const exists = settings.excludedFolders.includes(folder);
    const next = exists
      ? settings.excludedFolders.filter((f) => f !== folder)
      : [...settings.excludedFolders, folder];
    onUpdateSettings({ excludedFolders: next });
  };

  const handleAddCustomFolder = () => {
    const trimmed = customFolderInput.trim();
    if (!trimmed) return;
    if (!settings.excludedFolders.includes(trimmed)) {
      onUpdateSettings({
        excludedFolders: [...settings.excludedFolders, trimmed],
      });
    }
    setCustomFolderInput('');
  };

  const handlePickCustomCover = (file: File) => {
    const url = URL.createObjectURL(file);
    setDraftCoverUrl(url);
    setDraftCoverBytes(file.size);
  };

  const handleSaveTagEdit = () => {
    if (!activeEditTrack) return;
    triggerHaptic(settings.hapticFeedback, 10);
    onUpdateTrackMeta(activeEditTrack.id, {
      title: draftTitle.trim() || activeEditTrack.title,
      artist: draftArtist.trim() || activeEditTrack.artist,
      albumTitle: draftAlbum.trim() || activeEditTrack.albumTitle,
      ...(draftCoverUrl
        ? { coverUrl: draftCoverUrl, coverBytes: draftCoverBytes }
        : {}),
    });
    setDraftCoverUrl(undefined);
    setDraftCoverBytes(undefined);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2000);
  };

  const isFa = settings.language === 'fa';

  const handleCopyDiagnostics = async () => {
    const report = [
      `Sillon ${APP_VERSION} (build ${APP_VERSION_CODE})`,
      `Language: ${settings.language} (${settings.languagePreference})`,
      `Appearance: ${settings.appearanceMode} / ${settings.colorThemeSource}`,
      `Player Mode: ${settings.nowPlayingMode} · Seekbar: ${settings.seekbarStyle}`,
      `Performance: ${settings.performanceMode} (${performance.tier}, ${performance.targetFps}fps, RAM: ${performance.detectedRamGb ?? 'n/a'}GB)`,
      `Library: ${allTracks.length} tracks, ${albumsCount} albums`,
      `Spatial Sound: ${settings.spatialSoundEnabled ? settings.spatialSoundPreset : 'off'}`,
      `Visualizer: ${settings.visualizerStyle}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(report);
      onShowNotice(t.diagnosticsCopiedNotice);
    } catch {
      onShowNotice(t.diagnosticsCopiedNotice);
    }
  };

  const appearanceOptions: {
    id: AppearanceMode;
    label: string;
    icon: typeof Monitor;
  }[] = [
    { id: 'system', label: t.themeSystem, icon: Monitor },
    { id: 'dark', label: t.themeDark, icon: Moon },
    { id: 'light', label: t.themeLight, icon: Sun },
  ];

  const langOptions: { id: LanguagePreference; label: string }[] = [
    { id: 'system', label: t.languageSystem },
    { id: 'en', label: 'English' },
    { id: 'fa', label: 'فارسی' },
  ];

  const auraOptions: { id: AuraIntensity; label: string }[] = [
    { id: 'full', label: t.auraFull },
    { id: 'subtle', label: t.auraSubtle },
    { id: 'minimal', label: t.auraMinimal },
  ];

  const modeOptions: {
    id: NowPlayingMode;
    label: string;
    icon: typeof Layers;
  }[] = [
    { id: 'glass-cover', label: t.modeGlassCover, icon: Layers },
    { id: 'turntable', label: t.modeTurntable, icon: Disc3 },
    { id: 'animated-glass', label: t.modeAnimatedGlass, icon: Sparkles },
  ];

  const visualizerOptions: { id: VisualizerStyle; label: string }[] = [
    { id: 'spectrum-bars', label: t.vizSpectrumBars },
    { id: 'classic-waveform', label: t.vizClassicWaveform },
    { id: 'mirrored-spectrum', label: t.vizMirroredSpectrum },
    { id: 'silk-wave', label: t.vizSilkWave },
    { id: 'led-matrix', label: t.vizLedMatrix },
  ];

  const spatialPresets: { id: SpatialSoundPreset; label: string }[] = [
    { id: 'soft-natural', label: t.spatialPresetSoft },
    { id: 'studio-warmth', label: t.spatialPresetWarmth },
    { id: 'spatial-3d', label: t.spatialPreset3d },
    { id: 'off', label: t.spatialPresetOff },
  ];

  const rpmOptions: { val: VinylRpm; label: string }[] = [
    { val: 24, label: '24 RPM' },
    { val: 33, label: '33⅓ RPM' },
    { val: 45, label: '45 RPM' },
  ];

  const clipOptions: { val: ShortClipThreshold; label: string }[] = [
    { val: 0, label: t.filterOff },
    { val: 5, label: t.under5s },
    { val: 15, label: t.under15s },
    { val: 30, label: t.under30s },
  ];

  const performanceOptions: { id: PerformanceMode; label: string }[] = [
    { id: 'auto', label: t.perfAuto },
    { id: 'max', label: t.perfMax },
    { id: 'lite', label: t.perfLite },
  ];

  return (
    <div
      className="space-y-7 pb-12 max-w-3xl mx-auto"
      data-testid="settings-view"
    >
      {/* Header with Universal Bubble Back Button */}
      <header className="pt-2 flex items-center gap-3.5">
        <BubbleBackButton
          onClick={onBack}
          ariaLabel={t.backBtn}
          hapticEnabled={settings.hapticFeedback}
          testId="settings-back-btn"
        />
        <div className="min-w-0">
          <p
            className="text-xs font-medium tracking-wide"
            style={{ color: 'var(--ink-muted)' }}
          >
            {t.settingsEyebrow}
          </p>
          <h1
            className="font-serif text-[28px] sm:text-[36px] leading-[1.12] font-semibold tracking-[-0.02em] mt-0.5"
            style={{ color: 'var(--ink)' }}
          >
            {t.settingsTitle}
          </h1>
        </div>
      </header>

      {/* =================================================================== */}
      {/* SECTION 1: Appearance & Theme (ظاهر و نمایش)                        */}
      {/* =================================================================== */}
      <section
        aria-labelledby="settings-sec-1"
        data-testid="settings-section-1"
        className="space-y-2.5"
      >
        <div className="flex items-center gap-2 px-1">
          <Palette className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          <h2
            id="settings-sec-1"
            className="text-xs font-semibold tracking-wide"
            style={{ color: 'var(--ink-secondary)' }}
          >
            {t.settingsSec1Title}
          </h2>
        </div>

        <div
          className="vinyl-card divide-y overflow-hidden"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {/* 1A. Theme Mode: System / Dark / Light */}
          <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span
              className="text-sm font-semibold"
              style={{ color: 'var(--ink)' }}
            >
              {t.themeModeLabel}
            </span>

            <div
              role="radiogroup"
              aria-label={t.themeModeLabel}
              className="inline-flex items-center p-1 rounded-full self-start sm:self-auto"
              style={{
                backgroundColor: 'var(--surface-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {appearanceOptions.map((opt) => {
                const Icon = opt.icon;
                const active = settings.appearanceMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`appearance-btn-${opt.id}`}
                    onClick={() => {
                      triggerHaptic(settings.hapticFeedback, 8);
                      onUpdateSettings({ appearanceMode: opt.id });
                    }}
                    className="relative min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                    style={{
                      color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="settings-appearance-pill"
                        transition={BOUNCY_SPRING}
                        className="absolute inset-0 rounded-full accent-transition"
                        style={{ backgroundColor: 'var(--accent)' }}
                      />
                    )}
                    <Icon className="w-3.5 h-3.5 relative z-10 shrink-0" />
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1B. Color Theme: Cover Art (3-dot preview) vs 32 Studio Palettes Grid */}
          <div
            className="p-4 sm:p-5 space-y-3.5"
            style={{ borderTopColor: 'var(--border-subtle)' }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="text-sm font-semibold"
                    style={{ color: 'var(--ink)' }}
                  >
                    {t.colorThemeSection}
                  </span>
                  <span
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor: 'var(--accent-tint)',
                      color: 'var(--accent)',
                    }}
                  >
                    {settings.colorThemeSource === 'fixed'
                      ? settings.language === 'fa'
                        ? activeSwatch.nameFa
                        : activeSwatch.nameEn
                      : t.palettesCountLabel}
                  </span>
                </div>
                <span
                  className="block text-xs mt-0.5"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {t.extractedPaletteHint}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label={t.colorThemeSection}
                className="inline-flex items-center p-1 rounded-full self-start sm:self-auto"
                style={{
                  backgroundColor: 'var(--surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={settings.colorThemeSource === 'cover'}
                  data-testid="color-source-cover"
                  onClick={() => {
                    triggerHaptic(settings.hapticFeedback, 8);
                    onUpdateSettings({ colorThemeSource: 'cover' });
                  }}
                  className="relative min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
                  style={{
                    color:
                      settings.colorThemeSource === 'cover'
                        ? '#FFFFFF'
                        : 'var(--ink-secondary)',
                  }}
                >
                  {settings.colorThemeSource === 'cover' && (
                    <motion.span
                      layoutId="settings-color-source-pill"
                      transition={BOUNCY_SPRING}
                      className="absolute inset-0 rounded-full accent-transition"
                      style={{ backgroundColor: 'var(--accent)' }}
                    />
                  )}
                  <span className="relative z-10">{t.colorSourceCover}</span>
                  <span
                    className="relative z-10 inline-flex items-center -space-x-1"
                    data-testid="extracted-palette-dots"
                    aria-hidden="true"
                  >
                    {accentPalette.extractedDots.map((dotHex, i) => (
                      <span
                        key={i}
                        className="w-3 h-3 rounded-full ring-1 ring-white/80"
                        style={{ backgroundColor: dotHex }}
                      />
                    ))}
                  </span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={settings.colorThemeSource === 'fixed'}
                  data-testid="color-source-fixed"
                  onClick={() => {
                    triggerHaptic(settings.hapticFeedback, 8);
                    onUpdateSettings({ colorThemeSource: 'fixed' });
                  }}
                  className="relative min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                  style={{
                    color:
                      settings.colorThemeSource === 'fixed'
                        ? '#FFFFFF'
                        : 'var(--ink-secondary)',
                  }}
                >
                  {settings.colorThemeSource === 'fixed' && (
                    <motion.span
                      layoutId="settings-color-source-pill"
                      transition={BOUNCY_SPRING}
                      className="absolute inset-0 rounded-full accent-transition"
                      style={{ backgroundColor: 'var(--accent)' }}
                    />
                  )}
                  <span className="relative z-10">{t.colorSourceFixed}</span>
                </button>
              </div>
            </div>

            {/* Clean Scrollable 32-Palette Curated Studio Swatch Grid */}
            <div
              data-testid="studio-32-palette-grid"
              className="grid grid-cols-8 gap-2 p-2.5 rounded-2xl max-h-[168px] overflow-y-auto no-scrollbar"
              style={{
                backgroundColor: 'var(--surface-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {STUDIO_32_PALETTES.map((swatch) => {
                const isSelected =
                  settings.colorThemeSource === 'fixed' &&
                  settings.fixedThemeHex.toLowerCase() ===
                    swatch.hex.toLowerCase();
                const label =
                  settings.language === 'fa' ? swatch.nameFa : swatch.nameEn;
                return (
                  <motion.button
                    key={swatch.id}
                    type="button"
                    whileTap={{ scale: 0.86 }}
                    transition={BOUNCY_SPRING}
                    data-testid={`palette-swatch-${swatch.id}`}
                    onClick={() => {
                      triggerHaptic(settings.hapticFeedback, 8);
                      onUpdateSettings({
                        colorThemeSource: 'fixed',
                        fixedThemeHex: swatch.hex,
                      });
                    }}
                    aria-label={label}
                    title={label}
                    className="w-full aspect-square rounded-full flex items-center justify-center cursor-pointer transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    style={{
                      backgroundColor: swatch.hex,
                      boxShadow: isSelected
                        ? `0 0 0 2px var(--surface-elevated), 0 0 0 4px ${swatch.hex}`
                        : 'inset 0 1px 2px rgba(255,255,255,0.22)',
                    }}
                  >
                    {isSelected && (
                      <Check
                        className="w-3.5 h-3.5 text-white drop-shadow-sm"
                        strokeWidth={2.75}
                      />
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* 1C. Language Switcher: System / English / فارسی */}
          <div
            className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ borderTopColor: 'var(--border-subtle)' }}
          >
            <div>
              <span
                className="flex items-center gap-1.5 text-sm font-semibold"
                style={{ color: 'var(--ink)' }}
              >
                <Languages
                  className="w-4 h-4"
                  style={{ color: 'var(--accent)' }}
                />
                {t.languageLabel}
              </span>
              <span
                className="block text-xs mt-0.5"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {t.languageHint}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label={t.languageLabel}
              className="inline-flex items-center p-1 rounded-full self-start sm:self-auto"
              style={{
                backgroundColor: 'var(--surface-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {langOptions.map((opt) => {
                const active = settings.languagePreference === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`lang-btn-${opt.id}`}
                    onClick={() => {
                      triggerHaptic(settings.hapticFeedback, 8);
                      onUpdateSettings({
                        languagePreference: opt.id,
                        language: resolveLanguage(opt.id),
                        languageManuallySet: opt.id !== 'system',
                      });
                    }}
                    className="relative min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                    style={{
                      color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="settings-lang-pill"
                        transition={BOUNCY_SPRING}
                        className="absolute inset-0 rounded-full accent-transition"
                        style={{ backgroundColor: 'var(--accent)' }}
                      />
                    )}
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1D. Screen Motion & Aura Intensity */}
          <div
            className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ borderTopColor: 'var(--border-subtle)' }}
          >
            <div>
              <span
                className="block text-sm font-semibold"
                style={{ color: 'var(--ink)' }}
              >
                {t.auraIntensityLabel}
              </span>
              <span
                className="block text-xs mt-0.5"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {t.auraIntensityHint}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label={t.auraIntensityLabel}
              className="inline-flex items-center p-1 rounded-full self-start sm:self-auto"
              style={{
                backgroundColor: 'var(--surface-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {auraOptions.map((opt) => {
                const active = settings.auraIntensity === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`aura-btn-${opt.id}`}
                    onClick={() => {
                      triggerHaptic(settings.hapticFeedback, 8);
                      onUpdateSettings({ auraIntensity: opt.id });
                    }}
                    className="relative min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                    style={{
                      color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="settings-aura-pill"
                        transition={BOUNCY_SPRING}
                        className="absolute inset-0 rounded-full accent-transition"
                        style={{ backgroundColor: 'var(--accent)' }}
                      />
                    )}
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1E. Default Now Playing View (3 Modes) */}
          <div
            className="p-4 sm:p-5 space-y-2.5"
            style={{ borderTopColor: 'var(--border-subtle)' }}
          >
            <div>
              <span
                className="block text-sm font-semibold"
                style={{ color: 'var(--ink)' }}
              >
                {t.nowPlayingDefaultLabel}
              </span>
              <span
                className="block text-xs mt-0.5"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {t.nowPlayingDefaultHint}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label={t.nowPlayingDefaultLabel}
              className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl"
              style={{
                backgroundColor: 'var(--surface-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {modeOptions.map((opt) => {
                const Icon = opt.icon;
                const active = settings.nowPlayingMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`default-mode-${opt.id}`}
                    onClick={() => {
                      triggerHaptic(settings.hapticFeedback, 8);
                      onUpdateSettings({ nowPlayingMode: opt.id });
                    }}
                    className="relative min-h-[38px] px-2 py-1.5 rounded-xl text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    style={{
                      color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="settings-centerpiece-pill"
                        transition={BOUNCY_SPRING}
                        className="absolute inset-0 rounded-xl accent-transition"
                        style={{ backgroundColor: 'var(--accent)' }}
                      />
                    )}
                    <Icon className="w-3.5 h-3.5 relative z-10 shrink-0" />
                    <span className="relative z-10 truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 2: Audio & Visualizers (صدا و نمایشگر)                      */}
      {/* =================================================================== */}
      <section
        aria-labelledby="settings-sec-2"
        data-testid="settings-section-2"
        className="space-y-2.5"
      >
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <AudioLines
              className="w-4 h-4"
              style={{ color: 'var(--accent)' }}
            />
            <h2
              id="settings-sec-2"
              className="text-xs font-semibold tracking-wide"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {t.settingsSec2Title}
            </h2>
          </div>

          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
            style={{
              backgroundColor: 'var(--surface-elevated)',
              color: 'var(--ink-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <Headphones className="w-3 h-3" style={{ color: 'var(--accent)' }} />
            {currentOutput.name}
          </span>
        </div>

        <div
          className="vinyl-card divide-y overflow-hidden"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {/* 2A. Live Canvas Visualizer Preview + 5 Styles */}
          <div className="p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <span
                className="text-sm font-semibold"
                style={{ color: 'var(--ink)' }}
              >
                {t.visualizerSection}
              </span>
              <span
                className="text-[11px] font-medium"
                style={{ color: 'var(--ink-muted)' }}
              >
                {t.visualizerLivePreview}
              </span>
            </div>

            <div
              className="rounded-[20px] px-3.5 py-3 overflow-hidden"
              data-testid="visualizer-preview-box"
              style={{
                backgroundColor: accentPalette.isDark
                  ? 'rgba(0,0,0,0.36)'
                  : 'rgba(var(--accent-rgb), 0.08)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <AudioVisualizerCanvas
                style={settings.visualizerStyle}
                palette={accentPalette}
                isPlaying={isPlaying}
                performance={performance}
                previewDemo
                height={80}
              />
            </div>

            <div
              role="radiogroup"
              aria-label={t.visualizerSection}
              className="flex flex-wrap gap-1.5"
            >
              {visualizerOptions.map((opt) => {
                const active = settings.visualizerStyle === opt.id;
                return (
                  <motion.button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    whileTap={{ scale: 0.93 }}
                    transition={BOUNCY_SPRING}
                    data-testid={`visualizer-style-${opt.id}`}
                    onClick={() => {
                      triggerHaptic(settings.hapticFeedback, 8);
                      onUpdateSettings({ visualizerStyle: opt.id });
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: active
                        ? 'var(--accent)'
                        : 'var(--surface-elevated)',
                      color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                      border: active
                        ? '1px solid transparent'
                        : '1px solid var(--border-subtle)',
                    }}
                  >
                    {opt.label}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* 2B. 3D Spatial Sound Presets + Full-Screen Equalizer Launch */}
          <div
            className="p-4 sm:p-5 space-y-3.5"
            style={{ borderTopColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <span
                  className="block text-sm font-semibold"
                  style={{ color: 'var(--ink)' }}
                >
                  {t.spatialMasterLabel}
                </span>
                <span
                  className="block text-xs mt-0.5"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {t.spatialMasterHint}
                </span>
              </div>

              <StudioToggle
                checked={settings.spatialSoundEnabled}
                label={t.spatialMasterLabel}
                testId="spatial-sound-toggle"
                onChange={(next) => {
                  triggerHaptic(settings.hapticFeedback, 8);
                  onUpdateSettings({ spatialSoundEnabled: next });
                }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {spatialPresets.map((preset) => {
                const active =
                  settings.spatialSoundEnabled &&
                  settings.spatialSoundPreset === preset.id;
                return (
                  <motion.button
                    key={preset.id}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    transition={BOUNCY_SPRING}
                    onClick={() => {
                      triggerHaptic(settings.hapticFeedback, 8);
                      const enable = preset.id !== 'off';
                      onUpdateSettings({
                        spatialSoundEnabled: enable,
                        spatialSoundPreset: preset.id,
                      });
                    }}
                    className="min-h-[40px] px-3 py-2 rounded-2xl text-xs font-semibold text-center cursor-pointer transition-colors"
                    style={{
                      backgroundColor: active
                        ? 'var(--accent)'
                        : 'var(--surface-elevated)',
                      color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                      border: active
                        ? '1px solid transparent'
                        : '1px solid var(--border-subtle)',
                    }}
                  >
                    {preset.label}
                  </motion.button>
                );
              })}
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={BOUNCY_SPRING}
              onClick={() => {
                triggerHaptic(settings.hapticFeedback, 8);
                onOpenEqualizer();
              }}
              data-testid="settings-open-eq-btn"
              className="w-full min-h-[54px] px-4 py-3 rounded-2xl flex items-center justify-between gap-3 cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--surface-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--ink)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-white shadow-sm accent-transition"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  <Sliders className="w-4 h-4" />
                </span>
                <div className="min-w-0 text-start">
                  <span
                    className="block text-sm font-semibold truncate"
                    style={{ color: 'var(--ink)' }}
                  >
                    {t.openEqualizerBtn}
                  </span>
                  <span
                    className="block text-xs mt-0.5 truncate"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    {eqState.enabled
                      ? `${t.eqPresets[eqState.preset]} · 5-Band EQ`
                      : t.filterOff}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold"
                  style={{
                    backgroundColor: eqState.enabled
                      ? 'var(--accent)'
                      : 'var(--surface)',
                    color: eqState.enabled ? '#FFFFFF' : 'var(--ink-muted)',
                    border: eqState.enabled
                      ? '1px solid transparent'
                      : '1px solid var(--border-subtle)',
                  }}
                >
                  {t.eqPresets[eqState.preset]}
                </span>
                <ChevronRight
                  className="w-4 h-4 rtl:rotate-180"
                  style={{ color: 'var(--ink-muted)' }}
                />
              </div>
            </motion.button>
          </div>

          {/* 2C. Playback Toggles: Smooth Volume Fade, Auto-Play Next, Gapless */}
          <div
            className="p-4 sm:p-5 flex items-center justify-between gap-3"
            style={{ borderTopColor: 'var(--border-subtle)' }}
          >
            <div>
              <span
                className="block text-sm font-semibold"
                style={{ color: 'var(--ink)' }}
              >
                {t.smoothFadeLabel}
              </span>
              <span
                className="block text-xs mt-0.5"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {t.smoothFadeHint}
              </span>
            </div>
            <StudioToggle
              checked={settings.smoothVolumeFade}
              label={t.smoothFadeLabel}
              onChange={(next) => onUpdateSettings({ smoothVolumeFade: next })}
            />
          </div>

          <div
            className="p-4 sm:p-5 flex items-center justify-between gap-3"
            style={{ borderTopColor: 'var(--border-subtle)' }}
          >
            <div>
              <span
                className="block text-sm font-semibold"
                style={{ color: 'var(--ink)' }}
              >
                {t.autoPlayNextLabel}
              </span>
              <span
                className="block text-xs mt-0.5"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {t.autoPlayNextHint}
              </span>
            </div>
            <StudioToggle
              checked={settings.autoPlayNext}
              label={t.autoPlayNextLabel}
              onChange={(next) => onUpdateSettings({ autoPlayNext: next })}
            />
          </div>

          <div
            className="p-4 sm:p-5 flex items-center justify-between gap-3"
            style={{ borderTopColor: 'var(--border-subtle)' }}
          >
            <div>
              <span
                className="block text-sm font-semibold"
                style={{ color: 'var(--ink)' }}
              >
                {t.gaplessLabel}
              </span>
              <span
                className="block text-xs mt-0.5"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {t.gaplessHint}
              </span>
            </div>
            <StudioToggle
              checked={settings.gaplessPlayback}
              label={t.gaplessLabel}
              onChange={(next) => onUpdateSettings({ gaplessPlayback: next })}
            />
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 3: Turntable & Library (گرامافون و کتابخانه)                 */}
      {/* =================================================================== */}
      <section
        aria-labelledby="settings-sec-3"
        data-testid="settings-section-3"
        className="space-y-2.5"
      >
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Disc3 className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <h2
              id="settings-sec-3"
              className="text-xs font-semibold tracking-wide"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {t.settingsSec3Title}
            </h2>
          </div>
          {hiddenTracksCount > 0 && (
            <span
              className="text-xs font-medium tabular-nums"
              style={{ color: 'var(--ink-muted)' }}
            >
              {hiddenTracksCount} {t.hiddenTracksNotice}
            </span>
          )}
        </div>

        <div
          className="vinyl-card divide-y overflow-hidden"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {/* 3A. Offline Library Counter + Rescan / Import */}
          <div className="p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span
                  className="block text-sm font-semibold"
                  style={{ color: 'var(--ink)' }}
                >
                  {t.offlineLibraryLabel}
                </span>
                <span
                  data-testid="settings-library-counter"
                  className="block text-xs mt-0.5 tabular-nums font-medium"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {allTracks.length} {t.tracksUnit} · {albumsCount}{' '}
                  {t.albumsUnit}
                </span>
              </div>
              <span
                className="px-3 py-1 rounded-full text-xs font-semibold tabular-nums"
                style={{
                  backgroundColor: 'var(--surface-elevated)',
                  color: 'var(--accent)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {allTracks.length}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                transition={BOUNCY_SPRING}
                onClick={onScanDeviceMusic}
                disabled={isScanning}
                data-testid="settings-rescan-btn"
                className="min-h-[42px] px-4 py-2.5 rounded-full text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm accent-transition disabled:opacity-65"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <FolderSearch className="w-4 h-4 shrink-0" />
                <span>
                  {isScanning ? t.scanningDevice : t.rescanDeviceAudio}
                </span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                transition={BOUNCY_SPRING}
                onClick={onTriggerUploadFiles}
                data-testid="settings-import-files-btn"
                className="min-h-[42px] px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer accent-transition"
                style={{
                  backgroundColor: 'var(--surface-elevated)',
                  color: 'var(--ink)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <Upload
                  className="w-4 h-4 shrink-0"
                  style={{ color: 'var(--accent)' }}
                />
                <span>{t.importFiles}</span>
              </motion.button>
            </div>
          </div>

          {/* 3B. Platter Speed (24 / 33⅓ / 45 RPM) */}
          <div
            className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ borderTopColor: 'var(--border-subtle)' }}
          >
            <span
              className="text-sm font-semibold"
              style={{ color: 'var(--ink)' }}
            >
              {t.platterSpeedLabel}
            </span>

            <div
              role="radiogroup"
              aria-label={t.platterSpeedLabel}
              dir="ltr"
              className="inline-flex items-center p-1 rounded-full self-start sm:self-auto"
              style={{
                backgroundColor: 'var(--surface-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {rpmOptions.map((opt) => {
                const active = settings.vinylRpm === opt.val;
                return (
                  <button
                    key={opt.val}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      triggerHaptic(settings.hapticFeedback, 8);
                      onUpdateSettings({ vinylRpm: opt.val });
                    }}
                    className="relative min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold tabular-nums whitespace-nowrap cursor-pointer transition-colors"
                    style={{
                      color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="settings-rpm-pill"
                        transition={BOUNCY_SPRING}
                        className="absolute inset-0 rounded-full accent-transition"
                        style={{ backgroundColor: 'var(--accent)' }}
                      />
                    )}
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3C. Tonearm Pause Behavior & Subtle Haptics */}
          <div
            className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ borderTopColor: 'var(--border-subtle)' }}
          >
            <span
              className="text-sm font-semibold"
              style={{ color: 'var(--ink)' }}
            >
              {t.tonearmPauseLabel}
            </span>

            <div
              role="radiogroup"
              aria-label={t.tonearmPauseLabel}
              className="inline-flex items-center p-1 rounded-full self-start sm:self-auto"
              style={{
                backgroundColor: 'var(--surface-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {(
                [
                  { id: 'return' as const, label: t.tonearmReturn },
                  { id: 'lift' as const, label: t.tonearmLift },
                ] as const
              ).map((opt) => {
                const active = settings.tonearmPauseBehavior === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      triggerHaptic(settings.hapticFeedback, 8);
                      onUpdateSettings({ tonearmPauseBehavior: opt.id });
                    }}
                    className="relative min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                    style={{
                      color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="settings-tonearm-pill"
                        transition={BOUNCY_SPRING}
                        className="absolute inset-0 rounded-full accent-transition"
                        style={{ backgroundColor: 'var(--accent)' }}
                      />
                    )}
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="p-4 sm:p-5 flex items-center justify-between gap-3"
            style={{ borderTopColor: 'var(--border-subtle)' }}
          >
            <div>
              <span
                className="block text-sm font-semibold"
                style={{ color: 'var(--ink)' }}
              >
                {t.hapticsLabel}
              </span>
              <span
                className="block text-xs mt-0.5"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {t.hapticsHint}
              </span>
            </div>

            <StudioToggle
              checked={settings.hapticFeedback}
              label={t.hapticsLabel}
              onChange={(next) => {
                if (next) triggerHaptic(true, 10);
                onUpdateSettings({ hapticFeedback: next });
              }}
            />
          </div>

          {/* 3D. Ignore Short Clips Under (Off / 5s / 15s / 30s) & Hidden Folders */}
          <div
            className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ borderTopColor: 'var(--border-subtle)' }}
          >
            <div>
              <span
                className="flex items-center gap-1.5 text-sm font-semibold"
                style={{ color: 'var(--ink)' }}
              >
                <Filter
                  className="w-3.5 h-3.5"
                  style={{ color: 'var(--accent)' }}
                />
                {t.shortClipsLabel}
              </span>
              <span
                className="block text-xs mt-0.5"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {t.shortClipsHint}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label={t.shortClipsLabel}
              className="inline-flex items-center p-1 rounded-full self-start sm:self-auto"
              style={{
                backgroundColor: 'var(--surface-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {clipOptions.map((opt) => {
                const active = settings.minTrackDurationSec === opt.val;
                return (
                  <button
                    key={opt.val}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() =>
                      onUpdateSettings({ minTrackDurationSec: opt.val })
                    }
                    className="relative min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                    style={{
                      color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="settings-clip-pill"
                        transition={BOUNCY_SPRING}
                        className="absolute inset-0 rounded-full accent-transition"
                        style={{ backgroundColor: 'var(--accent)' }}
                      />
                    )}
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="p-4 sm:p-5 space-y-3"
            style={{ borderTopColor: 'var(--border-subtle)' }}
          >
            <div>
              <span
                className="block text-sm font-semibold"
                style={{ color: 'var(--ink)' }}
              >
                {t.hiddenFoldersLabel}
              </span>
              <span
                className="block text-xs mt-0.5"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {t.hiddenFoldersHint}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {allFolderChips.map((folder) => {
                const blocked = settings.excludedFolders.includes(folder);
                return (
                  <motion.button
                    key={folder}
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    transition={BOUNCY_SPRING}
                    aria-pressed={blocked}
                    onClick={() => toggleExcludedFolder(folder)}
                    className="min-h-[34px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    style={{
                      backgroundColor: blocked
                        ? 'var(--accent)'
                        : 'var(--surface-elevated)',
                      color: blocked ? '#FFFFFF' : 'var(--ink-secondary)',
                      border: blocked
                        ? '1px solid transparent'
                        : '1px solid var(--border-subtle)',
                    }}
                  >
                    {blocked && <Check className="w-3.5 h-3.5" />}
                    <span>{folder}</span>
                  </motion.button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <input
                type="text"
                value={customFolderInput}
                onChange={(e) => setCustomFolderInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddCustomFolder();
                }}
                placeholder={t.addFolderPlaceholder}
                className="flex-1 min-h-[40px] px-4 rounded-full text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                style={{
                  backgroundColor: 'var(--surface-elevated)',
                  color: 'var(--ink)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                transition={BOUNCY_SPRING}
                onClick={handleAddCustomFolder}
                className="min-h-[40px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--surface-elevated)',
                  color: 'var(--ink)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <Plus
                  className="w-3.5 h-3.5"
                  style={{ color: 'var(--accent)' }}
                />
                <span>{t.addFolderBtn}</span>
              </motion.button>
            </div>
          </div>

          {/* 3E. Collapsible Track Tag Editor & Cover Cache (cleanly tucked inside Library) */}
          <div style={{ borderTopColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => setShowLibraryTools((v) => !v)}
              aria-expanded={showLibraryTools}
              className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer text-start"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Tag
                  className="w-4 h-4 shrink-0"
                  style={{ color: 'var(--accent)' }}
                />
                <div className="min-w-0">
                  <span
                    className="block text-sm font-semibold leading-snug text-wrap-full"
                    style={{ color: 'var(--ink)' }}
                  >
                    {t.tagEditorSection}
                  </span>
                  <span
                    className="block text-xs mt-0.5 tabular-nums"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    {t.coverCacheLabel}: {formatCacheSize(coverCacheBytes)}
                  </span>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform ${
                  showLibraryTools ? 'rotate-180' : ''
                }`}
                style={{ color: 'var(--ink-muted)' }}
              />
            </button>

            <input
              ref={coverFileRef}
              type="file"
              accept="image/*"
              className="hidden"
              aria-label="Upload custom cover image"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  handlePickCustomCover(file);
                  e.target.value = '';
                }
              }}
            />

            {showLibraryTools && (
              <div className="px-4 sm:px-5 pb-5 space-y-4">
                {!activeEditTrack ? (
                  <p
                    className="text-xs text-center py-2"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    {t.tagEditorEmpty}
                  </p>
                ) : (
                  <div className="space-y-3.5">
                    <select
                      id="tag-editor-track-select"
                      value={activeEditTrack.id}
                      onChange={(e) => setSelectedTrackId(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[var(--accent)] cursor-pointer"
                      style={{
                        backgroundColor: 'var(--surface-elevated)',
                        color: 'var(--ink)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      {allTracks.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.title} — {tr.artist}
                        </option>
                      ))}
                    </select>

                    <div className="flex flex-col sm:flex-row gap-3.5 items-start">
                      <div className="flex sm:flex-col items-center gap-2.5 shrink-0">
                        <CoverArt
                          src={draftCoverUrl ?? activeEditTrack.coverUrl}
                          alt={draftTitle || activeEditTrack.title}
                          fallbackGradient={activeEditTrack.fallbackGradient}
                          className="w-20 h-20 rounded-[18px] shadow-sm"
                        />
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.92 }}
                          transition={BOUNCY_SPRING}
                          onClick={() => coverFileRef.current?.click()}
                          className="min-h-[34px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          style={{
                            backgroundColor: 'var(--surface-elevated)',
                            color: 'var(--ink)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          <ImagePlus
                            className="w-3.5 h-3.5"
                            style={{ color: 'var(--accent)' }}
                          />
                          <span>{t.uploadCustomCover}</span>
                        </motion.button>
                      </div>

                      <div className="flex-1 w-full space-y-2">
                        <input
                          type="text"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          placeholder={t.fieldTitle}
                          className="w-full min-h-[38px] px-3.5 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                          style={{
                            backgroundColor: 'var(--surface-elevated)',
                            color: 'var(--ink)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={draftArtist}
                            onChange={(e) => setDraftArtist(e.target.value)}
                            placeholder={t.fieldArtist}
                            className="w-full min-h-[38px] px-3.5 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                            style={{
                              backgroundColor: 'var(--surface-elevated)',
                              color: 'var(--ink)',
                              border: '1px solid var(--border-subtle)',
                            }}
                          />
                          <input
                            type="text"
                            value={draftAlbum}
                            onChange={(e) => setDraftAlbum(e.target.value)}
                            placeholder={t.fieldAlbum}
                            className="w-full min-h-[38px] px-3.5 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                            style={{
                              backgroundColor: 'var(--surface-elevated)',
                              color: 'var(--ink)',
                              border: '1px solid var(--border-subtle)',
                            }}
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <button
                            type="button"
                            onClick={onClearCoverCache}
                            className="min-h-[36px] px-3.5 rounded-full text-xs font-semibold cursor-pointer"
                            style={{
                              backgroundColor: 'var(--surface-elevated)',
                              color: 'var(--ink-secondary)',
                              border: '1px solid var(--border-subtle)',
                            }}
                          >
                            {t.clearCacheBtn}
                          </button>

                          <div className="flex items-center gap-2">
                            {savedFeedback && (
                              <span
                                className="text-xs font-semibold"
                                style={{ color: 'var(--accent)' }}
                              >
                                {t.savedTagNotice}
                              </span>
                            )}
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.92 }}
                              transition={BOUNCY_SPRING}
                              onClick={handleSaveTagEdit}
                              className="min-h-[36px] px-4 rounded-full text-xs font-semibold text-white cursor-pointer"
                              style={{ backgroundColor: 'var(--accent)' }}
                            >
                              {t.saveTagChanges}
                            </motion.button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 4: Performance & Support (عملکرد و پشتیبانی)                */}
      {/* =================================================================== */}
      <section
        aria-labelledby="settings-sec-4"
        data-testid="settings-section-4"
        className="space-y-2.5"
      >
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <h2
              id="settings-sec-4"
              className="text-xs font-semibold tracking-wide"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {t.settingsSec4Title}
            </h2>
          </div>

          <span
            data-testid="performance-status-badge"
            className="text-[11px] font-semibold tabular-nums px-2.5 py-0.5 rounded-full"
            style={{
              backgroundColor: 'var(--surface-elevated)',
              color: 'var(--ink-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {performance.targetFps} FPS
            {performance.detectedRamGb !== null
              ? ` · ${performance.detectedRamGb} GB`
              : ''}
          </span>
        </div>

        <div
          className="vinyl-card divide-y overflow-hidden"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {/* 4A. Performance Mode: Auto / Maximum Quality / Lite Mode */}
          <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span
                className="block text-sm font-semibold"
                style={{ color: 'var(--ink)' }}
              >
                {t.performanceLabel}
              </span>
              <span
                className="block text-xs mt-0.5"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {t.performanceHint}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label={t.performanceLabel}
              className="inline-flex items-center p-1 rounded-full self-start sm:self-auto"
              style={{
                backgroundColor: 'var(--surface-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {performanceOptions.map((opt) => {
                const active = settings.performanceMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      triggerHaptic(settings.hapticFeedback, 8);
                      onUpdateSettings({ performanceMode: opt.id });
                    }}
                    className="relative min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                    style={{
                      color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="settings-perf-pill"
                        transition={BOUNCY_SPRING}
                        className="absolute inset-0 rounded-full accent-transition"
                        style={{ backgroundColor: 'var(--accent)' }}
                      />
                    )}
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4B. About Sillon & Support / Bug Report */}
          <div
            className="p-4 sm:p-5 space-y-4"
            style={{ borderTopColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <img
                src="/app-icon.svg"
                alt="Sillon app icon"
                data-testid="settings-app-icon"
                className="w-12 h-12 rounded-[14px] shrink-0 shadow-sm select-none"
              />

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="font-serif text-lg font-semibold"
                    style={{ color: 'var(--ink)' }}
                  >
                    {t.brandName}
                  </span>
                  <span
                    className="text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor: 'var(--surface-elevated)',
                      color: 'var(--ink-secondary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    {isFa ? `نسخه ${toPersianDigits(APP_VERSION)}` : `v${APP_VERSION}`}
                  </span>
                </div>
                <p
                  className="text-xs mt-0.5 leading-snug"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {t.aboutTagline}
                </p>
                <p
                  className="text-[11px] mt-1"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {t.developerLabel}: {t.developerValue}
                </p>
                <p
                  className="text-[11px] mt-0.5 tabular-nums"
                  style={{ color: 'var(--ink-muted)' }}
                  data-testid="app-version-line"
                >
                  {isFa
                    ? `نسخه‌ی برنامه: ${toPersianDigits(APP_VERSION)} (بیلد ${toPersianDigits(APP_VERSION_CODE)})`
                    : `App version: ${APP_VERSION} (build ${APP_VERSION_CODE})`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                transition={BOUNCY_SPRING}
                onClick={() => setShowSupportModal(true)}
                data-testid="report-bug-button"
                className="min-h-[40px] px-4 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer shadow-sm accent-transition"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <LifeBuoy className="w-3.5 h-3.5" />
                <span>{t.reportBugBtn}</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                transition={BOUNCY_SPRING}
                onClick={() => setShowWhatsNew(true)}
                data-testid="whats-new-button"
                className="min-h-[40px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--surface-elevated)',
                  color: 'var(--ink)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <Info
                  className="w-3.5 h-3.5"
                  style={{ color: 'var(--accent)' }}
                />
                <span>{t.whatsNewBtn}</span>
              </motion.button>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Support / Bug Report Modal */}
      {typeof document !== 'undefined' && createPortal(
<AnimatePresence>
        {showSupportModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              onClick={() => setShowSupportModal(false)}
              className="fixed inset-0 bg-black/45"
              aria-hidden="true"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t.supportModalTitle}
              data-testid="support-modal"
              initial={{ opacity: 0, y: 20, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{
                opacity: 0,
                y: 12,
                scale: 0.95,
                transition: { duration: 0.14 },
              }}
              transition={POPUP_SPRING}
              className="relative z-10 w-full max-w-md frosted-modal rounded-[28px] p-6 space-y-4"
            >
              <div className="flex items-center gap-3">
                <BubbleBackButton
                  onClick={() => setShowSupportModal(false)}
                  ariaLabel={t.backBtn}
                  size="sm"
                  hapticEnabled={settings.hapticFeedback}
                  testId="support-modal-back-btn"
                />
                <h3
                  className="font-serif text-xl font-semibold"
                  style={{ color: 'var(--ink)' }}
                >
                  {t.supportModalTitle}
                </h3>
              </div>

              <p
                className="text-sm leading-relaxed"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {t.supportModalBody}
              </p>

              <div
                className="rounded-2xl p-3 text-[11px] font-mono space-y-1"
                dir="ltr"
                style={{
                  backgroundColor: 'var(--surface)',
                  color: 'var(--ink-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div>Sillon v2.0 · {settings.appearanceMode}</div>
                <div>
                  Tracks: {allTracks.length} · Albums: {albumsCount}
                </div>
                <div>
                  Engine: {performance.tier} ({performance.targetFps}fps) ·{' '}
                  {settings.visualizerStyle}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  transition={BOUNCY_SPRING}
                  onClick={() => void handleCopyDiagnostics()}
                  className="min-h-[40px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--surface)',
                    color: 'var(--ink)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <Copy
                    className="w-3.5 h-3.5"
                    style={{ color: 'var(--accent)' }}
                  />
                  <span>{t.copyDiagnosticsBtn}</span>
                </motion.button>

                <a
                  href="mailto:support@sillon.studio?subject=Sillon%20v2.0%20Support%20%2F%20Bug%20Report"
                  className="min-h-[40px] px-4 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer accent-transition"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{t.sendEmailBtn}</span>
                </a>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
        document.body
      )}

      {/* What's New Spring Modal */}
      {typeof document !== 'undefined' && createPortal(
<AnimatePresence>
        {showWhatsNew && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              onClick={() => setShowWhatsNew(false)}
              className="fixed inset-0 bg-black/45"
              aria-hidden="true"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t.whatsNewTitle}
              data-testid="whats-new-modal"
              initial={{ opacity: 0, y: 24, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{
                opacity: 0,
                y: 14,
                scale: 0.94,
                transition: { duration: 0.14 },
              }}
              transition={POPUP_SPRING}
              className="relative z-10 w-full max-w-md frosted-modal rounded-[28px] p-6 space-y-4"
            >
              <div className="flex items-center gap-3">
                <BubbleBackButton
                  onClick={() => setShowWhatsNew(false)}
                  ariaLabel={t.backBtn}
                  size="sm"
                  hapticEnabled={settings.hapticFeedback}
                  testId="whats-new-back-btn"
                />
                <h3
                  className="font-serif text-xl font-semibold"
                  style={{ color: 'var(--ink)' }}
                >
                  {t.whatsNewTitle}
                </h3>
              </div>

              <div
                className="space-y-4 max-h-[58vh] overflow-y-auto pe-1 -me-1"
                data-testid="whats-new-history"
              >
                {CHANGELOG.map((entry, entryIdx) => (
                  <div key={entry.version} className="space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums"
                        style={
                          entryIdx === 0
                            ? { backgroundColor: 'var(--accent)', color: '#fff' }
                            : {
                                backgroundColor: 'var(--accent-soft)',
                                color: 'var(--accent)',
                              }
                        }
                      >
                        {isFa ? `نسخه ${toPersianDigits(entry.version)}` : `v${entry.version}`}
                      </span>
                      {entryIdx === 0 && (
                        <span
                          className="text-[11px] font-semibold"
                          style={{ color: 'var(--accent)' }}
                        >
                          {isFa ? 'نسخه‌ی فعلی شما' : 'Your current version'}
                        </span>
                      )}
                      <span
                        className="text-[11px] tabular-nums ms-auto"
                        style={{ color: 'var(--ink-muted)' }}
                      >
                        {isFa ? toPersianDigits(entry.date.replace(/-/g, '/')) : entry.date}
                      </span>
                    </div>
                    <ul className="space-y-2">
                      {(isFa ? entry.fa : entry.en).map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-sm leading-relaxed"
                          style={{ color: entryIdx === 0 ? 'var(--ink)' : 'var(--ink-secondary)' }}
                        >
                          <span
                            className="w-2 h-2 rounded-full mt-2 shrink-0"
                            style={{
                              backgroundColor: 'var(--accent)',
                              opacity: entryIdx === 0 ? 1 : 0.55,
                            }}
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-1">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  transition={BOUNCY_SPRING}
                  onClick={() => setShowWhatsNew(false)}
                  className="min-h-[42px] px-5 rounded-full text-xs font-semibold text-white cursor-pointer accent-transition"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  {t.closeBtn}
                </motion.button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
        document.body
      )}
    </div>
  );
}

export const SettingsView = memo(SettingsViewInner);
