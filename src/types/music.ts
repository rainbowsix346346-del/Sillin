export type TabId = 'home' | 'explore' | 'library' | 'search' | 'settings';

export type RepeatMode = 'off' | 'all' | 'one';

export type SearchFilter = 'all' | 'tracks' | 'albums' | 'artists';

export type ExploreMode = 'tracks' | 'albums';

export type ThemeIntensity = 'subtle' | 'vibrant' | 'monochrome';

export type AuraIntensity = 'full' | 'subtle' | 'minimal';

export type MotionIntensity = AuraIntensity;

export type AppearanceMode = 'system' | 'dark' | 'light';

export type ColorThemeSource = 'cover' | 'fixed';

export type VinylRpm = 24 | 33 | 45;

export type TonearmPauseBehavior = 'return' | 'lift';

export type AnimationPhysicsMode = 'standard' | 'bouncy';

export type SeekbarStyle =
  | 'wavy-sine'
  | 'equalizer-bars'
  | 'dotted-pulse'
  | 'segmented-pills'
  | 'double-helix'
  | 'liquid-sheen'
  | 'heartbeat-ecg'
  | 'classic-line';

export type VisualizerStyle =
  | 'spectrum-bars'
  | 'classic-waveform'
  | 'mirrored-spectrum'
  | 'silk-wave'
  | 'led-matrix';

export type SpatialSoundPreset =
  | 'soft-natural'
  | 'studio-warmth'
  | 'spatial-3d'
  | 'off';

export type PerformanceMode = 'auto' | 'max' | 'lite';

export type NowPlayingMode = 'glass-cover' | 'turntable' | 'animated-glass';

export type AppLanguage = 'en' | 'fa';

export type LanguagePreference = 'system' | AppLanguage;

export type ShortClipThreshold = 0 | 5 | 15 | 30 | 60;

export interface StudioPaletteSwatch {
  id: string;
  nameEn: string;
  nameFa: string;
  hex: string;
  secondaryHex?: string;
}

export interface AppSettings {
  languagePreference: LanguagePreference;
  language: AppLanguage;
  languageManuallySet: boolean;
  appearanceMode: AppearanceMode;
  colorThemeSource: ColorThemeSource;
  fixedThemeHex: string;
  nowPlayingMode: NowPlayingMode;
  seekbarStyle: SeekbarStyle;
  auraIntensity: AuraIntensity;
  minTrackDurationSec: ShortClipThreshold;
  excludedFolders: string[];
  themeIntensity: ThemeIntensity;
  vinylRpm: VinylRpm;
  tonearmPauseBehavior: TonearmPauseBehavior;
  hapticFeedback: boolean;
  scratchSensitivity: number;
  animationPhysics: AnimationPhysicsMode;
  crossfadeSeconds: number;
  visualizerStyle: VisualizerStyle;
  spatialSoundEnabled: boolean;
  spatialSoundPreset: SpatialSoundPreset;
  smoothVolumeFade: boolean;
  autoPlayNext: boolean;
  gaplessPlayback: boolean;
  performanceMode: PerformanceMode;
}

export type UtilitySheetTab =
  | null
  | 'style'
  | 'audio-eq'
  | 'timer-output'
  | 'queue'
  | 'lyrics';

export type LibraryCategoryId =
  | 'albums'
  | 'artists'
  | 'genres'
  | 'tracks'
  | 'playlists'
  | 'files'
  | 'compilations'
  | 'years'
  | 'favorites';

export interface LyricLine {
  time: number;
  text: string;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  albumId: string;
  albumTitle: string;
  genre: string;
  year: number;
  duration: number; // seconds
  coverUrl: string;
  coverBytes?: number;
  fallbackGradient: [string, string];
  isFavorite: boolean;
  isCompilation?: boolean;
  isLocalFile?: boolean;
  isGoogleDrive?: boolean;
  driveFileId?: string;
  driveMimeType?: string;
  folderPath?: string;
  playlistName?: string;
  fileName?: string;
  fileSizeBytes?: number;
  playCount?: number;
  audioUrl: string;
  lyrics: LyricLine[];
  addedOrder: number;
  moodShiftDeg?: number;
  accentSeedHex?: string;
}

export interface GoogleDriveAudioFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  thumbnailLink?: string;
}

export interface Album {
  id: string;
  title: string;
  artist: string;
  year: number;
  genre: string;
  coverUrl: string;
  fallbackGradient: [string, string];
  trackIds: string[];
  accentHint: string;
  addedOrder: number;
  rediscoverNote: string;
}

export interface AccentPalette {
  accent: string;
  accentDark: string;
  canvasBg: string;
  cardSurface: string;
  elevatedSurface: string;
  inkPrimary: string;
  inkSecondary: string;
  inkMuted: string;
  borderSubtle: string;
  accentSoft: string;
  accentSecondary: string;
  accentWarm: string;
  vinylBase: string;
  vinylMid: string;
  vinylSplatter: string;
  auraPrimary: string;
  auraSecondary: string;
  extractedDots: [string, string, string];
  rgb: [number, number, number];
  surfaceRgb: [number, number, number];
  isDark: boolean;
  hueName: string;
}

export interface EqBands {
  sub: number;
  bass: number;
  mid: number;
  presence: number;
  air: number;
}

export type EqPresetId =
  | 'normal'
  | 'bass-boost'
  | 'pop'
  | 'rock'
  | 'jazz'
  | 'classical'
  | 'custom';

export interface EqState {
  enabled: boolean;
  preset: EqPresetId;
  bands: EqBands;
  bassBoost: number; // 0 to 100
  virtualizer: number; // 0 to 100
}

export interface AudioOutputDevice {
  id: string;
  name: string;
  type: 'speaker' | 'headphones' | 'airplay' | 'turntable';
  detail: string;
}

export interface QuickMix {
  id: 'track-mix' | 'album-mix' | 'decade-mix';
  title: string;
  subtitle: string;
  trackIds: string[];
  covers: string[];
}

export interface PerformanceProfile {
  tier: 'max' | 'lite';
  targetFps: number;
  frameIntervalMs: number;
  maxDpr: number;
  detectedRamGb: number | null;
}
