import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'motion/react';
import { Upload } from 'lucide-react';
import {
  AccentPalette,
  Album,
  AppSettings,
  EqState,
  GoogleDriveAudioFile,
  LibraryCategoryId,
  LyricLine,
  NowPlayingMode,
  RepeatMode,
  TabId,
  Track,
  VisualizerStyle,
} from './types/music';
import {
  BOUNCY_SPRING,
  DEFAULT_EQ_STATE,
  DEFAULT_SETTINGS,
  SEEKBAR_STYLE_IDS,
  detectDefaultLanguage,
  resolveLanguage,
  SLEEVE_PALETTES,
  triggerHaptic,
} from './data/catalog';
import { vinylAudioEngine } from './audio/audioEngine';
import {
  applyAccentPaletteToRoot,
  computeRefinedAccentFromRgb,
  DEFAULT_ACCENT_PALETTE,
  extractAccentFromImage,
  hexToRgb,
} from './utils/colorExtract';
import {
  getNextTrackIndex,
  getPrevTrackIndex,
  reorderQueueIds,
  resolvePerformanceProfile,
} from './utils/musicLogic';
import { extractAudioMetadataFromFile } from './utils/id3Parser';
import {
  extractFolderPathFromFile,
  filterTracksByLibraryRules,
  isSupportedAudioFile,
  scanDeviceMusicLibrary,
  ScannedAudioEntry,
} from './utils/localScanner';
import { TRANSLATIONS } from './utils/i18n';
import {
  registerMediaSessionHandlers,
  syncMediaSessionForTrack,
  syncMediaSessionMetadata,
  syncMediaSessionPlaybackState,
  syncMediaSessionPositionState,
} from './utils/mediaSession';
import {
  DriveAuthExpiredError,
  fetchGoogleDriveAudioStream,
  getCachedDriveStream,
  getGoogleDriveAccessToken,
  revokeDriveBlobUrls,
} from './utils/googleDriveAuth';
import { mapDriveFileToTrack } from './utils/googleDriveHelpers';
import { HomeView } from './components/HomeView';
import { ExploreView } from './components/ExploreView';
import { LibraryView } from './components/LibraryView';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { BottomNav } from './components/BottomNav';
import { NowPlayingSheet } from './components/NowPlayingSheet';
import { FullScreenEqualizer } from './components/FullScreenEqualizer';
import { GoogleDriveModal } from './components/GoogleDriveModal';

const SETTINGS_STORAGE_KEY = 'sillon_settings_v3';
const LEGACY_SETTINGS_KEY = 'sillon_settings_v2';
const EQ_STORAGE_KEY = 'sillon_eq_state_v1';

function loadSavedEqState(): EqState {
  if (typeof window === 'undefined') return DEFAULT_EQ_STATE;
  try {
    const raw = window.localStorage.getItem(EQ_STORAGE_KEY);
    if (!raw) return DEFAULT_EQ_STATE;
    const parsed = JSON.parse(raw) as Partial<EqState>;
    return {
      enabled:
        typeof parsed.enabled === 'boolean'
          ? parsed.enabled
          : DEFAULT_EQ_STATE.enabled,
      preset: parsed.preset || DEFAULT_EQ_STATE.preset,
      bands: {
        ...DEFAULT_EQ_STATE.bands,
        ...(parsed.bands || {}),
      },
      bassBoost:
        typeof parsed.bassBoost === 'number'
          ? parsed.bassBoost
          : DEFAULT_EQ_STATE.bassBoost,
      virtualizer:
        typeof parsed.virtualizer === 'number'
          ? parsed.virtualizer
          : DEFAULT_EQ_STATE.virtualizer,
    };
  } catch {
    return DEFAULT_EQ_STATE;
  }
}

const VALID_VISUALIZERS: VisualizerStyle[] = [
  'spectrum-bars',
  'classic-waveform',
  'mirrored-spectrum',
  'silk-wave',
  'led-matrix',
];

function loadSavedSettings(): AppSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw =
      window.localStorage.getItem(SETTINGS_STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (!raw) {
      const lang = detectDefaultLanguage();
      return {
        ...DEFAULT_SETTINGS,
        languagePreference: 'system',
        language: lang,
      };
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings> & {
      nowPlayingMode?: string;
      visualizerStyle?: string;
    };
    const merged: AppSettings = { ...DEFAULT_SETTINGS, ...parsed };

    // Migrate legacy mode / visualizer / seekbar / aura values safely
    const safeMode: NowPlayingMode =
      parsed.nowPlayingMode === 'turntable' ||
      parsed.nowPlayingMode === 'animated-glass'
        ? parsed.nowPlayingMode
        : 'glass-cover';
    merged.nowPlayingMode = safeMode;

    if (
      !VALID_VISUALIZERS.includes(merged.visualizerStyle as VisualizerStyle)
    ) {
      merged.visualizerStyle = 'spectrum-bars';
    }

    if (!SEEKBAR_STYLE_IDS.includes(merged.seekbarStyle)) {
      merged.seekbarStyle = 'wavy-sine';
    }

    if (
      merged.auraIntensity !== 'full' &&
      merged.auraIntensity !== 'subtle' &&
      merged.auraIntensity !== 'minimal'
    ) {
      merged.auraIntensity = 'full';
    }

    if (!merged.languagePreference) {
      merged.languagePreference = merged.languageManuallySet
        ? merged.language
        : 'system';
    }
    merged.language = resolveLanguage(merged.languagePreference);

    return merged;
  } catch {
    return {
      ...DEFAULT_SETTINGS,
      languagePreference: 'system',
      language: detectDefaultLanguage(),
    };
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [selectedLibraryCategory, setSelectedLibraryCategory] =
    useState<LibraryCategoryId | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [activeSourceName, setActiveSourceName] = useState<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(false);
  const [isEqualizerOpen, setIsEqualizerOpen] = useState(false);
  const [isDriveModalOpen, setIsDriveModalOpen] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(loadSavedSettings);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('all');
  const [playbackRate, setPlaybackRate] = useState(1);
  const [sleepMinutesLeft, setSleepMinutesLeft] = useState<number | null>(null);
  const [eqState, setEqState] = useState<EqState>(loadSavedEqState);
  const [outputId, setOutputId] = useState('bluetooth');
  const [accentPalette, setAccentPalette] = useState<AccentPalette>(
    DEFAULT_ACCENT_PALETTE
  );
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const audioUrlsRef = useRef<string[]>([]);
  const coverUrlsRef = useRef<string[]>([]);
  const tabHistoryRef = useRef<TabId[]>([]);
  const hydratingDriveIdsRef = useRef<Set<string>>(new Set());
  const currentTrackIdRef = useRef<string | null>(null);
  currentTrackIdRef.current = currentTrackId;

  const t = TRANSLATIONS[settings.language];

  const isDark =
    settings.appearanceMode === 'dark' ||
    (settings.appearanceMode === 'system' && systemPrefersDark);

  const performanceProfile = useMemo(
    () => resolvePerformanceProfile(settings.performanceMode),
    [settings.performanceMode]
  );

  // Listen for OS dark/light theme changes when Appearance = System
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Sync HTML language & RTL/LTR document direction immediately
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = settings.language;
    document.documentElement.dir = settings.language === 'fa' ? 'rtl' : 'ltr';
  }, [settings.language]);

  // Persist user settings cleanly to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify(settings)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  // Sync audio engine preferences (crossfade/gapless, smooth fade, spatial sound)
  useEffect(() => {
    vinylAudioEngine.setCrossfadeSeconds(
      settings.gaplessPlayback ? 0 : settings.crossfadeSeconds
    );
  }, [settings.crossfadeSeconds, settings.gaplessPlayback]);

  useEffect(() => {
    vinylAudioEngine.setSmoothVolumeFade(settings.smoothVolumeFade);
  }, [settings.smoothVolumeFade]);

  useEffect(() => {
    vinylAudioEngine.setSpatialSound(
      settings.spatialSoundEnabled,
      settings.spatialSoundPreset
    );
  }, [settings.spatialSoundEnabled, settings.spatialSoundPreset]);

  // Apply Voice Note & Folder Filter live across the library
  const { visibleTracks, hiddenCount: hiddenTracksCount } = useMemo(
    () =>
      filterTracksByLibraryRules(
        tracks,
        settings.minTrackDurationSec,
        settings.excludedFolders
      ),
    [tracks, settings.minTrackDurationSec, settings.excludedFolders]
  );

  const visibleAlbums = useMemo(() => {
    const visibleTrackSet = new Set(visibleTracks.map((tr) => tr.id));
    return albums
      .map((alb) => ({
        ...alb,
        trackIds: alb.trackIds.filter((id) => visibleTrackSet.has(id)),
      }))
      .filter((alb) => alb.trackIds.length > 0);
  }, [albums, visibleTracks]);

  const coverCacheBytes = useMemo(
    () => tracks.reduce((sum, tr) => sum + (tr.coverBytes || 0), 0),
    [tracks]
  );

  const trackMap = useMemo(() => {
    const map = new Map<string, Track>();
    for (const tr of visibleTracks) map.set(tr.id, tr);
    return map;
  }, [visibleTracks]);

  const queue = useMemo(
    () =>
      queueIds
        .map((id) => trackMap.get(id))
        .filter((tr): tr is Track => Boolean(tr)),
    [queueIds, trackMap]
  );

  const currentTrack = useMemo(
    () =>
      currentTrackId
        ? trackMap.get(currentTrackId) || visibleTracks[0] || null
        : visibleTracks[0] || null,
    [trackMap, currentTrackId, visibleTracks]
  );

  const showNotice = useCallback((msg: string) => {
    setUploadNotice(msg);
    window.setTimeout(() => setUploadNotice(null), 3000);
  }, []);

  // Dynamic Cover-Art vs Fixed-Color Theme Extraction (Dark & Light modes, smooth ~450ms CSS transitions)
  useEffect(() => {
    let cancelled = false;

    if (settings.colorThemeSource === 'fixed') {
      const [r, g, b] = hexToRgb(settings.fixedThemeHex);
      const fixedPalette = computeRefinedAccentFromRgb(
        r,
        g,
        b,
        undefined,
        0,
        settings.themeIntensity,
        isDark
      );
      setAccentPalette(fixedPalette);
      applyAccentPaletteToRoot(fixedPalette);
      return;
    }

    if (!currentTrack) {
      const basePalette = computeRefinedAccentFromRgb(
        74,
        85,
        143,
        undefined,
        0,
        settings.themeIntensity,
        isDark
      );
      setAccentPalette(basePalette);
      applyAccentPaletteToRoot(basePalette);
      return;
    }

    const album = visibleAlbums.find((a) => a.id === currentTrack.albumId);
    const fallbackHex =
      currentTrack.accentSeedHex || album?.accentHint || '#4A558F';

    extractAccentFromImage(
      currentTrack.coverUrl,
      fallbackHex,
      currentTrack.moodShiftDeg || 0,
      settings.themeIntensity,
      isDark
    ).then((palette) => {
      if (!cancelled) {
        setAccentPalette(palette);
        applyAccentPaletteToRoot(palette);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    currentTrack?.id,
    currentTrack?.coverUrl,
    currentTrack?.albumId,
    currentTrack?.moodShiftDeg,
    currentTrack?.accentSeedHex,
    visibleAlbums,
    settings.themeIntensity,
    settings.colorThemeSource,
    settings.fixedThemeHex,
    isDark,
  ]);

  const incrementPlayCount = useCallback((trackId: string) => {
    setTracks((prev) =>
      prev.map((tr) =>
        tr.id === trackId ? { ...tr, playCount: (tr.playCount || 0) + 1 } : tr
      )
    );
  }, []);

  const hydrateDriveTrack = useCallback(
    async (track: Track, explicitToken?: string) => {
      if (!track.isGoogleDrive || !track.driveFileId) return;
      const driveFileId = track.driveFileId;
      if (hydratingDriveIdsRef.current.has(driveFileId)) return;

      const token = explicitToken || getGoogleDriveAccessToken();
      const cached = getCachedDriveStream(driveFileId);
      if (!cached && !token) {
        showNotice(t.driveAuthExpiredNotice);
        setIsDriveModalOpen(true);
        setIsPlaying(false);
        return;
      }

      hydratingDriveIdsRef.current.add(driveFileId);
      if (!cached) {
        showNotice(t.driveStreamingNotice);
      }

      try {
        const { blobUrl, blob } = cached
          ? cached
          : await fetchGoogleDriveAudioStream(
              driveFileId,
              track.driveMimeType || 'audio/mpeg',
              token!
            );

        // Extract embedded ID3/MP4/FLAC artwork & tags from the Drive audio blob
        const virtualFile = new File(
          [blob],
          track.fileName || `${track.title}.mp3`,
          { type: blob.type || track.driveMimeType || 'audio/mpeg' }
        );
        const extracted = await extractAudioMetadataFromFile(virtualFile);
        if (extracted.coverUrl) {
          coverUrlsRef.current.push(extracted.coverUrl);
        }

        const measuredDuration = await new Promise<number>((resolve) => {
          let settled = false;
          const finish = (val: number) => {
            if (!settled) {
              settled = true;
              resolve(val);
            }
          };
          const probe = new Audio();
          probe.preload = 'metadata';
          probe.onloadedmetadata = () => {
            finish(
              Number.isFinite(probe.duration) && probe.duration > 0
                ? Math.round(probe.duration)
                : track.duration || 0
            );
          };
          probe.onerror = () => finish(track.duration || 0);
          window.setTimeout(() => finish(track.duration || 0), 2200);
          probe.src = blobUrl;
        });

        const resolvedArtist =
          extracted.artist && extracted.artist !== 'Local Archive'
            ? extracted.artist
            : track.artist;
        const resolvedAlbum =
          extracted.albumTitle && extracted.albumTitle !== 'Single Release'
            ? extracted.albumTitle
            : track.albumTitle || 'Google Drive';

        const hydratedTrack: Track = {
          ...track,
          title: extracted.title || track.title,
          artist: resolvedArtist,
          albumTitle: resolvedAlbum,
          genre:
            extracted.genre && extracted.genre !== 'Local Audio'
              ? extracted.genre
              : track.genre,
          year: extracted.year || track.year,
          duration: measuredDuration > 0 ? measuredDuration : track.duration,
          coverUrl: extracted.coverUrl || track.coverUrl,
          coverBytes: extracted.coverBytes || track.coverBytes,
          audioUrl: blobUrl,
        };

        setTracks((prev) =>
          prev.map((tr) => (tr.id === track.id ? hydratedTrack : tr))
        );

        if (extracted.coverUrl) {
          setAlbums((prev) =>
            prev.map((alb) =>
              alb.id === track.albumId && !alb.coverUrl
                ? { ...alb, coverUrl: extracted.coverUrl }
                : alb
            )
          );
        }

        // If this track is still active, load directly into audioEngine & lock-screen MediaSession
        if (currentTrackIdRef.current === track.id) {
          vinylAudioEngine.loadTrack(hydratedTrack, true);
          vinylAudioEngine.setPlaybackRate(playbackRate);
          vinylAudioEngine.setEqEnabled(eqState.enabled);
          vinylAudioEngine.setEqBands(eqState.bands);
          vinylAudioEngine.setBassAndVirtualizer(
            eqState.bassBoost,
            eqState.virtualizer
          );
          if (hydratedTrack.duration > 0) {
            setDuration(hydratedTrack.duration);
          }
          syncMediaSessionForTrack(
            hydratedTrack,
            true,
            hydratedTrack.duration,
            0,
            playbackRate
          );
        }
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          showNotice(t.driveAuthExpiredNotice);
          setIsDriveModalOpen(true);
        } else {
          showNotice(t.driveErrorNotice);
        }
        setIsPlaying(false);
      } finally {
        hydratingDriveIdsRef.current.delete(driveFileId);
      }
    },
    [
      eqState.bands,
      eqState.bassBoost,
      eqState.enabled,
      eqState.virtualizer,
      playbackRate,
      showNotice,
      t.driveAuthExpiredNotice,
      t.driveErrorNotice,
      t.driveStreamingNotice,
    ]
  );

  // Sync track & playback state into Web Audio engine (supports local files & Google Drive streams)
  useEffect(() => {
    if (!currentTrack) {
      vinylAudioEngine.reset();
      setDuration(0);
      setCurrentTime(0);
      return;
    }

    // Lazily hydrate queued Google Drive tracks when switched to (including from lock-screen Next/Prev)
    if (currentTrack.isGoogleDrive && !currentTrack.audioUrl) {
      vinylAudioEngine.loadTrack(currentTrack, false);
      setDuration(currentTrack.duration);
      setCurrentTime(0);
      void hydrateDriveTrack(currentTrack);
      return;
    }

    if (vinylAudioEngine.getLoadedAudioUrl() !== currentTrack.audioUrl) {
      vinylAudioEngine.loadTrack(currentTrack, isPlaying);
      vinylAudioEngine.setPlaybackRate(playbackRate);
      vinylAudioEngine.setEqEnabled(eqState.enabled);
      vinylAudioEngine.setEqBands(eqState.bands);
      vinylAudioEngine.setBassAndVirtualizer(
        eqState.bassBoost,
        eqState.virtualizer
      );
      setDuration(currentTrack.duration);
      setCurrentTime(0);
      syncMediaSessionForTrack(
        currentTrack,
        isPlaying,
        currentTrack.duration,
        0,
        playbackRate
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrack?.id, currentTrack?.audioUrl]);

  useEffect(() => {
    if (!currentTrack || !currentTrack.audioUrl) return;
    if (isPlaying) {
      vinylAudioEngine.play();
    } else {
      vinylAudioEngine.pause();
    }
  }, [isPlaying, currentTrack?.id, currentTrack?.audioUrl]);

  useEffect(() => {
    vinylAudioEngine.setPlaybackRate(playbackRate);
  }, [playbackRate]);

  useEffect(() => {
    vinylAudioEngine.setEqEnabled(eqState.enabled);
    vinylAudioEngine.setEqBands(eqState.bands);
    vinylAudioEngine.setBassAndVirtualizer(
      eqState.bassBoost,
      eqState.virtualizer
    );
    try {
      window.localStorage.setItem(EQ_STORAGE_KEY, JSON.stringify(eqState));
    } catch {
      // Ignore storage quota errors
    }
  }, [eqState]);

  useEffect(() => {
    return () => {
      vinylAudioEngine.dispose();
      revokeDriveBlobUrls();
      audioUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      coverUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const handleNext = useCallback(() => {
    if (queue.length === 0) return;
    const idx = queue.findIndex((tr) => tr.id === currentTrack?.id);
    const nextIdx = getNextTrackIndex(
      Math.max(0, idx),
      queue.length,
      repeat,
      shuffle
    );
    if (nextIdx === -1) {
      setIsPlaying(false);
      vinylAudioEngine.seek(0);
      setCurrentTime(0);
      return;
    }
    const nextTrack = queue[nextIdx];
    if (nextTrack) {
      incrementPlayCount(nextTrack.id);
      setCurrentTrackId(nextTrack.id);
      setCurrentTime(0);
      setIsPlaying(true);
    }
  }, [queue, currentTrack?.id, repeat, shuffle, incrementPlayCount]);

  const handlePrev = useCallback(() => {
    if (queue.length === 0) return;
    const idx = queue.findIndex((tr) => tr.id === currentTrack?.id);
    const prevIdx = getPrevTrackIndex(Math.max(0, idx), queue.length, currentTime);
    if (prevIdx === idx) {
      vinylAudioEngine.seek(0);
      setCurrentTime(0);
      return;
    }
    const prevTrack = queue[prevIdx];
    if (prevTrack) {
      incrementPlayCount(prevTrack.id);
      setCurrentTrackId(prevTrack.id);
      setCurrentTime(0);
      setIsPlaying(true);
    }
  }, [queue, currentTrack?.id, currentTime, incrementPlayCount]);

  const handleTrackEnded = useCallback(() => {
    if (repeat === 'one') {
      vinylAudioEngine.seek(0);
      setCurrentTime(0);
      vinylAudioEngine.play();
    } else if (settings.autoPlayNext && queue.length > 1) {
      handleNext();
    } else if (repeat === 'all' && queue.length === 1) {
      vinylAudioEngine.seek(0);
      setCurrentTime(0);
      vinylAudioEngine.play();
    } else {
      setIsPlaying(false);
      vinylAudioEngine.seek(0);
      setCurrentTime(0);
    }
  }, [repeat, settings.autoPlayNext, queue.length, handleNext]);

  // Native HTMLAudioElement lifecycle callbacks keep lock-screen & background playback reliable
  // even when mobile browsers throttle window.setInterval while the screen is locked.
  useEffect(() => {
    vinylAudioEngine.setPlaybackCallbacks({
      onEnded: handleTrackEnded,
      onDurationChange: (dur) => {
        setDuration(dur);
        const cur = vinylAudioEngine.getCurrentTime();
        syncMediaSessionPositionState(dur, cur, playbackRate);
      },
      onPlayStateChange: (playing) => {
        setIsPlaying(playing);
        syncMediaSessionPlaybackState(playing, Boolean(currentTrackIdRef.current));
      },
    });
    return () => {
      vinylAudioEngine.setPlaybackCallbacks({});
    };
  }, [handleTrackEnded, playbackRate]);

  // Playback progress polling loop (for smooth foreground scrubber UI updates)
  useEffect(() => {
    if (!isPlaying || !currentTrack) return;
    const timer = window.setInterval(() => {
      const cur = vinylAudioEngine.getCurrentTime();
      const dur = vinylAudioEngine.getDuration();
      setCurrentTime(cur);
      if (dur > 0) setDuration(dur);
    }, 150);

    return () => window.clearInterval(timer);
  }, [isPlaying, currentTrack]);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepMinutesLeft === null) return;
    const id = window.setInterval(() => {
      setSleepMinutesLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          setIsPlaying(false);
          return null;
        }
        return prev - 1;
      });
    }, 60_000);
    return () => window.clearInterval(id);
  }, [sleepMinutesLeft]);

  const pushNavHistoryEntry = useCallback(() => {
    try {
      if (typeof window !== 'undefined' && window.history?.pushState) {
        window.history.pushState({ sillonNav: true }, '');
      }
    } catch {
      // Ignore history API restrictions in sandboxed iframes
    }
  }, []);

  const navigateToTab = useCallback(
    (nextTab: TabId) => {
      if (nextTab === activeTab) return;
      tabHistoryRef.current.push(activeTab);
      if (tabHistoryRef.current.length > 16) {
        tabHistoryRef.current.shift();
      }
      if (nextTab !== 'library') {
        setSelectedLibraryCategory(null);
      }
      setActiveTab(nextTab);
      if (nextTab !== 'home') {
        pushNavHistoryEntry();
      }
    },
    [activeTab, pushNavHistoryEntry]
  );

  const openNowPlaying = useCallback(() => {
    setIsNowPlayingOpen(true);
    pushNavHistoryEntry();
  }, [pushNavHistoryEntry]);

  const openEqualizer = useCallback(() => {
    setIsEqualizerOpen(true);
    pushNavHistoryEntry();
  }, [pushNavHistoryEntry]);

  const handleSelectLibraryCategory = useCallback(
    (cat: LibraryCategoryId | null) => {
      setSelectedLibraryCategory(cat);
      if (cat !== null) {
        pushNavHistoryEntry();
      }
    },
    [pushNavHistoryEntry]
  );

  // Unified Back Navigation handler (shared by BubbleBackButton, browser popstate, & Android hardware back)
  const handleBackNavigation = useCallback(() => {
    if (isDriveModalOpen) {
      setIsDriveModalOpen(false);
      return true;
    }
    if (isEqualizerOpen) {
      setIsEqualizerOpen(false);
      return true;
    }
    if (isNowPlayingOpen) {
      setIsNowPlayingOpen(false);
      return true;
    }
    if (activeTab === 'library' && selectedLibraryCategory !== null) {
      setSelectedLibraryCategory(null);
      return true;
    }
    if (activeTab !== 'home') {
      const prevTab = tabHistoryRef.current.pop() || 'home';
      setActiveTab(prevTab);
      return true;
    }
    return false;
  }, [
    isDriveModalOpen,
    isEqualizerOpen,
    isNowPlayingOpen,
    activeTab,
    selectedLibraryCategory,
  ]);

  // Hook into browser history popstate & Capacitor Android hardware/gesture back button
  useEffect(() => {
    const onPopState = () => {
      handleBackNavigation();
    };
    window.addEventListener('popstate', onPopState);

    let capRemove: (() => void) | undefined;
    try {
      const capApp = (
        window as unknown as {
          Capacitor?: {
            Plugins?: {
              App?: {
                addListener?: (
                  event: string,
                  cb: () => void
                ) => Promise<{ remove: () => void }> | { remove: () => void };
              };
            };
          };
        }
      ).Capacitor?.Plugins?.App;

      if (capApp?.addListener) {
        const res = capApp.addListener('backButton', () => {
          handleBackNavigation();
        });
        if (res && typeof (res as Promise<{ remove: () => void }>).then === 'function') {
          void (res as Promise<{ remove: () => void }>).then((handle) => {
            capRemove = () => handle.remove();
          });
        } else if (res && typeof (res as { remove: () => void }).remove === 'function') {
          capRemove = () => (res as { remove: () => void }).remove();
        }
      }
    } catch {
      // Capacitor App plugin not present on web
    }

    return () => {
      window.removeEventListener('popstate', onPopState);
      capRemove?.();
    };
  }, [handleBackNavigation]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (e.key === 'Escape') {
        if (isDriveModalOpen) {
          setIsDriveModalOpen(false);
        } else if (isEqualizerOpen) {
          setIsEqualizerOpen(false);
        } else if (isNowPlayingOpen) {
          setIsNowPlayingOpen(false);
        }
      } else if (e.code === 'Space' && !isTyping && currentTrack) {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDriveModalOpen, isEqualizerOpen, isNowPlayingOpen, currentTrack]);

  const ingestAudioEntries = useCallback(
    async (entries: ScannedAudioEntry[]) => {
      const validEntries = entries.filter((entry) =>
        isSupportedAudioFile(entry.file.name, entry.file.type)
      );
      if (!validEntries.length) return;

      const addedTracks: Track[] = [];
      const albumGroups = new Map<string, Album>();

      for (let i = 0; i < validEntries.length; i++) {
        const { file, folderPath } = validEntries[i];
        const objectUrl = URL.createObjectURL(file);
        audioUrlsRef.current.push(objectUrl);

        const meta = await extractAudioMetadataFromFile(file);
        if (meta.coverUrl) {
          coverUrlsRef.current.push(meta.coverUrl);
        }

        const measuredDuration = await new Promise<number>((resolve) => {
          let settled = false;
          const finish = (val: number) => {
            if (!settled) {
              settled = true;
              resolve(val);
            }
          };
          const probe = new Audio();
          probe.preload = 'metadata';
          probe.onloadedmetadata = () => {
            finish(
              Number.isFinite(probe.duration) && probe.duration > 0
                ? Math.round(probe.duration)
                : 180
            );
          };
          probe.onerror = () => finish(180);
          window.setTimeout(() => finish(180), 1400);
          probe.src = objectUrl;
        });

        const paletteSeed =
          SLEEVE_PALETTES[(tracks.length + i) % SLEEVE_PALETTES.length];
        const albumKey = `${meta.albumTitle.toLowerCase()}::${meta.artist.toLowerCase()}`;
        const albumId = `alb-${albumKey.replace(/[^a-z0-9]+/g, '-')}`;
        const trackId = `local-${Date.now()}-${i}`;

        const track: Track = {
          id: trackId,
          title: meta.title,
          artist: meta.artist,
          albumId,
          albumTitle: meta.albumTitle,
          genre: meta.genre,
          year: meta.year,
          duration: measuredDuration,
          coverUrl: meta.coverUrl,
          coverBytes: meta.coverBytes,
          fallbackGradient: paletteSeed.gradient,
          accentSeedHex: paletteSeed.hex,
          isFavorite: false,
          isLocalFile: true,
          folderPath,
          fileName: file.name,
          fileSizeBytes: file.size,
          playCount: 0,
          audioUrl: objectUrl,
          addedOrder: tracks.length + i + 1,
          moodShiftDeg: (i % 4) * 11,
          lyrics: [],
        };

        addedTracks.push(track);

        const existingGroup = albumGroups.get(albumId);
        if (existingGroup) {
          existingGroup.trackIds.push(trackId);
          if (!existingGroup.coverUrl && meta.coverUrl) {
            existingGroup.coverUrl = meta.coverUrl;
          }
        } else {
          albumGroups.set(albumId, {
            id: albumId,
            title: meta.albumTitle,
            artist: meta.artist,
            year: meta.year,
            genre: meta.genre,
            coverUrl: meta.coverUrl,
            fallbackGradient: paletteSeed.gradient,
            trackIds: [trackId],
            accentHint: paletteSeed.hex,
            addedOrder: albums.length + albumGroups.size + 1,
            rediscoverNote: 'Local audio library',
          });
        }
      }

      setTracks((prev) => [...addedTracks, ...prev]);
      setAlbums((prev) => {
        const merged = new Map<string, Album>();
        for (const a of prev) {
          merged.set(a.id, { ...a, trackIds: [...a.trackIds] });
        }
        for (const [id, incoming] of albumGroups.entries()) {
          const existing = merged.get(id);
          if (existing) {
            existing.trackIds = [...incoming.trackIds, ...existing.trackIds];
            if (!existing.coverUrl && incoming.coverUrl) {
              existing.coverUrl = incoming.coverUrl;
            }
          } else {
            merged.set(id, incoming);
          }
        }
        return Array.from(merged.values());
      });

      setQueueIds((prev) => [...addedTracks.map((tr) => tr.id), ...prev]);
      setCurrentTrackId(addedTracks[0].id);
      setActiveSourceName(null);
      setCurrentTime(0);
      setIsPlaying(true);

      showNotice(
        addedTracks.length === 1
          ? `“${addedTracks[0].title}”`
          : `+${addedTracks.length}`
      );
    },
    [tracks.length, albums.length, showNotice]
  );

  const ingestLocalFileList = useCallback(
    async (fileList: FileList | File[]) => {
      const entries: ScannedAudioEntry[] = Array.from(fileList).map((file) => ({
        file,
        folderPath: extractFolderPathFromFile(file),
      }));
      await ingestAudioEntries(entries);
    },
    [ingestAudioEntries]
  );

  // Stream & queue selected audio files (MP3, WAV, FLAC, M4A) from Google Drive
  const handleSelectDriveFiles = useCallback(
    (selectedFiles: GoogleDriveAudioFile[], accessToken: string) => {
      if (!selectedFiles.length) return;

      const existingById = new Map(tracks.map((tr) => [tr.id, tr]));
      const preparedTracks: Track[] = [];
      const brandNewTracks: Track[] = [];

      selectedFiles.forEach((file, idx) => {
        const expectedId = `gdrive-${file.id}`;
        const existing = existingById.get(expectedId);
        if (existing) {
          preparedTracks.push(existing);
        } else {
          const cached = getCachedDriveStream(file.id);
          const mapped = mapDriveFileToTrack(
            file,
            tracks.length + idx,
            cached?.blobUrl || ''
          );
          preparedTracks.push(mapped);
          brandNewTracks.push(mapped);
        }
      });

      if (brandNewTracks.length > 0) {
        setTracks((prev) => [...brandNewTracks, ...prev]);
        setAlbums((prev) => {
          const driveAlbumId = 'alb-google-drive';
          const existingAlbum = prev.find((a) => a.id === driveAlbumId);
          const newTrackIds = brandNewTracks.map((tr) => tr.id);
          if (existingAlbum) {
            return prev.map((a) =>
              a.id === driveAlbumId
                ? {
                    ...a,
                    trackIds: [
                      ...newTrackIds,
                      ...a.trackIds.filter((id) => !newTrackIds.includes(id)),
                    ],
                  }
                : a
            );
          }
          const seed = SLEEVE_PALETTES[0];
          const driveAlbum: Album = {
            id: driveAlbumId,
            title: 'Google Drive',
            artist: 'Cloud Audio',
            year: new Date().getFullYear(),
            genre: 'Stream',
            coverUrl: '',
            fallbackGradient: seed.gradient,
            trackIds: newTrackIds,
            accentHint: seed.hex,
            addedOrder: prev.length + 1,
            rediscoverNote: 'Streamed from Google Drive',
          };
          return [driveAlbum, ...prev];
        });
      }

      const selectedTrackIds = preparedTracks.map((tr) => tr.id);
      setQueueIds((prev) => [
        ...selectedTrackIds,
        ...prev.filter((id) => !selectedTrackIds.includes(id)),
      ]);
      const firstTrack = preparedTracks[0];
      setActiveSourceName(t.driveSourceLabel);
      setCurrentTrackId(firstTrack.id);
      setCurrentTime(0);
      setIsPlaying(true);

      if (!firstTrack.audioUrl) {
        void hydrateDriveTrack(firstTrack, accessToken);
      } else {
        vinylAudioEngine.loadTrack(firstTrack, true);
        syncMediaSessionForTrack(
          firstTrack,
          true,
          firstTrack.duration,
          0,
          playbackRate
        );
      }
    },
    [tracks, t.driveSourceLabel, hydrateDriveTrack, playbackRate]
  );

  // Instant launch directly into Home + silent background auto-scan on mount (ZERO blocking splash screen)
  useEffect(() => {
    let active = true;
    void scanDeviceMusicLibrary({ autoLaunch: true }).then((result) => {
      if (active && result.entries.length > 0) {
        void ingestAudioEntries(result.entries);
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hybrid Scan Device Music button handler (Native Capacitor -> Web Directory Picker -> Fallback input)
  const handleScanDeviceMusic = useCallback(async () => {
    setIsScanning(true);
    try {
      const result = await scanDeviceMusicLibrary({ autoLaunch: false });
      if (result.entries.length > 0) {
        await ingestAudioEntries(result.entries);
      } else if (result.source === 'fallback-needed') {
        folderInputRef.current?.click();
      }
    } finally {
      setIsScanning(false);
    }
  }, [ingestAudioEntries]);

  const handlePlayTrack = useCallback(
    (track: Track, sourceLabel?: string) => {
      triggerHaptic(settings.hapticFeedback, 8);
      if (currentTrack?.id === track.id) {
        setIsPlaying((p) => !p);
        return;
      }
      if (!queueIds.includes(track.id)) {
        setQueueIds((prev) => [track.id, ...prev]);
      }
      if (sourceLabel) setActiveSourceName(sourceLabel);
      incrementPlayCount(track.id);
      setCurrentTrackId(track.id);
      setCurrentTime(0);
      setIsPlaying(true);
    },
    [currentTrack?.id, queueIds, settings.hapticFeedback, incrementPlayCount]
  );

  const handlePlayTrackList = useCallback(
    (list: Track[], sourceLabel: string, shuffleMode = false) => {
      if (list.length === 0) return;
      triggerHaptic(settings.hapticFeedback, 10);
      const ordered = shuffleMode
        ? [...list].sort(() => Math.random() - 0.5)
        : list;
      setShuffle(shuffleMode);
      setQueueIds(ordered.map((tr) => tr.id));
      setActiveSourceName(sourceLabel);
      incrementPlayCount(ordered[0].id);
      setCurrentTrackId(ordered[0].id);
      setCurrentTime(0);
      setIsPlaying(true);
    },
    [settings.hapticFeedback, incrementPlayCount]
  );

  const handlePlayAlbum = useCallback(
    (album: Album) => {
      const albumTracks = visibleTracks.filter((tr) => tr.albumId === album.id);
      if (!albumTracks.length) return;
      if (currentTrack?.albumId === album.id && isPlaying) {
        setIsPlaying(false);
        return;
      }
      setQueueIds(albumTracks.map((tr) => tr.id));
      setActiveSourceName(album.title);
      incrementPlayCount(albumTracks[0].id);
      setCurrentTrackId(albumTracks[0].id);
      setCurrentTime(0);
      setIsPlaying(true);
    },
    [visibleTracks, currentTrack?.albumId, isPlaying, incrementPlayCount]
  );

  const handleToggleFavorite = useCallback(
    (trackId: string) => {
      triggerHaptic(settings.hapticFeedback, 8);
      setTracks((prev) =>
        prev.map((tr) =>
          tr.id === trackId ? { ...tr, isFavorite: !tr.isFavorite } : tr
        )
      );
    },
    [settings.hapticFeedback]
  );

  const handleUpdateTrackLyrics = useCallback(
    (trackId: string, lyrics: LyricLine[]) => {
      setTracks((prev) =>
        prev.map((tr) => (tr.id === trackId ? { ...tr, lyrics } : tr))
      );
    },
    []
  );

  const handleUpdateTrackMeta = useCallback(
    (
      trackId: string,
      updates: {
        title: string;
        artist: string;
        albumTitle: string;
        coverUrl?: string;
        coverBytes?: number;
      }
    ) => {
      if (updates.coverUrl) {
        coverUrlsRef.current.push(updates.coverUrl);
      }
      setTracks((prev) =>
        prev.map((tr) =>
          tr.id === trackId
            ? {
                ...tr,
                title: updates.title,
                artist: updates.artist,
                albumTitle: updates.albumTitle,
                ...(updates.coverUrl
                  ? {
                      coverUrl: updates.coverUrl,
                      coverBytes: updates.coverBytes ?? tr.coverBytes,
                    }
                  : {}),
              }
            : tr
        )
      );
      setAlbums((prev) =>
        prev.map((alb) =>
          alb.trackIds.includes(trackId)
            ? {
                ...alb,
                title: updates.albumTitle,
                artist: updates.artist,
                ...(updates.coverUrl ? { coverUrl: updates.coverUrl } : {}),
              }
            : alb
        )
      );
      showNotice(t.savedTagNotice);
    },
    [showNotice, t.savedTagNotice]
  );

  const handleClearCoverCache = useCallback(() => {
    coverUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    coverUrlsRef.current = [];
    setTracks((prev) =>
      prev.map((tr) => ({ ...tr, coverUrl: '', coverBytes: 0 }))
    );
    setAlbums((prev) => prev.map((alb) => ({ ...alb, coverUrl: '' })));
    showNotice(t.cacheClearedNotice);
  }, [showNotice, t.cacheClearedNotice]);

  const handleShareTrack = useCallback(
    async (track: Track) => {
      const shareText = `${track.title} — ${track.artist} (${track.albumTitle})`;
      try {
        if (typeof navigator !== 'undefined' && navigator.share) {
          await navigator.share({
            title: track.title,
            text: shareText,
          });
          return;
        }
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
          await navigator.clipboard.writeText(shareText);
        }
        showNotice(t.shareCopiedNotice);
      } catch {
        showNotice(t.shareCopiedNotice);
      }
    },
    [showNotice, t.shareCopiedNotice]
  );

  const handleSeek = useCallback(
    (seconds: number) => {
      vinylAudioEngine.seek(seconds);
      setCurrentTime(seconds);
      const dur = vinylAudioEngine.getDuration() || duration;
      if (dur > 0) {
        syncMediaSessionPositionState(dur, seconds, playbackRate);
      }
    },
    [duration, playbackRate]
  );

  const handleStop = useCallback(() => {
    vinylAudioEngine.stop();
    setIsPlaying(false);
    setCurrentTime(0);
    const dur = vinylAudioEngine.getDuration() || duration;
    if (dur > 0) {
      syncMediaSessionPositionState(dur, 0, playbackRate);
    }
  }, [duration, playbackRate]);

  // Dynamic Android Lock Screen & Notification Media Controls (Web MediaSession API)
  useEffect(() => {
    syncMediaSessionMetadata(currentTrack);
  }, [
    currentTrack?.id,
    currentTrack?.title,
    currentTrack?.artist,
    currentTrack?.albumTitle,
    currentTrack?.coverUrl,
  ]);

  useEffect(() => {
    syncMediaSessionPlaybackState(isPlaying, Boolean(currentTrack));
  }, [isPlaying, currentTrack]);

  useEffect(() => {
    if (!currentTrack || duration <= 0) return;
    syncMediaSessionPositionState(duration, currentTime, playbackRate);
  }, [
    currentTrack?.id,
    duration,
    Math.floor(currentTime),
    playbackRate,
    isPlaying,
  ]);

  useEffect(() => {
    return registerMediaSessionHandlers({
      onPlay: () => {
        if (currentTrack) setIsPlaying(true);
      },
      onPause: () => setIsPlaying(false),
      onStop: handleStop,
      onNextTrack: handleNext,
      onPreviousTrack: handlePrev,
      onSeekTo: (timeSeconds) => handleSeek(timeSeconds),
      onSeekBy: (delta) => {
        const cur = vinylAudioEngine.getCurrentTime();
        const dur = vinylAudioEngine.getDuration() || duration;
        handleSeek(Math.max(0, Math.min(dur, cur + delta)));
      },
    });
  }, [currentTrack, duration, handleNext, handlePrev, handleSeek, handleStop]);

  const handleCycleRepeat = useCallback(() => {
    setRepeat((prev) =>
      prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'
    );
  }, []);

  const handleUpdateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isDraggingFile) setIsDraggingFile(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget === e.target) {
      setIsDraggingFile(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void ingestLocalFileList(e.dataTransfer.files);
    }
  };

  const progressRatio = duration > 0 ? currentTime / duration : 0;

  return (
    <LayoutGroup>
      <div
        className="min-h-screen relative overflow-x-hidden accent-transition"
        style={{ backgroundColor: 'var(--canvas)', color: 'var(--ink)' }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        data-active-accent={accentPalette.accent}
        data-active-canvas={accentPalette.canvasBg}
        data-active-surface={accentPalette.cardSurface}
        data-app-lang={settings.language}
        data-theme-mode={isDark ? 'dark' : 'light'}
      >
        {/* Subtle Cover-Tinted Ambient Top Wash (GPU-light gradient, zero full-screen blur) */}
        <div
          className="pointer-events-none fixed top-0 inset-x-0 h-[340px] -z-0 opacity-90 accent-transition"
          style={{
            background: isDark
              ? `radial-gradient(ellipse 85% 65% at 50% -12%, rgba(${accentPalette.rgb.join(',')}, 0.22) 0%, transparent 72%)`
              : `radial-gradient(ellipse 85% 65% at 50% -12%, rgba(${accentPalette.rgb.join(',')}, 0.16) 0%, transparent 72%)`,
          }}
          aria-hidden="true"
        />

        {/* Hidden Multi-File Picker (MP3 / FLAC / WAV / M4A / OGG) */}
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,.mp3,.flac,.wav,.m4a,.ogg,.aac,.opus"
          multiple
          className="hidden"
          data-testid="audio-file-input"
          aria-label="Import local audio files input"
          onChange={(e) => {
            if (e.target.files?.length) {
              void ingestLocalFileList(e.target.files);
              e.target.value = '';
            }
          }}
        />

        {/* Hidden Folder Picker */}
        <input
          ref={folderInputRef}
          type="file"
          accept="audio/*,.mp3,.flac,.wav,.m4a,.ogg,.aac,.opus"
          multiple
          {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
          className="hidden"
          data-testid="audio-folder-input"
          aria-label="Import local audio folder input"
          onChange={(e) => {
            if (e.target.files?.length) {
              void ingestLocalFileList(e.target.files);
              e.target.value = '';
            }
          }}
        />

        {/* Main Responsive Content Canvas */}
        <main className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-4 sm:pt-6 pb-32">
          <motion.div
            key={`tab-${activeTab}`}
            initial={{ opacity: 0.45, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={BOUNCY_SPRING}
          >
            {activeTab === 'home' && (
              <HomeView
                albums={visibleAlbums}
                tracks={visibleTracks}
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                accentPalette={accentPalette}
                t={t}
                onPlayAlbum={handlePlayAlbum}
                onPlayTrack={handlePlayTrack}
                onPlayTrackList={handlePlayTrackList}
                onToggleFavorite={handleToggleFavorite}
                onOpenSearch={() => navigateToTab('search')}
                onOpenAlbumsFolders={() => {
                  setSelectedLibraryCategory('albums');
                  navigateToTab('library');
                }}
                onTriggerUploadFiles={() => fileInputRef.current?.click()}
                onTriggerUploadFolder={() => folderInputRef.current?.click()}
              />
            )}

            {activeTab === 'explore' && (
              <ExploreView
                tracks={visibleTracks}
                albums={visibleAlbums}
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                t={t}
                onBack={handleBackNavigation}
                onPlayTrack={handlePlayTrack}
                onPlayAlbum={handlePlayAlbum}
                onToggleFavorite={handleToggleFavorite}
                onTriggerUploadFiles={() => fileInputRef.current?.click()}
              />
            )}

            {activeTab === 'library' && (
              <LibraryView
                tracks={visibleTracks}
                albums={visibleAlbums}
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                isScanning={isScanning}
                selectedCategory={selectedLibraryCategory}
                t={t}
                onBack={handleBackNavigation}
                onSelectCategory={handleSelectLibraryCategory}
                onPlayTrack={handlePlayTrack}
                onPlayAlbum={handlePlayAlbum}
                onToggleFavorite={handleToggleFavorite}
                onScanDeviceMusic={() => void handleScanDeviceMusic()}
                onTriggerUpload={() => fileInputRef.current?.click()}
                onOpenGoogleDrive={() => {
                  triggerHaptic(settings.hapticFeedback, 8);
                  setIsDriveModalOpen(true);
                  pushNavHistoryEntry();
                }}
              />
            )}

            {activeTab === 'search' && (
              <SearchView
                tracks={visibleTracks}
                albums={visibleAlbums}
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                t={t}
                onBack={handleBackNavigation}
                onPlayTrack={handlePlayTrack}
                onPlayAlbum={handlePlayAlbum}
                onToggleFavorite={handleToggleFavorite}
                onTriggerUploadFiles={() => fileInputRef.current?.click()}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                settings={settings}
                allTracks={tracks}
                albumsCount={visibleAlbums.length}
                hiddenTracksCount={hiddenTracksCount}
                coverCacheBytes={coverCacheBytes}
                isScanning={isScanning}
                isPlaying={isPlaying}
                accentPalette={accentPalette}
                eqState={eqState}
                outputId={outputId}
                performance={performanceProfile}
                t={t}
                onBack={handleBackNavigation}
                onOpenEqualizer={openEqualizer}
                onUpdateSettings={handleUpdateSettings}
                onUpdateTrackMeta={handleUpdateTrackMeta}
                onClearCoverCache={handleClearCoverCache}
                onScanDeviceMusic={() => void handleScanDeviceMusic()}
                onTriggerUploadFiles={() => fileInputRef.current?.click()}
                onShowNotice={showNotice}
              />
            )}
          </motion.div>
        </main>

        {/* Status Toast above bottom bar */}
        <AnimatePresence>
          {uploadNotice && (
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.94 }}
              transition={BOUNCY_SPRING}
              role="status"
              className="fixed left-1/2 -translate-x-1/2 bottom-[106px] z-50 pointer-events-none px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white shadow-lg whitespace-nowrap"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              {uploadNotice}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Drag & Drop Audio Overlay */}
        <AnimatePresence>
          {isDraggingFile && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-6"
              style={{ backgroundColor: 'rgba(10, 12, 18, 0.72)' }}
            >
              <div className="vinyl-card max-w-md w-full p-10 text-center border-2 border-dashed border-[var(--accent)] space-y-3">
                <div
                  className="w-16 h-16 rounded-full mx-auto flex items-center justify-center text-white"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  <Upload className="w-7 h-7" />
                </div>
                <h2
                  className="font-serif text-2xl font-semibold"
                  style={{ color: 'var(--ink)' }}
                >
                  {t.dropTitle}
                </h2>
                <p
                  className="text-sm"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {t.dropSubtitle}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 4-Tab Curved Elevated Center-Notch Bottom Navigation (Zero Duplicate Mini-Player) */}
        <div className="fixed bottom-0 inset-x-0 z-40 pointer-events-none px-3 sm:px-6 pb-3 sm:pb-5 pt-2">
          <div className="w-full max-w-[490px] mx-auto pointer-events-auto">
            <BottomNav
              activeTab={activeTab}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              progressRatio={progressRatio}
              accentPalette={accentPalette}
              t={t}
              onSelectTab={(tab) => {
                triggerHaptic(settings.hapticFeedback, 6);
                navigateToTab(tab);
              }}
              onOpenNowPlaying={() => {
                triggerHaptic(settings.hapticFeedback, 10);
                if (currentTrack) {
                  openNowPlaying();
                } else {
                  fileInputRef.current?.click();
                }
              }}
            />
          </div>
        </div>

        {/* Upgraded Dual-View Now Playing Sheet (Cover Carousel + Realistic Vinyl Turntable) */}
        <NowPlayingSheet
          isOpen={isNowPlayingOpen}
          track={currentTrack}
          queue={queue}
          sourceName={activeSourceName || t.playlistSourceDefault}
          isPlaying={isPlaying}
          currentTime={currentTime}
          duration={duration}
          shuffle={shuffle}
          repeat={repeat}
          playbackRate={playbackRate}
          sleepMinutesLeft={sleepMinutesLeft}
          eqEnabled={eqState.enabled}
          outputId={outputId}
          accentPalette={accentPalette}
          settings={settings}
          performance={performanceProfile}
          t={t}
          onClose={() => setIsNowPlayingOpen(false)}
          onOpenEqualizer={openEqualizer}
          onChangeMode={(mode) =>
            handleUpdateSettings({ nowPlayingMode: mode })
          }
          onChangeSeekbarStyle={(seekbarStyle) =>
            handleUpdateSettings({ seekbarStyle })
          }
          onChangeVisualizerStyle={(visualizerStyle) =>
            handleUpdateSettings({ visualizerStyle })
          }
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onNext={handleNext}
          onPrev={handlePrev}
          onSeek={handleSeek}
          onToggleShuffle={() => setShuffle((s) => !s)}
          onCycleRepeat={handleCycleRepeat}
          onToggleFavorite={handleToggleFavorite}
          onSelectTrack={(tr) => {
            incrementPlayCount(tr.id);
            setCurrentTrackId(tr.id);
            setCurrentTime(0);
            setIsPlaying(true);
          }}
          onReorderQueue={(fromIndex, toIndex) => {
            const visibleIds = queue.map((tr) => tr.id);
            const reorderedVisible = reorderQueueIds(
              visibleIds,
              fromIndex,
              toIndex
            );
            const visibleSet = new Set(visibleIds);
            setQueueIds((prev) => [
              ...reorderedVisible,
              ...prev.filter((id) => !visibleSet.has(id)),
            ]);
          }}
          onSetPlaybackRate={setPlaybackRate}
          onSetSleepTimer={setSleepMinutesLeft}
          onSelectOutput={setOutputId}
          onUpdateTrackLyrics={handleUpdateTrackLyrics}
          onShareTrack={(tr) => void handleShareTrack(tr)}
        />

        {/* Dedicated Full-Screen, Touch-Friendly Equalizer */}
        <FullScreenEqualizer
          isOpen={isEqualizerOpen}
          eqState={eqState}
          accentPalette={accentPalette}
          hapticFeedback={settings.hapticFeedback}
          t={t}
          onClose={() => setIsEqualizerOpen(false)}
          onChangeEqState={setEqState}
        />

        {/* Google Drive Audio Picker & Stream Connector */}
        <GoogleDriveModal
          isOpen={isDriveModalOpen}
          t={t}
          onClose={() => setIsDriveModalOpen(false)}
          onSelectDriveFiles={handleSelectDriveFiles}
        />
      </div>
    </LayoutGroup>
  );
}
