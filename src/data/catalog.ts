import {
  AppLanguage,
  AppSettings,
  AudioOutputDevice,
  EqBands,
  EqPresetId,
  EqState,
  LanguagePreference,
  SeekbarStyle,
  SpatialSoundPreset,
  StudioPaletteSwatch,
} from '../types/music';

export const BOUNCY_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 26,
  mass: 0.8,
};

export const POPUP_SPRING = {
  type: 'spring' as const,
  stiffness: 450,
  damping: 28,
  mass: 0.78,
};

export function detectDefaultLanguage(navLang?: string): AppLanguage {
  const lang = (
    navLang ??
    (typeof navigator !== 'undefined' ? navigator.language : 'en')
  ).toLowerCase();
  return lang.startsWith('fa') ? 'fa' : 'en';
}

export function resolveLanguage(
  pref: LanguagePreference,
  navLang?: string
): AppLanguage {
  return pref === 'system' ? detectDefaultLanguage(navLang) : pref;
}

export const DEFAULT_EXCLUDED_FOLDERS = ['WhatsApp Audio', 'Telegram'];

export const SEEKBAR_STYLE_IDS: SeekbarStyle[] = [
  'wavy-sine',
  'equalizer-bars',
  'dotted-pulse',
  'segmented-pills',
  'double-helix',
  'liquid-sheen',
  'heartbeat-ecg',
  'classic-line',
];

/** 32 Curated Studio Color Palettes (Refined, Non-Neon, Calibrated for Dark & Light Modes) */
export const STUDIO_32_PALETTES: StudioPaletteSwatch[] = [
  { id: 'studio-indigo', nameEn: 'Studio Indigo', nameFa: 'نیلی استودیو', hex: '#4A558F' },
  { id: 'warm-clay', nameEn: 'Warm Clay', nameFa: 'سفال گرم', hex: '#9E5A44' },
  { id: 'forest-sage', nameEn: 'Forest Sage', nameFa: 'سبز مریم‌گلی', hex: '#466E5B' },
  { id: 'ochre-gold', nameEn: 'Ochre Gold', nameFa: 'کهربایی مات', hex: '#946F3B' },
  { id: 'velvet-plum', nameEn: 'Velvet Plum', nameFa: 'آلویی مخملی', hex: '#7B536D' },
  { id: 'nordic-slate', nameEn: 'Nordic Slate', nameFa: 'خاکستری سرد', hex: '#4A647B' },
  { id: 'burnt-sienna', nameEn: 'Burnt Sienna', nameFa: 'آجری سوخته', hex: '#964B38' },
  { id: 'cinnamon-bark', nameEn: 'Cinnamon Bark', nameFa: 'دارچینی', hex: '#8A5A42' },
  { id: 'desert-ochre', nameEn: 'Desert Sand', nameFa: 'شن کویر', hex: '#9C7A54' },
  { id: 'honey-brass', nameEn: 'Aged Brass', nameFa: 'برنج کهنه', hex: '#8E7342' },
  { id: 'olive-grove', nameEn: 'Olive Grove', nameFa: 'زیتونی', hex: '#687347' },
  { id: 'moss-studio', nameEn: 'Moss Canopy', nameFa: 'خزه‌ای', hex: '#4F6B4E' },
  { id: 'cedar-pine', nameEn: 'Cedar Pine', nameFa: 'کاج سدر', hex: '#3D6457' },
  { id: 'eucalyptus', nameEn: 'Eucalyptus', nameFa: 'اکالیپتوس', hex: '#4D786D' },
  { id: 'deep-teal', nameEn: 'Baltic Teal', nameFa: 'فیروزه‌ای تیره', hex: '#3B6A73' },
  { id: 'fjord-mist', nameEn: 'Fjord Mist', nameFa: 'مه آبدره', hex: '#4E7284' },
  { id: 'harbor-blue', nameEn: 'Harbor Blue', nameFa: 'آبی بندر', hex: '#446385' },
  { id: 'cobalt-ink', nameEn: 'Cobalt Ink', nameFa: 'جوهر کبالت', hex: '#465B8E' },
  { id: 'twilight-iris', nameEn: 'Twilight Iris', nameFa: 'زنبق شفق', hex: '#59568C' },
  { id: 'dusk-violet', nameEn: 'Dusk Violet', nameFa: 'بنفش غروب', hex: '#6D5482' },
  { id: 'mulberry', nameEn: 'Mulberry Ink', nameFa: 'توت تیره', hex: '#7D4E6B' },
  { id: 'dusty-rose', nameEn: 'Dusty Rose', nameFa: 'رز مات', hex: '#8F5663' },
  { id: 'burgundy-tape', nameEn: 'Burgundy Tape', nameFa: 'زرشکی کلاسیک', hex: '#8A464F' },
  { id: 'crimson-rust', nameEn: 'Crimson Rust', nameFa: 'زنگار سرخ', hex: '#914942' },
  { id: 'copper-vinyl', nameEn: 'Copper Vinyl', nameFa: 'مس گرامافون', hex: '#965E46' },
  { id: 'walnut-wood', nameEn: 'Walnut Plinth', nameFa: 'چوب گردو', hex: '#7A5B47' },
  { id: 'espresso-roast', nameEn: 'Espresso Roast', nameFa: 'قهوه تیره', hex: '#695247' },
  { id: 'taupe-stone', nameEn: 'Warm Taupe', nameFa: 'سنگ گرم', hex: '#766A61' },
  { id: 'pewter-ash', nameEn: 'Pewter Ash', nameFa: 'خاکستر قلع', hex: '#606672' },
  { id: 'graphite-studio', nameEn: 'Graphite Mono', nameFa: 'گرافیت مونو', hex: '#525866' },
  { id: 'steel-blue', nameEn: 'Brushed Steel', nameFa: 'فولاد برس‌خورده', hex: '#53687A' },
  { id: 'midnight-ocean', nameEn: 'Midnight Sea', nameFa: 'دریای نیمه‌شب', hex: '#3C5470' },
];

export const FIXED_THEME_SWATCHES = STUDIO_32_PALETTES;

export const DEFAULT_SETTINGS: AppSettings = {
  languagePreference: 'system',
  language: detectDefaultLanguage(),
  languageManuallySet: false,
  appearanceMode: 'dark',
  colorThemeSource: 'cover',
  fixedThemeHex: '#4A558F',
  nowPlayingMode: 'glass-cover',
  minTrackDurationSec: 15,
  excludedFolders: [...DEFAULT_EXCLUDED_FOLDERS],
  themeIntensity: 'vibrant',
  auraIntensity: 'full',
  vinylRpm: 33,
  tonearmPauseBehavior: 'return',
  hapticFeedback: true,
  scratchSensitivity: 1.0,
  animationPhysics: 'bouncy',
  crossfadeSeconds: 2,
  visualizerStyle: 'spectrum-bars',
  seekbarStyle: 'wavy-sine',
  spatialSoundEnabled: true,
  spatialSoundPreset: 'studio-warmth',
  smoothVolumeFade: true,
  autoPlayNext: true,
  gaplessPlayback: true,
  performanceMode: 'auto',
};

export const EQ_PRESETS: Record<string, EqBands> = {
  Flat: { sub: 0, bass: 0, mid: 0, presence: 0, air: 0 },
  'Warm Analog': { sub: 3, bass: 4, mid: 1, presence: -1, air: 2 },
  Acoustic: { sub: 1, bass: 2, mid: 3, presence: 2, air: 4 },
  Vocal: { sub: -2, bass: 0, mid: 4, presence: 3, air: 1 },
  'Deep Bass': { sub: 6, bass: 5, mid: -1, presence: 0, air: 1 },
};

export const STUDIO_EQ_PRESETS: Record<
  Exclude<EqPresetId, 'custom'>,
  EqBands
> = {
  normal: { sub: 0, bass: 0, mid: 0, presence: 0, air: 0 },
  'bass-boost': { sub: 6, bass: 4.5, mid: -0.5, presence: 0.5, air: 1.5 },
  pop: { sub: -1, bass: 2.5, mid: 3.5, presence: 2, air: -1 },
  rock: { sub: 4.5, bass: 3, mid: -1.5, presence: 3, air: 4.5 },
  jazz: { sub: 2.5, bass: 2, mid: -1, presence: 2.5, air: 3.5 },
  classical: { sub: 3.5, bass: 2, mid: -1, presence: 2, air: 4 },
};

export const DEFAULT_EQ_STATE: EqState = {
  enabled: true,
  preset: 'normal',
  bands: { ...STUDIO_EQ_PRESETS.normal },
  bassBoost: 20,
  virtualizer: 25,
};

export const SPATIAL_PRESET_EQ: Record<SpatialSoundPreset, EqBands> = {
  'soft-natural': { sub: 1, bass: 1.5, mid: 1.5, presence: 1, air: 2 },
  'studio-warmth': { sub: 2.5, bass: 3.5, mid: 1, presence: -0.5, air: 1.5 },
  'spatial-3d': { sub: 3, bass: 2, mid: 0.5, presence: 2.5, air: 4 },
  off: { sub: 0, bass: 0, mid: 0, presence: 0, air: 0 },
};

export const AUDIO_OUTPUTS: AudioOutputDevice[] = [
  {
    id: 'bluetooth',
    name: 'Bluetooth Audio',
    type: 'headphones',
    detail: 'AAC / LDAC wireless stereo stage',
  },
  {
    id: 'builtin',
    name: 'Device Speakers',
    type: 'speaker',
    detail: 'Balanced near-field studio output',
  },
  {
    id: 'headphones',
    name: 'Wired Headphones',
    type: 'headphones',
    detail: 'Hi-Res lossless direct monitoring',
  },
  {
    id: 'airplay',
    name: 'Studio Monitors',
    type: 'airplay',
    detail: 'Wireless Hi-Fi reference output',
  },
];

/** Curated non-neon editorial sleeve palettes used only when a file has no embedded cover art */
export const SLEEVE_PALETTES: {
  hex: string;
  gradient: [string, string];
}[] = [
  { hex: '#4A558F', gradient: ['#4A558F', '#8E99C9'] },
  { hex: '#8F5C44', gradient: ['#8F5C44', '#D1A68A'] },
  { hex: '#4D6D5E', gradient: ['#4D6D5E', '#9EB5A8'] },
  { hex: '#7A536C', gradient: ['#7A536C', '#C29EB4'] },
  { hex: '#84653F', gradient: ['#84653F', '#CBB087'] },
  { hex: '#4E6B84', gradient: ['#4E6B84', '#98B2C8'] },
];

export function getSpringTransition(_physics?: AppSettings['animationPhysics']) {
  return BOUNCY_SPRING;
}

export function triggerHaptic(enabled: boolean, durationMs = 10): void {
  if (!enabled || typeof navigator === 'undefined') return;
  try {
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(durationMs);
    }
  } catch {
    // Ignore unsupported vibration environments
  }
}
