import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'motion/react';
import { Upload } from 'lucide-react';
import {
  AccentPalette,
  Album,
  AppSettings,
  EqBands,
  EqState,
  LibraryCategoryId,
  LyricLine,
  RepeatMode,
  TabId,
  Track,
} from './types/music';
import {
  BOUNCY_SPRING,
  DEFAULT_SETTINGS,
  detectDefaultLanguage,
  EQ_PRESETS,
  SLEEVE_PALETTES,
} from './data/catalog';
import { vinylAudioEngine } from './audio/audioEngine';
import {
  applyAccentPaletteToRoot,
  computeRefinedAccentFromRgb,
  DEFAULT_ACCENT_PALETTE,
  extractAccentFromImage,
} from './utils/colorExtract';
import { setNativeNotificationPalette } from './utils/nativeNotification';
import {
  getNextTrackIndex,
  getPrevTrackIndex,
  resolvePerformanceProfile,
} from './utils/musicLogic';
import { extractAudioMetadataFromFile } from './utils/id3Parser';
import {
  convertCapacitorUri,
  extractFolderPathFromFile,
  filterTracksByLibraryRules,
  isCapacitorNative,
  isSupportedAudioFile,
  loadNativeArtwork,
  scanDeviceMusicLibrary,
  ScannedAudioEntry,
} from './utils/localScanner';
import { TRANSLATIONS } from './utils/i18n';
import {
  getGoogleDriveCurrentUser,
  listGoogleDriveAudioFiles,
  signInWithGoogleDrive,
} from './utils/googleDriveAuth';
import { mapDriveFileToTrack } from './utils/googleDriveHelpers';
import {
  registerMediaSessionHandlers,
  syncMediaSessionMetadata,
  syncMediaSessionPlaybackState,
  syncMediaSessionPositionState,
} from './utils/mediaSession';
import { HomeView } from './components/HomeView';
import { ExploreView } from './components/ExploreView';
import { LibraryView } from './components/LibraryView';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { MiniPlayer } from './components/MiniPlayer';
import { BottomNav } from './components/BottomNav';
import { NowPlayingSheet } from './components/NowPlayingSheet';
import { StartupSplash } from './components/StartupSplash';

const SETTINGS_STORAGE_KEY = 'sillon_settings_v2';

function loadSavedSettings(): AppSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_SETTINGS,
        language: detectDefaultLanguage(),
      };
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const merged: AppSettings = { ...DEFAULT_SETTINGS, ...parsed };
    if (!merged.languageManuallySet) {
      merged.language = detectDefaultLanguage();
    }
    return merged;
  } catch {
    return {
      ...DEFAULT_SETTINGS,
      language: detectDefaultLanguage(),
    };
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [tracks, setTracks] = useState<Track[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [trackDirection, setTrackDirection] = useState<1 | -1>(1);
  const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  const [settings, setSettings] = useState<AppSettings>(loadSavedSettings);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('all');
  const [playbackRate, setPlaybackRate] = useState(1);
  const [sleepMinutesLeft, setSleepMinutesLeft] = useState<number | null>(null);
  const [eqBands, setEqBands] = useState<EqBands>(EQ_PRESETS['Warm Analog']);
  const [outputId, setOutputId] = useState('builtin');
  const [libraryCategory, setLibraryCategory] = useState<LibraryCategoryId | null>(null);
  const [eqState, setEqState] = useState<EqState>({
    enabled: false,
    preset: 'custom',
    bands: EQ_PRESETS['Warm Analog'],
    bassBoost: 0,
    virtualizer: 0,
  });
  const [driveConnectedEmail, setDriveConnectedEmail] = useState<string | null>(null);
  const performance = useMemo(
    () => resolvePerformanceProfile(settings.performanceMode),
    [settings.performanceMode]
  );
  const [accentPaletteState, setAccentPalette] = useState<AccentPalette>(
    DEFAULT_ACCENT_PALETTE
  );
  // Hard safety net: never let an undefined palette reach the tree (prevents white screen)
  const accentPalette = accentPaletteState ?? DEFAULT_ACCENT_PALETTE;
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const audioUrlsRef = useRef<string[]>([]);
  const coverUrlsRef = useRef<string[]>([]);
  const knownNativeIdsRef = useRef<Set<string>>(new Set());
  // Where to read each device track's embedded cover from (native MediaStore item)
  const nativeArtSourcesRef = useRef<
    Map<string, { contentUri: string; filePath: string; albumArtUri: string }>
  >(new Map());
  const artAttemptedRef = useRef<Set<string>>(new Set());

  const t = TRANSLATIONS[settings.language];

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

  // Sync crossfade setting to audio engine
  useEffect(() => {
    vinylAudioEngine.setCrossfadeSeconds(settings.crossfadeSeconds);
  }, [settings.crossfadeSeconds]);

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
    window.setTimeout(() => setUploadNotice(null), 3200);
  }, []);

  // Dynamic 3-color palette morphing from active cover art
  useEffect(() => {
    let cancelled = false;

    const resolveIsDark = () => {
      if (settings.appearanceMode === 'dark') return true;
      if (settings.appearanceMode === 'light') return false;
      return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
    };
    const isDark = resolveIsDark();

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
  ]);

  // Sync track & playback state into Web Audio engine
  useEffect(() => {
    if (!currentTrack) {
      vinylAudioEngine.reset();
      setDuration(0);
      setCurrentTime(0);
      return;
    }
    vinylAudioEngine.loadTrack(currentTrack, isPlaying);
    vinylAudioEngine.setPlaybackRate(playbackRate);
    vinylAudioEngine.setEqBands(eqBands);
    setDuration(currentTrack.duration);
    setCurrentTime(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrack?.id]);

  useEffect(() => {
    if (!currentTrack) return;
    if (isPlaying) {
      vinylAudioEngine.play();
    } else {
      vinylAudioEngine.pause();
    }
  }, [isPlaying, currentTrack]);

  useEffect(() => {
    vinylAudioEngine.setPlaybackRate(playbackRate);
  }, [playbackRate]);

  useEffect(() => {
    vinylAudioEngine.setEqBands(eqBands);
  }, [eqBands]);

  useEffect(() => {
    return () => {
      vinylAudioEngine.dispose();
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
      setTrackDirection(1);
      setCurrentTrackId(nextTrack.id);
      setCurrentTime(0);
      setIsPlaying(true);
    }
  }, [queue, currentTrack?.id, repeat, shuffle]);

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
      setTrackDirection(-1);
      setCurrentTrackId(prevTrack.id);
      setCurrentTime(0);
      setIsPlaying(true);
    }
  }, [queue, currentTrack?.id, currentTime]);

  // Playback progress polling loop
  useEffect(() => {
    if (!isPlaying || !currentTrack) return;
    const timer = window.setInterval(() => {
      const cur = vinylAudioEngine.getCurrentTime();
      const dur = vinylAudioEngine.getDuration();
      setCurrentTime(cur);
      if (dur > 0) setDuration(dur);

      if (cur >= dur && dur > 0) {
        if (repeat === 'one' || queue.length <= 1) {
          vinylAudioEngine.seek(0);
          setCurrentTime(0);
        } else {
          handleNext();
        }
      }
    }, 150);

    return () => window.clearInterval(timer);
  }, [isPlaying, currentTrack, repeat, queue.length, handleNext]);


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

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (e.key === 'Escape' && isNowPlayingOpen) {
        setIsNowPlayingOpen(false);
      } else if (e.code === 'Space' && !isTyping && currentTrack) {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isNowPlayingOpen, currentTrack]);

  const ingestAudioEntries = useCallback(
    async (entries: ScannedAudioEntry[], options: { autoPlay?: boolean } = { autoPlay: true }) => {
      const validEntries = entries.filter((entry) =>
        entry.nativeTrack
          ? true
          : entry.file
            ? isSupportedAudioFile(entry.file.name, entry.file.type)
            : false
      );
      if (!validEntries.length) return;

      const addedTracks: Track[] = [];
      const albumGroups = new Map<string, Album>();

      for (let i = 0; i < validEntries.length; i++) {
        const entry = validEntries[i];
        const paletteSeed =
          SLEEVE_PALETTES[(tracks.length + i) % SLEEVE_PALETTES.length];

        if (entry.nativeTrack) {
          const nt = entry.nativeTrack;
          const audioUrl = convertCapacitorUri(nt.filePath || nt.contentUri);
          const albumKey = `${nt.album.toLowerCase()}::${nt.artist.toLowerCase()}`;
          const albumId = `alb-${albumKey.replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')}`;
          const trackId = `native-${nt.id}`;
          nativeArtSourcesRef.current.set(trackId, {
            contentUri: nt.contentUri || '',
            filePath: nt.filePath || '',
            albumArtUri: nt.albumArtUri || '',
          });

          const track: Track = {
            id: trackId,
            title: nt.title,
            artist: nt.artist,
            albumId,
            albumTitle: nt.album,
            genre: 'Local Audio',
            year: nt.year || 2025,
            duration: nt.duration || 180,
            coverUrl: '',
            coverBytes: 0,
            fallbackGradient: paletteSeed.gradient,
            accentSeedHex: paletteSeed.hex,
            isFavorite: false,
            isLocalFile: true,
            folderPath: nt.folderPath,
            audioUrl,
            addedOrder: tracks.length + i + 1,
            moodShiftDeg: (i % 4) * 11,
            lyrics: [],
          };

          addedTracks.push(track);

          const existingGroup = albumGroups.get(albumId);
          if (existingGroup) {
            existingGroup.trackIds.push(trackId);
          } else {
            albumGroups.set(albumId, {
              id: albumId,
              title: nt.album,
              artist: nt.artist,
              year: nt.year || 2025,
              genre: 'Local Audio',
              coverUrl: '',
              fallbackGradient: paletteSeed.gradient,
              trackIds: [trackId],
              accentHint: paletteSeed.hex,
              addedOrder: albums.length + albumGroups.size + 1,
              rediscoverNote: 'Device music library',
            });
          }
          continue;
        }

        const file = entry.file!;
        const folderPath = entry.folderPath;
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

        const albumKey = `${meta.albumTitle.toLowerCase()}::${meta.artist.toLowerCase()}`;
        const albumId = `alb-${albumKey.replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')}`;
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

      setTracks((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const deduped = addedTracks.filter((tr) => !existingIds.has(tr.id));
        return [...deduped, ...prev];
      });
      setAlbums((prev) => {
        const merged = new Map<string, Album>();
        for (const a of prev) {
          merged.set(a.id, { ...a, trackIds: [...a.trackIds] });
        }
        for (const [id, incoming] of albumGroups.entries()) {
          const existing = merged.get(id);
          if (existing) {
            const combinedIds = Array.from(new Set([...incoming.trackIds, ...existing.trackIds]));
            existing.trackIds = combinedIds;
            if (!existing.coverUrl && incoming.coverUrl) {
              existing.coverUrl = incoming.coverUrl;
            }
          } else {
            merged.set(id, incoming);
          }
        }
        return Array.from(merged.values());
      });

      setQueueIds((prev) => Array.from(new Set([...addedTracks.map((tr) => tr.id), ...prev])));
      if (options.autoPlay !== false) {
        setCurrentTrackId(addedTracks[0].id);
        setCurrentTime(0);
        setIsPlaying(true);
      } else {
        setCurrentTrackId((prev) => prev || addedTracks[0].id);
      }

      showNotice(
        addedTracks.length === 1
          ? `“${addedTracks[0].title}”`
          : `+${addedTracks.length}`
      );
    },
    [tracks.length, albums.length, showNotice]
  );

  const ingestRef = useRef(ingestAudioEntries);
  ingestRef.current = ingestAudioEntries;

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

  // Fast 1.6s startup splash fade-out + automatic background music scan on launch
  useEffect(() => {
    let active = true;
    const splashTimer = window.setTimeout(() => {
      if (active) setShowSplash(false);
    }, 1600);

    // Automatic device scan. Runs on launch, retries once if the native bridge
    // wasn't ready, and runs again whenever the app returns to the foreground
    // (e.g. after the user granted the audio permission in Android settings, or
    // downloaded new songs) so the library always stays in sync by itself.
    let scanning = false;
    let lastScanAt = 0;
    const runAutoScan = async (attempt = 0): Promise<void> => {
      if (!active || scanning) return;
      scanning = true;
      lastScanAt = Date.now();
      try {
        const result = await scanDeviceMusicLibrary({ autoLaunch: true });
        if (!active) return;
        const fresh = result.entries.filter(
          (e) => !e.nativeTrack || !knownNativeIdsRef.current.has(`native-${e.nativeTrack.id}`)
        );
        fresh.forEach((e) => {
          if (e.nativeTrack) knownNativeIdsRef.current.add(`native-${e.nativeTrack.id}`);
        });
        if (fresh.length > 0) {
          await ingestRef.current(fresh, { autoPlay: false });
        } else if (
          isCapacitorNative() &&
          result.source === 'fallback-needed' &&
          attempt < 2
        ) {
          // Native plugin threw or wasn't registered yet — try again shortly.
          window.setTimeout(() => {
            void runAutoScan(attempt + 1);
          }, 1500);
        }
      } catch (err) {
        console.warn('[Sillon] auto scan failed', err);
      } finally {
        scanning = false;
      }
    };

    void runAutoScan();

    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastScanAt > 3000) {
        void runAutoScan();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);

    return () => {
      active = false;
      window.clearTimeout(splashTimer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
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
    (track: Track) => {
      if (currentTrack?.id === track.id) {
        setIsPlaying((p) => !p);
        return;
      }
      if (!queueIds.includes(track.id)) {
        setQueueIds((prev) => [track.id, ...prev]);
      }
      setCurrentTrackId(track.id);
      setCurrentTime(0);
      setIsPlaying(true);
    },
    [currentTrack?.id, queueIds]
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
      setCurrentTrackId(albumTracks[0].id);
      setCurrentTime(0);
      setIsPlaying(true);
    },
    [visibleTracks, currentTrack?.albumId, isPlaying]
  );

  const handlePlayTrackList = useCallback(
    (list: Track[], sourceLabel: string, shuffleMode?: boolean) => {
      if (!list.length) return;
      const ordered = shuffleMode
        ? [...list].sort(() => Math.random() - 0.5)
        : list;
      setQueueIds(ordered.map((tr) => tr.id));
      setCurrentTrackId(ordered[0].id);
      setCurrentTime(0);
      setIsPlaying(true);
      if (sourceLabel) showNotice(sourceLabel);
    },
    [showNotice]
  );

  const handleOpenEqualizer = useCallback(() => {
    setIsNowPlayingOpen(true);
  }, []);

  const handleShareTrack = useCallback(
    (track: Track) => {
      if (navigator.share) {
        navigator
          .share({ title: track.title, text: `${track.title} — ${track.artist}` })
          .catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard
          .writeText(`${track.title} — ${track.artist}`)
          .then(() => showNotice('Copied'))
          .catch(() => {});
      }
    },
    [showNotice]
  );

  const handleReorderQueue = useCallback(
    (fromIndex: number, toIndex: number) => {
      setQueueIds((prev) => {
        if (
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= prev.length ||
          toIndex >= prev.length ||
          fromIndex === toIndex
        ) {
          return prev;
        }
        const next = [...prev];
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        return next;
      });
    },
    []
  );

  const handleOpenGoogleDrive = useCallback(async () => {
    try {
      const cached = getGoogleDriveCurrentUser();
      const { user, accessToken } =
        cached && driveConnectedEmail
          ? { user: cached, accessToken: '' }
          : await signInWithGoogleDrive();
      setDriveConnectedEmail(user.email ?? null);
      const token =
        accessToken ||
        (
          await import('./utils/googleDriveAuth')
        ).getGoogleDriveAccessToken() ||
        '';
      const files = await listGoogleDriveAudioFiles(token);
      if (!files.length) {
        showNotice('No audio found in Google Drive');
        return;
      }
      setTracks((prev) => {
        const existing = new Set(
          prev.filter((tr) => tr.isGoogleDrive).map((tr) => tr.driveFileId)
        );
        const fresh = files
          .filter((f) => !existing.has(f.id))
          .map((f, i) => mapDriveFileToTrack(f, i));
        return [...fresh, ...prev];
      });
      showNotice(`Google Drive: ${files.length} tracks found`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Drive error';
      showNotice(msg);
    }
  }, [driveConnectedEmail, showNotice]);

  const handleToggleFavorite = useCallback((trackId: string) => {
    setTracks((prev) =>
      prev.map((tr) =>
        tr.id === trackId ? { ...tr, isFavorite: !tr.isFavorite } : tr
      )
    );
  }, []);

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

  // Native notification follows the app's live accent palette (fallback artwork + tint)
  useEffect(() => {
    try {
      setNativeNotificationPalette({
        accent: accentPalette.accent,
        accentSecondary: accentPalette.accentSecondary,
        accentWarm: accentPalette.accentWarm,
      });
    } catch {
      /* ignore */
    }
  }, [accentPalette.accent, accentPalette.accentSecondary, accentPalette.accentWarm]);

  // Lazily read embedded cover art of device (MediaStore) tracks, current track first.
  useEffect(() => {
    if (!isCapacitorNative()) return;
    const pending = tracks.filter(
      (tr) =>
        tr.id.startsWith('native-') &&
        !tr.coverUrl &&
        !artAttemptedRef.current.has(tr.id) &&
        nativeArtSourcesRef.current.has(tr.id)
    );
    if (!pending.length) return;
    if (currentTrackId) {
      pending.sort((a, b) => (a.id === currentTrackId ? -1 : b.id === currentTrackId ? 1 : 0));
    }
    pending.forEach((tr) => artAttemptedRef.current.add(tr.id));

    let cancelled = false;
    const found = new Map<string, string>();
    let flushTimer: number | null = null;

    const flush = () => {
      flushTimer = null;
      if (!found.size) return;
      const batch = new Map(found);
      found.clear();
      setTracks((prev) =>
        prev.map((tr) => {
          const url = batch.get(tr.id);
          return url && !tr.coverUrl ? { ...tr, coverUrl: url } : tr;
        })
      );
      setAlbums((prev) =>
        prev.map((al) => {
          if (al.coverUrl) return al;
          const hit = al.trackIds.find((id) => batch.has(id));
          return hit ? { ...al, coverUrl: batch.get(hit) || '' } : al;
        })
      );
    };

    const queue = [...pending];
    const inflight = new Set<string>();
    const worker = async () => {
      while (!cancelled && queue.length) {
        const tr = queue.shift();
        if (!tr) break;
        const src = nativeArtSourcesRef.current.get(tr.id);
        if (!src) continue;
        inflight.add(tr.id);
        const url = await loadNativeArtwork(src, 320);
        inflight.delete(tr.id);
        if (cancelled) return;
        if (url) {
          found.set(tr.id, url);
          // show the first covers quickly, then batch to keep the UI smooth
          if (found.size >= 12 || tr.id === currentTrackId) {
            if (flushTimer !== null) window.clearTimeout(flushTimer);
            flush();
          } else if (flushTimer === null) {
            flushTimer = window.setTimeout(flush, 500);
          }
        }
      }
    };
    void Promise.all([worker(), worker()]).then(() => {
      if (!cancelled) {
        if (flushTimer !== null) window.clearTimeout(flushTimer);
        flush();
      }
    });

    return () => {
      cancelled = true;
      if (flushTimer !== null) window.clearTimeout(flushTimer);
      // let anything not finished be retried by the next run
      queue.forEach((tr) => artAttemptedRef.current.delete(tr.id));
      inflight.forEach((id) => artAttemptedRef.current.delete(id));
      flush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracks.length]);

  // Lock Screen & Notification Shade Media Controls (Web MediaSession API)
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
  }, [currentTrack?.id, duration, Math.floor(currentTime), playbackRate, isPlaying]);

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

  // Stable callbacks so memoized views don't re-render on every playback tick
  const goHome = useCallback(() => setActiveTab('home'), []);
  const goSearch = useCallback(() => setActiveTab('search'), []);
  const openAlbumsFolders = useCallback(() => {
    setLibraryCategory(null);
    setActiveTab('library');
  }, []);
  const triggerUploadFiles = useCallback(() => fileInputRef.current?.click(), []);
  const triggerUploadFolder = useCallback(() => folderInputRef.current?.click(), []);
  const scanDeviceMusic = useCallback(() => {
    void handleScanDeviceMusic();
  }, [handleScanDeviceMusic]);
  const openGoogleDrive = useCallback(() => {
    void handleOpenGoogleDrive();
  }, [handleOpenGoogleDrive]);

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
        className="min-h-screen text-[#1D2238] relative overflow-x-hidden accent-transition"
        style={{ backgroundColor: 'var(--canvas)' }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        data-active-accent={accentPalette.accent}
        data-active-canvas={accentPalette.canvasBg}
        data-active-surface={accentPalette.cardSurface}
        data-app-lang={settings.language}
      >
        {/* Subtle Ambient Top Tint Shifting Dynamically */}
        <div
          className="pointer-events-none fixed top-0 inset-x-0 h-[360px] -z-0 opacity-90"
          style={{
            background: `radial-gradient(ellipse 85% 65% at 50% -12%, rgba(${accentPalette.rgb.join(',')}, 0.17) 0%, transparent 74%)`,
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

        {/* Main Responsive Content Canvas with Elastic Micro Spring-Jump Transitions (0.94 -> 1.02 -> 1.0) */}
        <main className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-4 sm:pt-6 pb-40">
          <motion.div
            key={`tab-${activeTab}`}
            initial={{ opacity: 0.4, scale: 0.94, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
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
                onOpenSearch={goSearch}
                onOpenAlbumsFolders={openAlbumsFolders}
                onTriggerUploadFiles={triggerUploadFiles}
                onTriggerUploadFolder={triggerUploadFolder}
              />
            )}

            {activeTab === 'explore' && (
              <ExploreView
                tracks={visibleTracks}
                albums={visibleAlbums}
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                t={t}
                onBack={goHome}
                onPlayTrack={handlePlayTrack}
                onPlayAlbum={handlePlayAlbum}
                onToggleFavorite={handleToggleFavorite}
                onTriggerUploadFiles={triggerUploadFiles}
              />
            )}

            {activeTab === 'library' && (
              <LibraryView
                tracks={visibleTracks}
                albums={visibleAlbums}
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                isScanning={isScanning}
                selectedCategory={libraryCategory}
                t={t}
                onBack={goHome}
                onSelectCategory={setLibraryCategory}
                onPlayTrack={handlePlayTrack}
                onPlayAlbum={handlePlayAlbum}
                onToggleFavorite={handleToggleFavorite}
                onScanDeviceMusic={scanDeviceMusic}
                onTriggerUpload={triggerUploadFiles}
                onOpenGoogleDrive={openGoogleDrive}
              />
            )}

            {activeTab === 'search' && (
              <SearchView
                tracks={visibleTracks}
                albums={visibleAlbums}
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                t={t}
                onBack={goHome}
                onPlayTrack={handlePlayTrack}
                onPlayAlbum={handlePlayAlbum}
                onToggleFavorite={handleToggleFavorite}
                onTriggerUploadFiles={triggerUploadFiles}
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
                performance={performance}
                t={t}
                onBack={goHome}
                onOpenEqualizer={handleOpenEqualizer}
                onUpdateSettings={handleUpdateSettings}
                onUpdateTrackMeta={handleUpdateTrackMeta}
                onClearCoverCache={handleClearCoverCache}
                onScanDeviceMusic={scanDeviceMusic}
                onTriggerUploadFiles={triggerUploadFiles}
                onShowNotice={showNotice}
              />
            )}
          </motion.div>
        </main>

        {/* Status Toast positioned cleanly above floating bottom dock so headers are never obscured */}
        <AnimatePresence>
          {uploadNotice && (
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.94 }}
              transition={BOUNCY_SPRING}
              role="status"
              className={`fixed left-1/2 -translate-x-1/2 z-50 pointer-events-none px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white shadow-lg whitespace-nowrap ${
                currentTrack && !isNowPlayingOpen
                  ? 'bottom-[152px] sm:bottom-[162px]'
                  : 'bottom-[88px] sm:bottom-[98px]'
              }`}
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
              className="fixed inset-0 z-50 bg-[var(--canvas)]/90 backdrop-blur-md flex items-center justify-center p-6"
            >
              <div className="vinyl-card max-w-md w-full p-10 text-center border-2 border-dashed border-[var(--accent)] space-y-3">
                <div
                  className="w-16 h-16 rounded-full mx-auto flex items-center justify-center text-white"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  <Upload className="w-7 h-7" />
                </div>
                <h2 className="font-serif text-2xl font-semibold text-[#1D2238]">
                  {t.dropTitle}
                </h2>
                <p className="text-sm text-[#545C7A]">{t.dropSubtitle}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Persistent Floating Mini-Player + iOS Dynamic Island Floating Capsule Nav */}
        <div
          className="fixed bottom-0 inset-x-0 z-40 pointer-events-none px-3.5 sm:px-6 pb-3 sm:pb-5 pt-3 accent-transition"
          style={{
            background: `linear-gradient(to top, var(--canvas) 35%, rgba(var(--surface-rgb), 0.72) 72%, transparent 100%)`,
          }}
        >
          <div className="w-full max-w-[490px] mx-auto space-y-2.5 pointer-events-auto">
            {!isNowPlayingOpen && (
              <MiniPlayer
                track={currentTrack}
                isPlaying={isPlaying}
                progressRatio={progressRatio}
                accentPalette={accentPalette}
                onExpand={() => setIsNowPlayingOpen(true)}
                onPrev={handlePrev}
                onTogglePlay={() => setIsPlaying((p) => !p)}
                onNext={handleNext}
                onStop={handleStop}
              />
            )}
            <BottomNav
              activeTab={activeTab}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              progressRatio={progressRatio}
              accentPalette={accentPalette}
              t={t}
              onSelectTab={setActiveTab}
              onOpenNowPlaying={() => setIsNowPlayingOpen(true)}
            />
          </div>
        </div>

        {/* Fixed 100dvh Now Playing Sheet with Glass Cover / Turntable / Ambient Wave & Instant Floating Utility Popups */}
        <NowPlayingSheet
          isOpen={isNowPlayingOpen}
          track={currentTrack}
          queue={queue}
          sourceName={currentTrack?.albumTitle || 'Sillon'}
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
          performance={performance}
          t={t}
          onClose={() => setIsNowPlayingOpen(false)}
          onOpenEqualizer={handleOpenEqualizer}
          onChangeMode={(mode) =>
            handleUpdateSettings({ nowPlayingMode: mode })
          }
          onChangeSeekbarStyle={(style) =>
            handleUpdateSettings({ seekbarStyle: style })
          }
          onChangeVisualizerStyle={(style) =>
            handleUpdateSettings({ visualizerStyle: style })
          }
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onNext={handleNext}
          onPrev={handlePrev}
          onSeek={handleSeek}
          onToggleShuffle={() => setShuffle((s) => !s)}
          onCycleRepeat={handleCycleRepeat}
          onToggleFavorite={handleToggleFavorite}
          onSelectTrack={(tr) => {
            const curIdx = queue.findIndex((q) => q.id === currentTrack?.id);
            const nextIdx = queue.findIndex((q) => q.id === tr.id);
            setTrackDirection(nextIdx >= curIdx ? 1 : -1);
            setCurrentTrackId(tr.id);
            setCurrentTime(0);
            setIsPlaying(true);
          }}
          onReorderQueue={handleReorderQueue}
          onSetPlaybackRate={setPlaybackRate}
          onSetSleepTimer={setSleepMinutesLeft}
          onSelectOutput={setOutputId}
          onUpdateTrackLyrics={handleUpdateTrackLyrics}
          onShareTrack={handleShareTrack}
        />

        {/* Fast 1.6s Startup Splash Overlay */}
        <StartupSplash visible={showSplash} t={t} />
      </div>
    </LayoutGroup>
  );
}
