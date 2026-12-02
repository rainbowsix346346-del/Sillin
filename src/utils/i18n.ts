import { AppLanguage } from '../types/music';

export interface Translations {
  // Navigation
  navHome: string;
  navBrowse: string;
  navLibrary: string;
  navSearch: string;
  navSettings: string;
  openNowPlaying: string;
  backBtn: string;

  // Brand
  brandName: string;
  splashSubtitle: string;

  // Time greetings & Home
  greetingMorning: string;
  greetingAfternoon: string;
  greetingEvening: string;
  greetingNight: string;
  songsCountLabel: string;
  forYouEyebrow: string;
  forYouTitle: string;
  randomPlay: string;
  albumsFolders: string;
  featuredPick: string;
  listenNow: string;
  madeForYou: string;
  likedSongs: string;
  mostPlayed: string;
  dailyMix: string;
  scanDeviceMusic: string;
  rescanDeviceAudio: string;
  scanningDevice: string;
  importFiles: string;
  importFolder: string;
  emptyHeadline: string;
  emptySubtitle: string;
  quickMixHeading: string;
  tracksReady: string;
  recentlyAdded: string;
  yourTracks: string;
  rediscoverAlbums: string;
  fromLocalLibrary: string;

  // Browse
  browseEyebrow: string;
  browseTitle: string;
  tracks: string;
  albums: string;
  artists: string;
  all: string;
  browseEmptyTitle: string;
  browseEmptyDesc: string;
  play: string;
  playing: string;
  scrollToBrowse: string;

  // Library
  libraryEyebrow: string;
  libraryTitle: string;
  allCategories: string;
  noAlbumsYet: string;
  noAlbumsDesc: string;
  noFilesYet: string;
  noFilesDesc: string;
  dropZoneTitle: string;
  dropZoneDesc: string;
  browseFiles: string;
  categories: {
    albums: string;
    artists: string;
    genres: string;
    tracks: string;
    playlists: string;
    files: string;
    compilations: string;
    years: string;
    favorites: string;
  };
  itemSingular: string;
  itemPlural: string;

  // Google Drive Streaming
  playFromGoogleDrive: string;
  driveCardSubtitle: string;
  driveOpenBtn: string;
  driveModalTitle: string;
  driveModalSubtitle: string;
  driveSignInTitle: string;
  driveSignInDesc: string;
  driveSignInBtn: string;
  driveSigningIn: string;
  driveConnectedAs: string;
  driveSignOut: string;
  driveSearchPlaceholder: string;
  driveLoading: string;
  driveEmptyTitle: string;
  driveEmptyDesc: string;
  drivePlaySelected: string;
  drivePlayNow: string;
  driveSelectAll: string;
  driveClearSelection: string;
  driveStreamingNotice: string;
  driveAuthExpiredNotice: string;
  driveErrorNotice: string;
  driveRefresh: string;
  driveSourceLabel: string;
  driveBadge: string;

  // Search
  searchEyebrow: string;
  searchTitle: string;
  searchPlaceholder: string;
  onlyFavorites: string;
  collectionEmpty: string;
  collectionEmptyDesc: string;
  noMatches: string;
  noMatchesDesc: string;
  resetFilters: string;
  found: string;

  // Now Playing
  modeGlassCover: string;
  modeTurntable: string;
  modeAnimatedGlass: string;
  modeAmbientWave: string;
  playlistSourceDefault: string;
  ofWord: string;
  shareTrack: string;
  shareCopiedNotice: string;
  lyricDrawerLabel: string;
  utilStyle: string;
  utilAudioEq: string;
  utilTimerOutput: string;
  utilSleep: string;
  utilSpeed: string;
  utilQueue: string;
  utilLyrics: string;
  utilEq: string;
  utilOutput: string;
  styleSheetTitle: string;
  audioEqSheetTitle: string;
  timerOutputSheetTitle: string;
  toolsButtonLabel: string;
  toolsOverlayTitle: string;
  toolsOverlaySubtitle: string;
  moveUpLabel: string;
  moveDownLabel: string;
  sleepTitle: string;
  speedTitle: string;
  queueTitle: string;
  lyricsTitle: string;
  eqTitle: string;
  outputTitle: string;
  seekbarTabLabel: string;
  visualizerTabLabel: string;
  tapCoverToFlipHint: string;
  flipBackLabel: string;
  seekbarStyles: {
    'wavy-sine': string;
    'equalizer-bars': string;
    'dotted-pulse': string;
    'segmented-pills': string;
    'double-helix': string;
    'liquid-sheen': string;
    'heartbeat-ecg': string;
    'classic-line': string;
  };
  sleepOff: string;
  sleepRemaining: string;
  pasteLyrics: string;
  viewLyrics: string;
  importLrc: string;
  noLyricsYet: string;
  saveLyrics: string;
  cancel: string;
  lyricsHelp: string;
  tiltHint: string;
  swipeToSwitchHint: string;

  // Settings (4 Cohesive Sections)
  settingsEyebrow: string;
  settingsTitle: string;
  settingsSec1Title: string;
  settingsSec2Title: string;
  settingsSec3Title: string;
  settingsSec4Title: string;
  libraryScanSection: string;
  offlineLibraryLabel: string;
  tracksUnit: string;
  albumsUnit: string;
  appearanceSection: string;
  themeModeLabel: string;
  themeSystem: string;
  themeDark: string;
  themeLight: string;
  colorThemeSection: string;
  colorSourceCover: string;
  colorSourceFixed: string;
  palettesCountLabel: string;
  extractedPaletteHint: string;
  auraIntensityLabel: string;
  auraIntensityHint: string;
  auraFull: string;
  auraSubtle: string;
  auraMinimal: string;
  languageSection: string;
  languageLabel: string;
  languageSystem: string;
  languageHint: string;

  // Visualizers
  visualizerSection: string;
  visualizerLivePreview: string;
  vizSpectrumBars: string;
  vizClassicWaveform: string;
  vizMirroredSpectrum: string;
  vizSilkWave: string;
  vizLedMatrix: string;

  // 3D Spatial Sound & EQ
  spatialSection: string;
  spatialMasterLabel: string;
  spatialMasterHint: string;
  currentOutputLabel: string;
  spatialPresetSoft: string;
  spatialPresetWarmth: string;
  spatialPreset3d: string;
  spatialPresetOff: string;
  advancedEqToggle: string;
  openEqualizerBtn: string;
  eqEnabledLabel: string;
  eqResetBtn: string;
  eqBassBoost: string;
  eqVirtualizer: string;
  eqPresets: {
    normal: string;
    'bass-boost': string;
    pop: string;
    rock: string;
    jazz: string;
    classical: string;
    custom: string;
  };

  // Turntable & Motion Physics
  turntableSection: string;
  platterSpeedLabel: string;
  tonearmPauseLabel: string;
  tonearmReturn: string;
  tonearmLift: string;
  hapticsLabel: string;
  hapticsHint: string;

  // Audio & Library Toggles
  audioPlaybackSection: string;
  smoothFadeLabel: string;
  smoothFadeHint: string;
  autoPlayNextLabel: string;
  autoPlayNextHint: string;
  gaplessLabel: string;
  gaplessHint: string;
  filterSection: string;
  shortClipsLabel: string;
  shortClipsHint: string;
  filterOff: string;
  under5s: string;
  under15s: string;
  under30s: string;
  under60s: string;
  hiddenFoldersLabel: string;
  hiddenFoldersHint: string;
  addFolderPlaceholder: string;
  addFolderBtn: string;
  hiddenTracksNotice: string;

  // Performance Mode
  performanceSection: string;
  performanceLabel: string;
  performanceHint: string;
  perfAuto: string;
  perfMax: string;
  perfLite: string;
  deviceRamLabel: string;

  // Tag Editor & Storage
  tagEditorSection: string;
  tagEditorEmpty: string;
  selectTrackLabel: string;
  fieldTitle: string;
  fieldArtist: string;
  fieldAlbum: string;
  uploadCustomCover: string;
  saveTagChanges: string;
  savedTagNotice: string;
  storageAboutSection: string;
  coverCacheLabel: string;
  coverCacheHint: string;
  clearCacheBtn: string;
  cacheClearedNotice: string;

  // About & Support
  aboutSupportSection: string;
  aboutTagline: string;
  developerLabel: string;
  developerValue: string;
  reportBugBtn: string;
  supportModalTitle: string;
  supportModalBody: string;
  copyDiagnosticsBtn: string;
  diagnosticsCopiedNotice: string;
  sendEmailBtn: string;
  whatsNewBtn: string;
  whatsNewTitle: string;
  whatsNewItems: string[];
  closeBtn: string;
  nowPlayingDefaultLabel: string;
  nowPlayingDefaultHint: string;

  // Drop overlay
  dropTitle: string;
  dropSubtitle: string;
}

export const TRANSLATIONS: Record<AppLanguage, Translations> = {
  en: {
    navHome: 'Home',
    navBrowse: 'Browse',
    navLibrary: 'Library',
    navSearch: 'Search',
    navSettings: 'Settings',
    openNowPlaying: 'Open Now Playing',
    backBtn: 'Back',

    brandName: 'Sillon',
    splashSubtitle: 'Studio Music Player',

    greetingMorning: 'Good Morning',
    greetingAfternoon: 'Good Afternoon',
    greetingEvening: 'Good Evening',
    greetingNight: 'Late Night Listening',
    songsCountLabel: 'songs in library',
    forYouEyebrow: 'Sillon Studio',
    forYouTitle: 'Home',
    randomPlay: 'Random Play',
    albumsFolders: 'Albums & Folders',
    featuredPick: 'Featured Track',
    listenNow: 'Listen Now',
    madeForYou: 'Made For You',
    likedSongs: 'Liked Songs',
    mostPlayed: 'Most Played',
    dailyMix: 'Daily Mix',
    scanDeviceMusic: 'Rescan Device Audio',
    rescanDeviceAudio: 'Rescan Device Audio',
    scanningDevice: 'Scanning…',
    importFiles: 'Import Audio Files',
    importFolder: 'Import Folder',
    emptyHeadline: 'Your offline studio shelf is ready',
    emptySubtitle:
      'Import MP3, FLAC, M4A, WAV, or OGG files. Embedded cover art and metadata are extracted live in the background.',
    quickMixHeading: 'Made For You',
    tracksReady: 'tracks',
    recentlyAdded: 'Recent Albums',
    yourTracks: 'All Tracks',
    rediscoverAlbums: 'Rediscover albums',
    fromLocalLibrary: 'From your local library',

    browseEyebrow: 'Curated local archive',
    browseTitle: 'Browse',
    tracks: 'Tracks',
    albums: 'Albums',
    artists: 'Artists',
    all: 'All',
    browseEmptyTitle: 'Nothing to browse yet',
    browseEmptyDesc:
      'Import local audio files or rescan your device in Settings to explore your collection.',
    play: 'Play',
    playing: 'Playing',
    scrollToBrowse: 'Swipe or click to glide',

    libraryEyebrow: 'Organized archive',
    libraryTitle: 'Library',
    allCategories: 'All Categories',
    noAlbumsYet: 'No albums imported yet',
    noAlbumsDesc: 'Import local audio files or rescan your device from Settings.',
    noFilesYet: 'No audio files yet',
    noFilesDesc: 'Drop audio files anywhere or import from Settings.',
    dropZoneTitle: 'Drop or import local audio files',
    dropZoneDesc:
      'Extracts embedded ID3/MP4/FLAC artwork, title, artist, and album tags automatically.',
    browseFiles: 'Import Audio Files',
    categories: {
      albums: 'Albums',
      artists: 'Artists',
      genres: 'Genres',
      tracks: 'Tracks',
      playlists: 'Playlists',
      files: 'Folders & Files',
      compilations: 'Compilations',
      years: 'Years',
      favorites: 'Liked Songs',
    },
    itemSingular: 'item',
    itemPlural: 'items',

    playFromGoogleDrive: 'Play from Google Drive',
    driveCardSubtitle: 'Stream MP3, WAV, FLAC, and M4A tracks directly from your Drive.',
    driveOpenBtn: 'Open Drive',
    driveModalTitle: 'Google Drive Audio',
    driveModalSubtitle: 'Stream MP3, WAV, FLAC, or M4A directly in Sillon',
    driveSignInTitle: 'Connect your Google Drive',
    driveSignInDesc:
      'Sign in with Google to browse your audio files and stream them with full EQ, visualizers, and lock-screen controls.',
    driveSignInBtn: 'Sign in with Google',
    driveSigningIn: 'Connecting…',
    driveConnectedAs: 'Connected as',
    driveSignOut: 'Sign out',
    driveSearchPlaceholder: 'Search MP3, WAV, FLAC, M4A in Drive…',
    driveLoading: 'Loading audio files from Google Drive…',
    driveEmptyTitle: 'No audio files found',
    driveEmptyDesc:
      'Upload MP3, WAV, FLAC, or M4A tracks to your Google Drive or adjust your search query.',
    drivePlaySelected: 'Stream & Play',
    drivePlayNow: 'Play',
    driveSelectAll: 'Select all',
    driveClearSelection: 'Clear',
    driveStreamingNotice: 'Streaming from Google Drive…',
    driveAuthExpiredNotice: 'Google Drive session expired — please reconnect',
    driveErrorNotice: 'Could not load audio from Google Drive',
    driveRefresh: 'Refresh',
    driveSourceLabel: 'Google Drive',
    driveBadge: 'Drive',

    searchEyebrow: 'Instant offline lookup',
    searchTitle: 'Search',
    searchPlaceholder: 'Search titles, artists, albums, or genres…',
    onlyFavorites: 'Liked only',
    collectionEmpty: 'Your library is empty',
    collectionEmptyDesc:
      'Import local MP3, FLAC, WAV, M4A, or OGG tracks to search instantly.',
    noMatches: 'No matching tracks',
    noMatchesDesc: 'Try another keyword or disable the liked filter.',
    resetFilters: 'Reset Filters',
    found: 'found',

    modeGlassCover: 'Cover Carousel',
    modeTurntable: 'Vinyl Deck',
    modeAnimatedGlass: 'Animated Glass',
    modeAmbientWave: 'Animated Glass',
    playlistSourceDefault: 'Local Library',
    ofWord: 'of',
    shareTrack: 'Share track',
    shareCopiedNotice: 'Track details copied',
    lyricDrawerLabel: 'Lyric',
    utilStyle: 'Style',
    utilAudioEq: 'Audio & EQ',
    utilTimerOutput: 'Timer & Out',
    utilSleep: 'Sleep',
    utilSpeed: 'Speed',
    utilQueue: 'Queue',
    utilLyrics: 'Lyrics',
    utilEq: 'EQ',
    utilOutput: 'Output',
    styleSheetTitle: 'Seekbar & Visualizer',
    audioEqSheetTitle: 'Audio & Equalizer',
    timerOutputSheetTitle: 'Timer & Output',
    toolsButtonLabel: 'Tools',
    toolsOverlayTitle: 'Tools & Studio',
    toolsOverlaySubtitle: 'Playback, visuals, sound & queue',
    moveUpLabel: 'Move up',
    moveDownLabel: 'Move down',
    sleepTitle: 'Sleep Timer',
    speedTitle: 'Playback Speed',
    queueTitle: 'Up Next Queue',
    lyricsTitle: 'Synced Lyrics',
    eqTitle: '5-Band Equalizer',
    outputTitle: 'Audio Output',
    seekbarTabLabel: 'Seekbar (8)',
    visualizerTabLabel: 'Visualizer (5)',
    tapCoverToFlipHint: 'Tap cover for styles',
    flipBackLabel: 'Back to Cover',
    seekbarStyles: {
      'wavy-sine': 'Wavy Sine',
      'equalizer-bars': 'EQ Bars',
      'dotted-pulse': 'Dotted Pulse',
      'segmented-pills': 'Pill Blocks',
      'double-helix': 'Double Helix',
      'liquid-sheen': 'Liquid Sheen',
      'heartbeat-ecg': 'ECG Pulse',
      'classic-line': 'Classic Studio',
    },
    sleepOff: 'Off',
    sleepRemaining: 'min remaining',
    pasteLyrics: 'Paste',
    viewLyrics: 'View',
    importLrc: '.lrc',
    noLyricsYet: 'No lyrics attached to this track yet.',
    saveLyrics: 'Save Lyrics',
    cancel: 'Cancel',
    lyricsHelp: 'Paste timestamped .lrc lines or plain multi-line lyrics:',
    tiltHint: 'Swipe card left or right to switch tracks',
    swipeToSwitchHint: 'Swipe cover to change track · Tap to flip',

    settingsEyebrow: 'Studio preferences',
    settingsTitle: 'Settings',
    settingsSec1Title: 'Appearance & Theme',
    settingsSec2Title: 'Audio & Visualizers',
    settingsSec3Title: 'Turntable & Library',
    settingsSec4Title: 'Performance & Support',
    libraryScanSection: 'Offline Library & Scanner',
    offlineLibraryLabel: 'Offline Library',
    tracksUnit: 'tracks',
    albumsUnit: 'albums',
    appearanceSection: 'Appearance & Theme',
    themeModeLabel: 'Theme Mode',
    themeSystem: 'System',
    themeDark: 'Dark',
    themeLight: 'Light',
    colorThemeSection: 'Color Theme',
    colorSourceCover: 'Cover Art',
    colorSourceFixed: '32 Palettes',
    palettesCountLabel: '32 Curated Studio Palettes',
    extractedPaletteHint: 'Smart cover-art matching across 32 calibrated palettes',
    auraIntensityLabel: 'Motion & Aura Intensity',
    auraIntensityHint: 'Controls glass aura drift and ambient cover motion',
    auraFull: 'Full',
    auraSubtle: 'Subtle',
    auraMinimal: 'Minimal',
    languageSection: 'Language',
    languageLabel: 'Interface Language',
    languageSystem: 'System',
    languageHint: 'Instant Persian RTL (Vazirmatn) & English LTR switching',

    visualizerSection: 'Live Audio Visualizer',
    visualizerLivePreview: 'Live Preview',
    vizSpectrumBars: 'Spectrum Bars',
    vizClassicWaveform: 'Classic Waveform',
    vizMirroredSpectrum: 'Mirrored Spectrum',
    vizSilkWave: 'Silk Wave',
    vizLedMatrix: 'Classic LED Matrix',

    spatialSection: '3D Spatial Sound & EQ',
    spatialMasterLabel: 'Spatial Audio Engine',
    spatialMasterHint: 'Studio stereo staging with safe audio fallback',
    currentOutputLabel: 'Output Device',
    spatialPresetSoft: 'Soft & Natural',
    spatialPresetWarmth: 'Studio Warmth',
    spatialPreset3d: '3D Spatial Surround',
    spatialPresetOff: 'Off / Raw',
    advancedEqToggle: 'Full-Screen Equalizer',
    openEqualizerBtn: 'Open Full-Screen Equalizer',
    eqEnabledLabel: 'Master Equalizer',
    eqResetBtn: 'Reset',
    eqBassBoost: 'Bass Boost',
    eqVirtualizer: '3D Virtualizer',
    eqPresets: {
      normal: 'Normal',
      'bass-boost': 'Bass Boost',
      pop: 'Pop',
      rock: 'Rock',
      jazz: 'Jazz',
      classical: 'Classical',
      custom: 'Custom',
    },

    turntableSection: 'Turntable & Motion Physics',
    platterSpeedLabel: 'Platter Spin Speed',
    tonearmPauseLabel: 'Tonearm on Pause',
    tonearmReturn: 'Return to Rest',
    tonearmLift: 'Lift on Groove',
    hapticsLabel: 'Subtle Haptic Feedback',
    hapticsHint: 'Gentle tactile tap response on controls',

    audioPlaybackSection: 'Audio & Library Playback',
    smoothFadeLabel: 'Smooth Volume Fade',
    smoothFadeHint: 'Gentle fade on pause and sleep timer',
    autoPlayNextLabel: 'Auto-Play Next Track',
    autoPlayNextHint: 'Continue seamlessly through queue',
    gaplessLabel: 'Gapless Playback',
    gaplessHint: 'Minimize transitions between consecutive album tracks',
    filterSection: 'Short Clips & Folder Filter',
    shortClipsLabel: 'Ignore Short Clips Under',
    shortClipsHint: 'Hide brief voice notes and notification sounds',
    filterOff: 'Off',
    under5s: '5s',
    under15s: '15s',
    under30s: '30s',
    under60s: '60s',
    hiddenFoldersLabel: 'Hidden Folders',
    hiddenFoldersHint: 'Keep messaging voice notes out of your music shelf',
    addFolderPlaceholder: 'Add folder name (e.g. VoiceNotes)',
    addFolderBtn: 'Add',
    hiddenTracksNotice: 'filtered out from library',

    performanceSection: 'Performance & Low-End Devices',
    performanceLabel: 'Rendering Profile',
    performanceHint: 'Scales visualizer FPS & DPR automatically while keeping core animations fluid',
    perfAuto: 'Auto',
    perfMax: 'Maximum Quality',
    perfLite: 'Lite Mode',
    deviceRamLabel: 'Detected RAM',

    tagEditorSection: 'Track Tag & Cover Editor',
    tagEditorEmpty: 'Import at least one track to edit its tags or cover art.',
    selectTrackLabel: 'Select Track',
    fieldTitle: 'Track Title',
    fieldArtist: 'Artist',
    fieldAlbum: 'Album',
    uploadCustomCover: 'Upload Cover',
    saveTagChanges: 'Save Changes',
    savedTagNotice: 'Track tags updated',
    storageAboutSection: 'Cover Cache',
    coverCacheLabel: 'Cached Cover Artwork',
    coverCacheHint: 'Decoded cover images & metadata held in memory',
    clearCacheBtn: 'Clear Cache',
    cacheClearedNotice: 'Cover cache cleared',

    aboutSupportSection: 'About & Support',
    aboutTagline: 'Minimal studio offline music player with dynamic cover-art theming and tactile vinyl playback.',
    developerLabel: 'Crafted by',
    developerValue: 'Sillon Audio Studio · v2.0',
    reportBugBtn: 'Report Bug / Contact Support',
    supportModalTitle: 'Support & Bug Report',
    supportModalBody:
      'Copy your device audio diagnostics or open your mail client to reach the Sillon team directly.',
    copyDiagnosticsBtn: 'Copy Diagnostics',
    diagnosticsCopiedNotice: 'Diagnostics copied to clipboard',
    sendEmailBtn: 'Email Support',
    whatsNewBtn: "What's New",
    whatsNewTitle: "What's New in Sillon",
    whatsNewItems: [
      'Instant zero-splash startup with background library scanning',
      'Dynamic Dark & Light cover-art themes with 3-color live extraction',
      'Dual Now Playing view: swipeable Cover Carousel & brushed metallic Vinyl Turntable',
      '5 Canvas studio visualizers, 3D Spatial Sound presets, and Performance Mode',
      'Native playback notification with play, pause, next & previous controls',
      'Automatic scan of music stored on your phone — your library fills itself',
      'Google Drive: import songs and back up your library to the cloud',
      'Full-screen 5-band Equalizer with bass boost, reverb & sound presets',
      'Wavy seekbar, synced lyrics support and smoother animations throughout',
    ],
    closeBtn: 'Done',
    nowPlayingDefaultLabel: 'Default Player View',
    nowPlayingDefaultHint: 'Switch anytime from the top bar of Now Playing',

    dropTitle: 'Drop your audio files',
    dropSubtitle:
      'Release MP3, FLAC, WAV, M4A, or OGG files to extract embedded covers and play immediately.',
  },
  fa: {
    navHome: 'خانه',
    navBrowse: 'مرور',
    navLibrary: 'کتابخانه',
    navSearch: 'جستجو',
    navSettings: 'تنظیمات',
    openNowPlaying: 'باز کردن صفحه پخش',
    backBtn: 'بازگشت',

    brandName: 'سیلون',
    splashSubtitle: 'موزیک‌پلیر استودیویی',

    greetingMorning: 'صبح بخیر',
    greetingAfternoon: 'ظهر بخیر',
    greetingEvening: 'عصر بخیر',
    greetingNight: 'شب خوش',
    songsCountLabel: 'آهنگ در کتابخانه',
    forYouEyebrow: 'استودیو سیلون',
    forYouTitle: 'خانه',
    randomPlay: 'پخش تصادفی',
    albumsFolders: 'آلبوم‌ها و پوشه‌ها',
    featuredPick: 'پیشنهاد ویژه',
    listenNow: 'گوش دادن',
    madeForYou: 'ساخته‌شده برای شما',
    likedSongs: 'آهنگ‌های محبوب',
    mostPlayed: 'پرتکرارترین‌ها',
    dailyMix: 'میکس روزانه',
    scanDeviceMusic: 'اسکن مجدد موزیک‌های دستگاه',
    rescanDeviceAudio: 'اسکن مجدد موزیک‌های دستگاه',
    scanningDevice: 'در حال اسکن…',
    importFiles: 'افزودن فایل‌های صوتی',
    importFolder: 'انتخاب پوشه',
    emptyHeadline: 'قفسه موسیقی آفلاین شما آماده است',
    emptySubtitle:
      'فایل‌های MP3، FLAC، M4A یا WAV خود را اضافه کنید. کاور و مشخصات هر آهنگ به‌صورت خودکار در پس‌زمینه استخراج می‌شود.',
    quickMixHeading: 'ساخته‌شده برای شما',
    tracksReady: 'آهنگ',
    recentlyAdded: 'آلبوم‌های اخیر',
    yourTracks: 'همه آهنگ‌ها',
    rediscoverAlbums: 'بازکشف آلبوم‌ها',
    fromLocalLibrary: 'از آرشیو محلی شما',

    browseEyebrow: 'گشت‌وگذار در آرشیو شما',
    browseTitle: 'مرور',
    tracks: 'آهنگ‌ها',
    albums: 'آلبوم‌ها',
    artists: 'هنرمندان',
    all: 'همه',
    browseEmptyTitle: 'هنوز آهنگی برای مرور نیست',
    browseEmptyDesc:
      'فایل‌های صوتی را اضافه کنید یا از بخش تنظیمات دستگاه را اسکن نمایید.',
    play: 'پخش',
    playing: 'در حال پخش',
    scrollToBrowse: 'برای جابه‌جایی بکشید یا کلیک کنید',

    libraryEyebrow: 'آرشیو دسته‌بندی‌شده',
    libraryTitle: 'کتابخانه',
    allCategories: 'همه دسته‌ها',
    noAlbumsYet: 'هنوز آلبومی اضافه نشده است',
    noAlbumsDesc: 'از تنظیمات فایل‌های صوتی را اضافه کنید یا دستگاه را اسکن نمایید.',
    noFilesYet: 'فایل صوتی یافت نشد',
    noFilesDesc: 'فایل‌های صوتی را روی صفحه رها کنید یا از تنظیمات بیفزایید.',
    dropZoneTitle: 'افزودن یا رها کردن فایل‌های صوتی',
    dropZoneDesc:
      'استخراج خودکار کاورهای داخلی ID3/MP4/FLAC به همراه نام آهنگ، هنرمند و آلبوم.',
    browseFiles: 'افزودن فایل صوتی',
    categories: {
      albums: 'آلبوم‌ها',
      artists: 'هنرمندان',
      genres: 'سبک‌ها',
      tracks: 'آهنگ‌ها',
      playlists: 'پلی‌لیست‌ها',
      files: 'پوشه‌ها و فایل‌ها',
      compilations: 'مجموعه‌ها',
      years: 'سال‌ها',
      favorites: 'آهنگ‌های محبوب',
    },
    itemSingular: 'مورد',
    itemPlural: 'مورد',

    playFromGoogleDrive: 'پخش از گوگل درایو',
    driveCardSubtitle: 'پخش مستقیم فایل‌های MP3، WAV، FLAC و M4A از گوگل درایو شما.',
    driveOpenBtn: 'باز کردن درایو',
    driveModalTitle: 'موزیک‌های گوگل درایو',
    driveModalSubtitle: 'پخش آنلاین MP3، WAV، FLAC و M4A در سیلون',
    driveSignInTitle: 'اتصال به گوگل درایو',
    driveSignInDesc:
      'برای مشاهده و پخش مستقیم فایل‌های صوتی با اکولایزر و کنترل قفل صفحه، وارد حساب گوگل خود شوید.',
    driveSignInBtn: 'ورود با گوگل',
    driveSigningIn: 'در حال اتصال…',
    driveConnectedAs: 'متصل با',
    driveSignOut: 'خروج',
    driveSearchPlaceholder: 'جستجوی MP3، WAV، FLAC یا M4A در درایو…',
    driveLoading: 'در حال بارگذاری فایل‌های صوتی از گوگل درایو…',
    driveEmptyTitle: 'فایل صوتی یافت نشد',
    driveEmptyDesc:
      'فایل‌های MP3، WAV، FLAC یا M4A را در گوگل درایو بارگذاری کنید یا عبارت جستجو را تغییر دهید.',
    drivePlaySelected: 'پخش موارد انتخاب‌شده',
    drivePlayNow: 'پخش',
    driveSelectAll: 'انتخاب همه',
    driveClearSelection: 'پاک کردن',
    driveStreamingNotice: 'در حال پخش از گوگل درایو…',
    driveAuthExpiredNotice: 'نشست گوگل درایو منقضی شد — لطفاً دوباره متصل شوید',
    driveErrorNotice: 'خطا در بارگذاری فایل صوتی از گوگل درایو',
    driveRefresh: 'بروزرسانی',
    driveSourceLabel: 'گوگل درایو',
    driveBadge: 'درایو',

    searchEyebrow: 'جستجوی سریع آفلاین',
    searchTitle: 'جستجو',
    searchPlaceholder: 'جستجوی نام آهنگ، هنرمند، آلبوم یا سبک…',
    onlyFavorites: 'فقط محبوب‌ها',
    collectionEmpty: 'کتابخانه شما خالی است',
    collectionEmptyDesc:
      'برای جستجوی سریع، فایل‌های MP3، FLAC، WAV یا M4A را اضافه کنید.',
    noMatches: 'آهنگی یافت نشد',
    noMatchesDesc: 'عبارت دیگری را امتحان کنید یا فیلتر محبوب‌ها را خاموش نمایید.',
    resetFilters: 'پاک کردن فیلترها',
    found: 'مورد',

    modeGlassCover: 'کاروسل کاور',
    modeTurntable: 'گرامافون',
    modeAnimatedGlass: 'شیشه متحرک',
    modeAmbientWave: 'شیشه متحرک',
    playlistSourceDefault: 'کتابخانه محلی',
    ofWord: 'از',
    shareTrack: 'اشتراک‌گذاری',
    shareCopiedNotice: 'مشخصات آهنگ کپی شد',
    lyricDrawerLabel: 'متن آهنگ',
    utilStyle: 'استایل و موج',
    utilAudioEq: 'صدا و اکولایزر',
    utilTimerOutput: 'تایمر و خروجی',
    utilSleep: 'تایمر خواب',
    utilSpeed: 'سرعت',
    utilQueue: 'صف پخش',
    utilLyrics: 'متن',
    utilEq: 'اکولایزر',
    utilOutput: 'خروجی',
    styleSheetTitle: 'استایل و نمایشگر',
    audioEqSheetTitle: 'صدا و اکولایزر',
    timerOutputSheetTitle: 'تایمر و خروجی',
    toolsButtonLabel: 'ابزارها',
    toolsOverlayTitle: 'ابزارها و استودیو',
    toolsOverlaySubtitle: 'استایل، صدا، تایمر و صف پخش',
    moveUpLabel: 'انتقال به بالا',
    moveDownLabel: 'انتقال به پایین',
    sleepTitle: 'تایمر خواب',
    speedTitle: 'سرعت پخش',
    queueTitle: 'صف پخش بعدی',
    lyricsTitle: 'متن همگام آهنگ',
    eqTitle: 'اکولایزر ۵ بانده',
    outputTitle: 'خروجی صدا',
    seekbarTabLabel: 'نوار زمان (۸)',
    visualizerTabLabel: 'نمایشگر صدا (۵)',
    tapCoverToFlipHint: 'لمس کاور برای استایل',
    flipBackLabel: 'بازگشت به کاور',
    seekbarStyles: {
      'wavy-sine': 'موج سینوسی',
      'equalizer-bars': 'نوار میله‌ای',
      'dotted-pulse': 'نقطه‌چین متحرک',
      'segmented-pills': 'بلوک کپسولی',
      'double-helix': 'موج دوگانه',
      'liquid-sheen': 'نوار مایع',
      'heartbeat-ecg': 'خط نبض صوتی',
      'classic-line': 'خط استودیویی',
    },
    sleepOff: 'خاموش',
    sleepRemaining: 'دقیقه باقی‌مانده',
    pasteLyrics: 'جاگذاری',
    viewLyrics: 'نمایش',
    importLrc: 'فایل .lrc',
    noLyricsYet: 'هنوز متنی برای این آهنگ ثبت نشده است.',
    saveLyrics: 'ذخیره متن',
    cancel: 'انصراف',
    lyricsHelp: 'متن زمان‌بندی‌شده (.lrc) یا متن ساده آهنگ را وارد کنید:',
    tiltHint: 'برای تغییر آهنگ کاور را به چپ یا راست بکشید',
    swipeToSwitchHint: 'کشیدن برای تغییر آهنگ · لمس کاور برای استایل',

    settingsEyebrow: 'تنظیمات استودیویی',
    settingsTitle: 'تنظیمات',
    settingsSec1Title: 'ظاهر و نمایش',
    settingsSec2Title: 'صدا و نمایشگر',
    settingsSec3Title: 'گرامافون و کتابخانه',
    settingsSec4Title: 'عملکرد و پشتیبانی',
    libraryScanSection: 'کتابخانه آفلاین و اسکنر',
    offlineLibraryLabel: 'کتابخانه آفلاین',
    tracksUnit: 'آهنگ',
    albumsUnit: 'آلبوم',
    appearanceSection: 'ظاهر و نمایش',
    themeModeLabel: 'حالت نمایش',
    themeSystem: 'سیستم',
    themeDark: 'تیره',
    themeLight: 'روشن',
    colorThemeSection: 'تم رنگی',
    colorSourceCover: 'رنگ کاور',
    colorSourceFixed: '۳۲ پالت',
    palettesCountLabel: '۳۲ پالت استودیویی دست‌چین‌شده',
    extractedPaletteHint: 'تطبیق هوشمند رنگ کاور با ۳۲ پالت استودیویی',
    auraIntensityLabel: 'شدت حرکت و هاله صفحه',
    auraIntensityHint: 'تنظیم میزان حرکت هاله شیشه‌ای و نور پس‌زمینه',
    auraFull: 'کامل',
    auraSubtle: 'ملایم',
    auraMinimal: 'مینیمال',
    languageSection: 'زبان برنامه',
    languageLabel: 'زبان رابط کاربری',
    languageSystem: 'سیستم',
    languageHint: 'تغییر آنی فارسی راست‌به‌چپ (وزیرمتن) و انگلیسی',

    visualizerSection: 'نمایشگر زنده صدا',
    visualizerLivePreview: 'پیش‌نمایش زنده',
    vizSpectrumBars: 'میله‌های طیف',
    vizClassicWaveform: 'موج کلاسیک',
    vizMirroredSpectrum: 'طیف آینه‌ای',
    vizSilkWave: 'موج ابریشمی',
    vizLedMatrix: 'ماتریس LED کلاسیک',

    spatialSection: 'صدای فضایی سه‌بعدی و اکولایزر',
    spatialMasterLabel: 'موتور صدای فضایی',
    spatialMasterHint: 'صحنه‌پردازی استریو با محافظت کامل پخش آفلاین',
    currentOutputLabel: 'خروجی فعال',
    spatialPresetSoft: 'نرم و طبیعی',
    spatialPresetWarmth: 'گرمای استودیو',
    spatialPreset3d: 'فضایی سه‌بعدی',
    spatialPresetOff: 'خاموش / خام',
    advancedEqToggle: 'اکولایزر تمام‌صفحه',
    openEqualizerBtn: 'باز کردن اکولایزر تمام‌صفحه',
    eqEnabledLabel: 'اکولایزر اصلی',
    eqResetBtn: 'بازنشانی',
    eqBassBoost: 'تقویت بیس',
    eqVirtualizer: 'فضاسازی سه‌بعدی',
    eqPresets: {
      normal: 'عادی',
      'bass-boost': 'تقویت بیس',
      pop: 'پاپ',
      rock: 'راک',
      jazz: 'جاز',
      classical: 'کلاسیک',
      custom: 'سفارشی',
    },

    turntableSection: 'فیزیک گرامافون و لمس',
    platterSpeedLabel: 'سرعت چرخش صفحه',
    tonearmPauseLabel: 'رفتار بازو هنگام توقف',
    tonearmReturn: 'بازگشت به استراحت',
    tonearmLift: 'بالا رفتن روی شیار',
    hapticsLabel: 'بازخورد لمسی ظریف',
    hapticsHint: 'لرزش ملایم هنگام لمس دکمه‌ها',

    audioPlaybackSection: 'پخش صدا و فیلتر کتابخانه',
    smoothFadeLabel: 'محو نرم صدا',
    smoothFadeHint: 'کاهش تدریجی صدا هنگام توقف و تایمر خواب',
    autoPlayNextLabel: 'پخش خودکار آهنگ بعدی',
    autoPlayNextHint: 'ادامه خودکار صف پخش پس از پایان آهنگ',
    gaplessLabel: 'پخش بدون مکث',
    gaplessHint: 'حذف سکوت میان آهنگ‌های متوالی یک آلبوم',
    filterSection: 'فیلتر کلیپ‌های کوتاه و پوشه‌ها',
    shortClipsLabel: 'نادیده گرفتن کلیپ‌های کوتاه زیر',
    shortClipsHint: 'پنهان کردن خودکار ویس‌ها و صداهای کوتاه',
    filterOff: 'خاموش',
    under5s: '۵ ثانیه',
    under15s: '۱۵ ثانیه',
    under30s: '۳۰ ثانیه',
    under60s: '۶۰ ثانیه',
    hiddenFoldersLabel: 'پوشه‌های پنهان',
    hiddenFoldersHint: 'جلوگیری از نمایش ویس‌های پیام‌رسان‌ها در لیست موزیک',
    addFolderPlaceholder: 'نام پوشه (مثلاً VoiceNotes)',
    addFolderBtn: 'افزودن',
    hiddenTracksNotice: 'مورد با فیلتر پنهان شد',

    performanceSection: 'عملکرد و دستگاه‌های ضعیف‌تر',
    performanceLabel: 'پروفایل پردازش گرافیکی',
    performanceHint: 'تنظیم هوشمند نرخ فریم ویژوالایزر بر اساس رم دستگاه بدون حذف انیمیشن‌های اصلی',
    perfAuto: 'خودکار',
    perfMax: 'حداکثر کیفیت',
    perfLite: 'حالت سبک',
    deviceRamLabel: 'رم شناسایی‌شده',

    tagEditorSection: 'ویرایشگر کاور و مشخصات آهنگ',
    tagEditorEmpty: 'برای ویرایش کاور یا مشخصات، ابتدا حداقل یک آهنگ اضافه کنید.',
    selectTrackLabel: 'انتخاب آهنگ',
    fieldTitle: 'نام آهنگ',
    fieldArtist: 'نام هنرمند',
    fieldAlbum: 'نام آلبوم',
    uploadCustomCover: 'انتخاب کاور جدید',
    saveTagChanges: 'ذخیره تغییرات',
    savedTagNotice: 'مشخصات آهنگ ذخیره شد',
    storageAboutSection: 'حافظه کش کاورها',
    coverCacheLabel: 'حافظه کش کاورها',
    coverCacheHint: 'تصاویر کاور و متادیتای ذخیره‌شده در حافظه',
    clearCacheBtn: 'پاک‌سازی کش',
    cacheClearedNotice: 'حافظه کش کاورها پاک شد',

    aboutSupportSection: 'درباره و پشتیبانی',
    aboutTagline: 'پخش‌کننده موسیقی آفلاین با طراحی استودیویی، تم پویا از رنگ کاور و صفحه گرامافون واقعی.',
    developerLabel: 'توسعه‌یافته توسط',
    developerValue: 'استودیو صوتی سیلون · نسخه ۲.۰',
    reportBugBtn: 'گزارش خطا / تماس با پشتیبانی',
    supportModalTitle: 'پشتیبانی و گزارش خطا',
    supportModalBody:
      'اطلاعات عیب‌یابی دستگاه را کپی کنید یا مستقیماً برای تیم سیلون ایمیل ارسال نمایید.',
    copyDiagnosticsBtn: 'کپی اطلاعات دستگاه',
    diagnosticsCopiedNotice: 'اطلاعات دستگاه کپی شد',
    sendEmailBtn: 'ارسال ایمیل پشتیبانی',
    whatsNewBtn: 'تغییرات نسخه جدید',
    whatsNewTitle: 'تازه‌های سیلون',
    whatsNewItems: [
      'ورود آنی بدون صفحه لودینگ همراه با اسکن خودکار کتابخانه در پس‌زمینه',
      'تم پویای تاریک و روشن بر اساس رنگ کاور با پیش‌نمایش زنده ۳ رنگ',
      'صفحه پخش دوحالته: کاروسل کاور لمسی و گرامافون فلزی واقعی با بازوی متحرک',
      '۵ ویژوالایزر استودیویی، صدای فضایی سه‌بعدی و حالت عملکرد هوشمند',
      'نوتیفیکیشن پخش با دکمه‌های پخش، توقف، بعدی و قبلی',
      'اسکن خودکار موزیک‌های موجود در گوشی — کتابخانه‌تان خودش پر می‌شود',
      'گوگل درایو: وارد کردن آهنگ‌ها و پشتیبان‌گیری از کتابخانه در فضای ابری',
      'اکولایزر تمام‌صفحه ۵ باند با تقویت بیس، ریورب و پریست‌های صوتی',
      'نوار پیشرفت موجی، پشتیبانی از متن هم‌زمان ترانه و انیمیشن‌های روان‌تر',
    ],
    closeBtn: 'بستن',
    nowPlayingDefaultLabel: 'نمای پیش‌فرض صفحه پخش',
    nowPlayingDefaultHint: 'در هر لحظه از نوار بالای صفحه پخش قابل تغییر است',

    dropTitle: 'فایل‌های صوتی را رها کنید',
    dropSubtitle:
      'فایل‌های MP3، FLAC، WAV، M4A یا OGG را رها کنید تا کاورها استخراج و پخش شوند.',
  },
};
