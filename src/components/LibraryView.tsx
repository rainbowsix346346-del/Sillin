import { ProgressiveList } from './ProgressiveList';
import { useState, memo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  LayoutGrid,
  Mic2,
  Music2,
  ListMusic,
  FileAudio,
  Layers,
  Calendar,
  Heart,
  AudioLines,
  FolderSearch,
  Upload,
  Play,
  Pause,
} from 'lucide-react';
import { Album, LibraryCategoryId, Track } from '../types/music';
import { BOUNCY_SPRING } from '../data/catalog';
import { formatTime, getLibraryCounts } from '../utils/musicLogic';
import { Translations } from '../utils/i18n';
import { CoverArt } from './CoverArt';
import { LiveEqualizerBars } from './LiveEqualizerBars';
import { FavoriteHeartButton } from './FavoriteHeartButton';
import { BubbleBackButton } from './BubbleBackButton';
import { GoogleDriveIcon } from './GoogleDriveModal';

interface LibraryViewProps {
  tracks: Track[];
  albums: Album[];
  currentTrack: Track | null;
  isPlaying: boolean;
  isScanning: boolean;
  selectedCategory: LibraryCategoryId | null;
  t: Translations;
  onBack: () => void;
  onSelectCategory: (cat: LibraryCategoryId | null) => void;
  onPlayTrack: (track: Track) => void;
  onPlayAlbum: (album: Album) => void;
  onToggleFavorite: (trackId: string) => void;
  onScanDeviceMusic: () => void;
  onTriggerUpload: () => void;
  onOpenGoogleDrive: () => void;
}

const CATEGORY_META: {
  id: LibraryCategoryId;
  icon: typeof LayoutGrid;
  tint: string;
}[] = [
  { id: 'albums', icon: LayoutGrid, tint: '#6F7EB8' },
  { id: 'artists', icon: Mic2, tint: '#8A7AB0' },
  { id: 'genres', icon: AudioLines, tint: '#5F8F78' },
  { id: 'tracks', icon: Music2, tint: '#6E82B8' },
  { id: 'playlists', icon: ListMusic, tint: '#A17291' },
  { id: 'files', icon: FileAudio, tint: '#B08A58' },
  { id: 'compilations', icon: Layers, tint: '#7A8CA8' },
  { id: 'years', icon: Calendar, tint: '#A68872' },
  { id: 'favorites', icon: Heart, tint: '#C26D82' },
];

function LibraryViewInner({
  tracks,
  albums,
  currentTrack,
  isPlaying,
  isScanning,
  selectedCategory,
  t,
  onBack,
  onSelectCategory,
  onPlayTrack,
  onPlayAlbum,
  onToggleFavorite,
  onScanDeviceMusic,
  onTriggerUpload,
  onOpenGoogleDrive,
}: LibraryViewProps) {
  const [pulsingId, setPulsingId] = useState<LibraryCategoryId | null>(null);

  const counts = getLibraryCounts(tracks, albums);

  const handleCategoryTap = (id: LibraryCategoryId) => {
    setPulsingId(id);
    window.setTimeout(() => {
      setPulsingId(null);
      onSelectCategory(id);
    }, 130);
  };

  const renderCategoryItems = (cat: LibraryCategoryId) => {
    if (cat === 'albums') {
      if (albums.length === 0) {
        return (
          <div className="vinyl-card p-8 text-center space-y-4">
            <LayoutGrid
              className="w-10 h-10 mx-auto"
              style={{ color: 'var(--ink-muted)' }}
              strokeWidth={1.6}
            />
            <div>
              <h3
                className="font-serif text-xl font-semibold"
                style={{ color: 'var(--ink)' }}
              >
                {t.noAlbumsYet}
              </h3>
              <p
                className="text-sm mt-1"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {t.noAlbumsDesc}
              </p>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              transition={BOUNCY_SPRING}
              onClick={onTriggerUpload}
              className="min-h-[44px] px-5 py-2.5 rounded-full text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer accent-transition"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Upload className="w-4 h-4" />
              <span>{t.importFiles}</span>
            </motion.button>
          </div>
        );
      }

      return (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {albums.map((album) => (
            <motion.button
              key={album.id}
              type="button"
              whileHover={{ y: -3, scale: 1.02 }}
              whileTap={{ scale: 0.94 }}
              transition={BOUNCY_SPRING}
              onClick={() => onPlayAlbum(album)}
              className="vinyl-card-interactive p-3 text-start cursor-pointer"
            >
              <CoverArt
                src={album.coverUrl}
                alt={album.title}
                fallbackGradient={album.fallbackGradient}
                className="aspect-square w-full rounded-[18px] mb-3"
              />
              <span
                className="block font-semibold text-sm leading-snug text-wrap-full"
                style={{ color: 'var(--ink)' }}
              >
                {album.title}
              </span>
              <span
                className="block text-xs leading-snug mt-0.5 text-wrap-full"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {album.artist} · {album.year}
              </span>
            </motion.button>
          ))}
        </div>
      );
    }

    const filteredTracks = (() => {
      switch (cat) {
        case 'favorites':
          return tracks.filter((tr) => tr.isFavorite);
        case 'files':
          return tracks.filter((tr) => tr.isLocalFile || tr.isGoogleDrive);
        case 'compilations':
          return tracks.filter((tr) => tr.isCompilation);
        case 'years':
          return [...tracks].sort((a, b) => b.year - a.year);
        case 'genres':
          return [...tracks].sort((a, b) => a.genre.localeCompare(b.genre));
        case 'artists':
          return [...tracks].sort((a, b) => a.artist.localeCompare(b.artist));
        case 'playlists':
          return tracks.filter((tr) => Boolean(tr.playlistName));
        default:
          return tracks;
      }
    })();

    if (filteredTracks.length === 0) {
      return (
        <div className="vinyl-card p-8 text-center space-y-4">
          <FileAudio
            className="w-10 h-10 mx-auto"
            style={{ color: 'var(--ink-muted)' }}
            strokeWidth={1.6}
          />
          <div>
            <h3
              className="font-serif text-xl font-semibold"
              style={{ color: 'var(--ink)' }}
            >
              {t.noFilesYet}
            </h3>
            <p
              className="text-sm mt-1"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {t.noFilesDesc}
            </p>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            transition={BOUNCY_SPRING}
            onClick={onTriggerUpload}
            className="min-h-[44px] px-5 py-2.5 rounded-full text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer accent-transition"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <Upload className="w-4 h-4" />
            <span>{t.importFiles}</span>
          </motion.button>
        </div>
      );
    }

    return (
      <div
        className="vinyl-card divide-y overflow-hidden"
        style={{ borderColor: 'var(--border-subtle)' }}
        data-testid="library-track-list"
      >
        {/* progressive */}<ProgressiveList items={filteredTracks}>{(__vis) => __vis.map((track, idx) => {
          const active = currentTrack?.id === track.id;
          return (
            <motion.div
              key={track.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                ...BOUNCY_SPRING,
                delay: Math.min(idx, 8) * 0.03,
              }}
              className="perf-row flex items-center justify-between gap-3 px-4 py-3 transition-colors"
              style={{ borderTopColor: 'var(--border-subtle)' }}
            >
              <button
                type="button"
                onClick={() => onPlayTrack(track)}
                className="flex items-center gap-3.5 min-w-0 flex-1 text-start min-h-[48px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-xl"
              >
                <div className="relative w-12 h-12 rounded-[14px] overflow-hidden shrink-0">
                  <CoverArt
                    src={track.coverUrl}
                    alt={track.title}
                    fallbackGradient={track.fallbackGradient}
                    className="w-full h-full"
                  />
                  {active && (
                    <span
                      className="absolute inset-0 flex items-center justify-center bg-black/45 text-white"
                      aria-hidden="true"
                    >
                      {isPlaying ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current" />
                      )}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 flex-wrap">
                    <span
                      className="block font-semibold text-sm leading-snug text-wrap-full"
                      style={{ color: active ? 'var(--accent)' : 'var(--ink)' }}
                    >
                      {track.title}
                    </span>
                    {track.isGoogleDrive && (
                      <span
                        className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold shrink-0"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent)',
                        }}
                      >
                        {t.driveBadge}
                      </span>
                    )}
                    {active && <LiveEqualizerBars isPlaying={isPlaying} />}
                  </span>
                  <span
                    className="block text-xs leading-snug mt-0.5 text-wrap-full"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    {track.artist} · {track.genre} ·{' '}
                    <span className="tabular-nums">{track.year}</span>
                  </span>
                </div>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className="text-xs tabular-nums hidden sm:inline"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {formatTime(track.duration)}
                </span>
                <FavoriteHeartButton
                  isFavorite={track.isFavorite}
                  testId={`library-heart-${track.id}`}
                  ariaLabel={
                    track.isFavorite
                      ? `Unfavorite ${track.title}`
                      : `Favorite ${track.title}`
                  }
                  onToggle={() => onToggleFavorite(track.id)}
                  className="w-10 h-10"
                />
              </div>
            </motion.div>
          );
        })}</ProgressiveList>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-3.5 min-w-0">
          <BubbleBackButton
            onClick={() => {
              if (selectedCategory) {
                onSelectCategory(null);
              } else {
                onBack();
              }
            }}
            ariaLabel={t.backBtn}
            testId="library-back-btn"
          />
          <div className="min-w-0">
            <p
              className="text-xs font-medium tracking-wide text-wrap-full"
              style={{ color: 'var(--ink-muted)' }}
            >
              {selectedCategory ? t.libraryTitle : t.libraryEyebrow}
            </p>
            <h1
              className="font-serif text-[28px] sm:text-[38px] leading-[1.12] font-semibold tracking-[-0.02em] mt-0.5 text-wrap-full"
              style={{ color: 'var(--ink)' }}
            >
              {selectedCategory
                ? t.categories[selectedCategory]
                : t.libraryTitle}
            </h1>
          </div>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.92 }}
          transition={BOUNCY_SPRING}
          onClick={onScanDeviceMusic}
          disabled={isScanning}
          className="min-h-[42px] px-3.5 sm:px-4 py-2 rounded-full text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-sm accent-transition disabled:opacity-65"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          <FolderSearch className="w-4 h-4" />
          <span className="hidden sm:inline">
            {isScanning ? t.scanningDevice : t.scanDeviceMusic}
          </span>
        </motion.button>
      </header>

      <AnimatePresence mode="wait">
        {selectedCategory ? (
          <motion.div
            key={`detail-${selectedCategory}`}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: BOUNCY_SPRING }}
            exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.14 } }}
            className="space-y-4"
          >
            {renderCategoryItems(selectedCategory)}
          </motion.div>
        ) : (
          <motion.div
            key="bento-grid"
            initial={{ opacity: 0.85, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1, transition: BOUNCY_SPRING }}
            exit={{ opacity: 0, transition: { duration: 0.14 } }}
            className="space-y-6"
          >
            {/* 3x3 Bento Grid */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              {CATEGORY_META.map((category) => {
                const Icon = category.icon;
                const isPulsing = pulsingId === category.id;
                const count = counts[category.id];
                const label = t.categories[category.id];

                return (
                  <motion.button
                    key={category.id}
                    type="button"
                    onClick={() => handleCategoryTap(category.id)}
                    whileHover={{ y: -3, scale: 1.02 }}
                    whileTap={{ scale: 0.92 }}
                    transition={BOUNCY_SPRING}
                    className="vinyl-card-interactive group p-3.5 sm:p-5 flex flex-col items-start justify-between min-h-[114px] sm:min-h-[134px] text-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  >
                    <motion.div
                      animate={
                        isPulsing
                          ? {
                              rotate: [0, -14, 14, -6, 0],
                              scale: [1, 1.18, 1.04, 1],
                            }
                          : { rotate: 0, scale: 1 }
                      }
                      transition={{ duration: 0.36, ease: 'easeInOut' }}
                      className="w-11 h-11 sm:w-12 sm:h-12 rounded-[16px] flex items-center justify-center shadow-xs"
                      style={{
                        backgroundColor: 'var(--surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <Icon
                        className="w-5 h-5 sm:w-6 sm:h-6 accent-transition"
                        style={{ color: category.tint }}
                        strokeWidth={1.9}
                      />
                    </motion.div>

                    <div className="mt-3 w-full">
                      <span
                        className="block font-semibold text-[12.5px] sm:text-base leading-snug text-wrap-full"
                        style={{ color: 'var(--ink)' }}
                      >
                        {label}
                      </span>
                      <span
                        className="block text-xs mt-0.5 tabular-nums"
                        style={{ color: 'var(--ink-muted)' }}
                      >
                        {count} {count === 1 ? t.itemSingular : t.itemPlural}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {/* Library Sources: Play from Google Drive & Local File Import */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
              {/* Play from Google Drive Card */}
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={BOUNCY_SPRING}
                onClick={onOpenGoogleDrive}
                data-testid="library-google-drive-btn"
                className="w-full vinyl-card-interactive p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 text-start cursor-pointer"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center gap-3.5 min-w-0 w-full">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-xs"
                    style={{
                      backgroundColor: 'var(--surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <GoogleDriveIcon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2
                      className="font-serif text-base sm:text-lg font-semibold leading-snug"
                      style={{ color: 'var(--ink)' }}
                    >
                      {t.playFromGoogleDrive}
                    </h2>
                    <p
                      className="text-xs mt-0.5 leading-relaxed"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {t.driveCardSubtitle}
                    </p>
                  </div>
                </div>
                <span
                  className="self-end sm:self-center text-xs font-semibold px-4 py-2 rounded-full whitespace-nowrap shrink-0 text-white shadow-xs accent-transition"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  {t.driveOpenBtn}
                </span>
              </motion.button>

              {/* Tactile Local File Import Card */}
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={BOUNCY_SPRING}
                onClick={onTriggerUpload}
                className="w-full vinyl-card-interactive p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 text-start border border-dashed cursor-pointer"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center gap-3.5 min-w-0 w-full">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 accent-transition"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2
                      className="font-serif text-base sm:text-lg font-semibold leading-snug"
                      style={{ color: 'var(--ink)' }}
                    >
                      {t.dropZoneTitle}
                    </h2>
                    <p
                      className="text-xs mt-0.5 leading-relaxed"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {t.dropZoneDesc}
                    </p>
                  </div>
                </div>
                <span
                  className="self-end sm:self-center text-xs font-semibold px-4 py-2 rounded-full whitespace-nowrap shrink-0 shadow-xs"
                  style={{
                    backgroundColor: 'var(--surface-elevated)',
                    color: 'var(--ink)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {t.browseFiles}
                </span>
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export const LibraryView = memo(LibraryViewInner);
