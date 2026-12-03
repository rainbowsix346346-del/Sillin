import { ProgressiveList } from './ProgressiveList';
import { useMemo, useRef, useState, memo } from 'react';
import { motion } from 'motion/react';
import {
  Play,
  Pause,
  Search,
  Shuffle,
  FolderOpen,
  Heart,
  Flame,
  Sparkles,
  Upload,
  FolderUp,
  Music2,
} from 'lucide-react';
import { AccentPalette, Album, Track } from '../types/music';
import { BOUNCY_SPRING } from '../data/catalog';
import { formatTime, getTimeGreetingKey } from '../utils/musicLogic';
import { Translations } from '../utils/i18n';
import { CoverArt } from './CoverArt';
import { LiveEqualizerBars } from './LiveEqualizerBars';
import { FavoriteHeartButton } from './FavoriteHeartButton';

interface HomeViewProps {
  albums: Album[];
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  accentPalette: AccentPalette;
  t: Translations;
  onPlayAlbum: (album: Album) => void;
  onPlayTrack: (track: Track, sourceLabel?: string) => void;
  onPlayTrackList: (list: Track[], sourceLabel: string, shuffleMode?: boolean) => void;
  onToggleFavorite: (trackId: string) => void;
  onOpenSearch: () => void;
  onOpenAlbumsFolders: () => void;
  onTriggerUploadFiles: () => void;
  onTriggerUploadFolder: () => void;
}

function HomeViewInner({
  albums,
  tracks,
  currentTrack,
  isPlaying,
  accentPalette,
  t,
  onPlayTrack,
  onPlayTrackList,
  onToggleFavorite,
  onOpenSearch,
  onOpenAlbumsFolders,
  onTriggerUploadFiles,
  onTriggerUploadFolder,
}: HomeViewProps) {
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const swipeStartXRef = useRef<number | null>(null);

  const greetingText = useMemo(() => {
    const key = getTimeGreetingKey();
    if (key === 'morning') return t.greetingMorning;
    if (key === 'afternoon') return t.greetingAfternoon;
    if (key === 'evening') return t.greetingEvening;
    return t.greetingNight;
  }, [t]);

  const featuredTracks = useMemo(() => {
    if (tracks.length === 0) return [];
    const ordered = [...tracks].sort(
      (a, b) =>
        Number(b.isFavorite) - Number(a.isFavorite) ||
        (b.playCount || 0) - (a.playCount || 0) ||
        b.addedOrder - a.addedOrder
    );
    return ordered.slice(0, Math.min(5, ordered.length));
  }, [tracks]);

  const safeFeaturedIdx =
    featuredTracks.length > 0 ? featuredIndex % featuredTracks.length : 0;
  const activeFeatured = featuredTracks[safeFeaturedIdx] || null;

  const madeForYouCards = useMemo(() => {
    const liked = tracks.filter((tr) => tr.isFavorite);
    const mostPlayed = [...tracks].sort(
      (a, b) => (b.playCount || 0) - (a.playCount || 0) || b.addedOrder - a.addedOrder
    );
    const daily = [...tracks].sort(
      (a, b) => ((a.addedOrder * 7) % 13) - ((b.addedOrder * 7) % 13)
    );

    return [
      {
        id: 'liked',
        title: t.likedSongs,
        count: liked.length,
        icon: Heart,
        list: liked.length > 0 ? liked : tracks,
        coverTrack: liked[0] || tracks[0] || null,
      },
      {
        id: 'most-played',
        title: t.mostPlayed,
        count: mostPlayed.length,
        icon: Flame,
        list: mostPlayed,
        coverTrack: mostPlayed[0] || tracks[0] || null,
      },
      {
        id: 'daily-mix',
        title: t.dailyMix,
        count: daily.length,
        icon: Sparkles,
        list: daily,
        coverTrack: daily[0] || tracks[0] || null,
      },
    ];
  }, [tracks, t]);

  const handleBannerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    swipeStartXRef.current = e.clientX;
  };

  const handleBannerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (swipeStartXRef.current === null || featuredTracks.length <= 1) return;
    const dx = e.clientX - swipeStartXRef.current;
    swipeStartXRef.current = null;
    if (Math.abs(dx) > 40) {
      setFeaturedIndex((prev) =>
        dx < 0
          ? (prev + 1) % featuredTracks.length
          : (prev - 1 + featuredTracks.length) % featuredTracks.length
      );
    }
  };

  return (
    <div className="space-y-6 pb-8" data-testid="home-view">
      {/* Dynamic Time-Based Greeting + Total Song Count + Search Button */}
      <header className="flex items-center justify-between gap-3 pt-1">
        <div className="min-w-0">
          <h1
            data-testid="home-greeting"
            className="font-serif text-[26px] sm:text-[34px] leading-[1.15] font-semibold tracking-[-0.02em] text-wrap-full"
            style={{ color: 'var(--ink)' }}
          >
            {greetingText}
          </h1>
          <p
            data-testid="home-song-count"
            className="text-xs font-medium mt-1 tabular-nums"
            style={{ color: 'var(--ink-secondary)' }}
          >
            {tracks.length} {t.songsCountLabel}
            {albums.length > 0 ? ` · ${albums.length} ${t.albumsUnit}` : ''}
          </p>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.9 }}
          transition={BOUNCY_SPRING}
          onClick={onOpenSearch}
          data-testid="home-search-btn"
          aria-label={t.navSearch}
          className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 cursor-pointer accent-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--ink)',
          }}
        >
          <Search className="w-[18px] h-[18px]" strokeWidth={2.1} />
        </motion.button>
      </header>

      {/* Quick Action Pills: Random Play & Albums/Folders */}
      <div className="flex items-center gap-2.5 flex-wrap" data-testid="home-quick-actions">
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.94 }}
          transition={BOUNCY_SPRING}
          disabled={tracks.length === 0}
          onClick={() => onPlayTrackList(tracks, t.randomPlay, true)}
          data-testid="home-random-play-btn"
          className="min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-2 text-white whitespace-nowrap cursor-pointer disabled:opacity-45 accent-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          <Shuffle className="w-3.5 h-3.5" strokeWidth={2.2} />
          <span>{t.randomPlay}</span>
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.94 }}
          transition={BOUNCY_SPRING}
          onClick={onOpenAlbumsFolders}
          data-testid="home-albums-folders-btn"
          className="min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer accent-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--ink)',
          }}
        >
          <FolderOpen className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
          <span>{t.albumsFolders}</span>
        </motion.button>
      </div>

      {/* Empty Library Onboarding State vs Populated Studio Home */}
      {tracks.length === 0 ? (
        <section
          aria-label={t.forYouTitle}
          data-testid="empty-vinyl-shelf"
          className="vinyl-card p-7 sm:p-12 flex flex-col items-center text-center relative overflow-hidden"
        >
          <div
            className="w-24 h-24 rounded-[26px] flex items-center justify-center mb-5 accent-transition"
            style={{
              background: `linear-gradient(135deg, ${accentPalette.accent} 0%, ${accentPalette.accentSecondary} 100%)`,
            }}
          >
            <Music2 className="w-10 h-10 text-white" strokeWidth={1.9} />
          </div>

          <h2
            className="font-serif text-xl sm:text-2xl font-semibold max-w-md"
            style={{ color: 'var(--ink)', textWrap: 'balance' }}
          >
            {t.emptyHeadline}
          </h2>
          <p
            className="text-sm max-w-md mt-2 leading-relaxed"
            style={{ color: 'var(--ink-secondary)' }}
          >
            {t.emptySubtitle}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.94 }}
              transition={BOUNCY_SPRING}
              onClick={onTriggerUploadFiles}
              className="min-h-[46px] px-5 py-2.5 rounded-full text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer accent-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Upload className="w-4 h-4" />
              <span>{t.importFiles}</span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.94 }}
              transition={BOUNCY_SPRING}
              onClick={onTriggerUploadFolder}
              className="min-h-[46px] px-5 py-2.5 rounded-full text-sm font-semibold inline-flex items-center gap-2 cursor-pointer accent-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              style={{
                backgroundColor: 'var(--surface-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--ink)',
              }}
            >
              <FolderUp className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              <span>{t.importFolder}</span>
            </motion.button>
          </div>
        </section>
      ) : (
        <>
          {/* Swipeable Featured Track Banner Card with Pagination Dots & "Listen Now" */}
          {activeFeatured && (
            <section aria-label={t.featuredPick} data-testid="featured-banner">
              <div
                onPointerDown={handleBannerPointerDown}
                onPointerUp={handleBannerPointerUp}
                className="relative rounded-[24px] p-4 sm:p-5 overflow-hidden select-none touch-pan-y accent-transition"
                style={{
                  backgroundColor: 'var(--surface)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {/* Soft subtle ambient tint wash from cover palette */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-75"
                  style={{
                    background: `radial-gradient(ellipse 85% 95% at 88% 20%, ${accentPalette.auraPrimary} 0%, transparent 65%)`,
                  }}
                />

                <div className="relative z-10 flex items-center gap-4">
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-[18px] overflow-hidden shrink-0 shadow-md">
                    <CoverArt
                      src={activeFeatured.coverUrl}
                      alt={activeFeatured.title}
                      fallbackGradient={activeFeatured.fallbackGradient}
                      className="w-full h-full"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <span
                      className="text-[11px] font-semibold tracking-wide"
                      style={{ color: 'var(--accent)' }}
                    >
                      {t.featuredPick}
                    </span>
                    <h2
                      className="font-serif text-lg sm:text-xl font-semibold leading-snug text-wrap-full"
                      style={{ color: 'var(--ink)' }}
                    >
                      {activeFeatured.title}
                    </h2>
                    <p
                      className="text-xs leading-snug text-wrap-full"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {activeFeatured.artist} · {activeFeatured.albumTitle}
                    </p>

                    <div className="pt-1.5">
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.93 }}
                        transition={BOUNCY_SPRING}
                        onClick={() => onPlayTrack(activeFeatured, t.featuredPick)}
                        data-testid="featured-listen-now"
                        className="min-h-[36px] px-4 py-1.5 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer accent-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                        style={{ backgroundColor: 'var(--accent)' }}
                      >
                        {currentTrack?.id === activeFeatured.id && isPlaying ? (
                          <Pause className="w-3.5 h-3.5 fill-current" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-current" />
                        )}
                        <span>{t.listenNow}</span>
                      </motion.button>
                    </div>
                  </div>
                </div>

                {/* Pagination Dots */}
                {featuredTracks.length > 1 && (
                  <div
                    className="relative z-10 flex items-center justify-center gap-1.5 mt-3.5"
                    role="tablist"
                    aria-label={t.featuredPick}
                  >
                    {featuredTracks.map((item, idx) => {
                      const active = idx === safeFeaturedIdx;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-label={item.title}
                          onClick={() => setFeaturedIndex(idx)}
                          className="h-1.5 rounded-full transition-all duration-300 cursor-pointer"
                          style={{
                            width: active ? '20px' : '6px',
                            backgroundColor: active
                              ? 'var(--accent)'
                              : 'var(--ink-muted)',
                            opacity: active ? 1 : 0.35,
                          }}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Horizontal "Made For You" Cards: Liked Songs, Most Played, Daily Mix */}
          <section aria-labelledby="made-for-you-heading" className="space-y-3">
            <h2
              id="made-for-you-heading"
              className="font-serif text-xl font-semibold"
              style={{ color: 'var(--ink)' }}
            >
              {t.madeForYou}
            </h2>

            <div
              data-testid="made-for-you-row"
              className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0"
            >
              {madeForYouCards.map((card) => {
                const Icon = card.icon;
                return (
                  <motion.button
                    key={card.id}
                    type="button"
                    whileHover={{ y: -2, scale: 1.02 }}
                    whileTap={{ scale: 0.94 }}
                    transition={BOUNCY_SPRING}
                    onClick={() =>
                      onPlayTrackList(
                        card.list,
                        card.title,
                        card.id === 'daily-mix'
                      )
                    }
                    data-testid={`made-for-you-${card.id}`}
                    className="vinyl-card-interactive shrink-0 w-[148px] p-3 text-start flex flex-col gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  >
                    <div className="relative aspect-square w-full rounded-[15px] overflow-hidden">
                      {card.coverTrack ? (
                        <CoverArt
                          src={card.coverTrack.coverUrl}
                          alt={card.title}
                          fallbackGradient={card.coverTrack.fallbackGradient}
                          className="w-full h-full"
                        />
                      ) : (
                        <div
                          className="w-full h-full"
                          style={{ backgroundColor: 'var(--accent-soft)' }}
                        />
                      )}
                      <div
                        className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent"
                        aria-hidden="true"
                      />
                      <span
                        className="absolute top-2 start-2 w-7 h-7 rounded-full flex items-center justify-center text-white"
                        style={{ backgroundColor: 'rgba(17,19,24,0.62)' }}
                        aria-hidden="true"
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span
                        className="absolute bottom-2 end-2 w-8 h-8 rounded-full flex items-center justify-center text-white shadow-md accent-transition"
                        style={{ backgroundColor: 'var(--accent)' }}
                        aria-hidden="true"
                      >
                        <Play className="w-3.5 h-3.5 fill-current ms-0.5" />
                      </span>
                    </div>

                    <div className="min-w-0">
                      <span
                        className="block text-sm font-semibold leading-snug text-wrap-full"
                        style={{ color: 'var(--ink)' }}
                      >
                        {card.title}
                      </span>
                      <span
                        className="block text-[11.5px] mt-0.5 tabular-nums"
                        style={{ color: 'var(--ink-secondary)' }}
                      >
                        {card.count} {t.tracksReady}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </section>

          {/* Direct Track List */}
          <section aria-labelledby="home-tracks-heading" className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2
                id="home-tracks-heading"
                className="font-serif text-xl font-semibold"
                style={{ color: 'var(--ink)' }}
              >
                {t.yourTracks}
              </h2>
              <span
                className="text-xs tabular-nums"
                style={{ color: 'var(--ink-muted)' }}
              >
                {tracks.length} {t.tracksReady}
              </span>
            </div>

            <div
              data-testid="home-tracks-list"
              className="vinyl-card divide-y overflow-hidden"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {/* progressive */}<ProgressiveList items={tracks}>{(__vis) => __vis.map((track) => {
                const active = currentTrack?.id === track.id;
                return (
                  <div
                    key={track.id}
                    className="perf-row flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: active ? 'var(--accent-tint)' : 'transparent',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onPlayTrack(track, t.playlistSourceDefault)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-start min-h-[46px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-xl"
                    >
                      <div className="relative w-11 h-11 rounded-[12px] overflow-hidden shrink-0">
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
                            style={{
                              color: active ? 'var(--accent)' : 'var(--ink)',
                            }}
                          >
                            {track.title}
                          </span>
                          {active && <LiveEqualizerBars isPlaying={isPlaying} />}
                        </span>
                        <span
                          className="block text-xs leading-snug mt-0.5 text-wrap-full"
                          style={{ color: 'var(--ink-secondary)' }}
                        >
                          {track.artist} · {track.albumTitle}
                        </span>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className="text-xs tabular-nums"
                        style={{ color: 'var(--ink-muted)' }}
                      >
                        {formatTime(track.duration)}
                      </span>
                      <FavoriteHeartButton
                        isFavorite={track.isFavorite}
                        ariaLabel={track.title}
                        onToggle={() => onToggleFavorite(track.id)}
                        className="w-10 h-10"
                      />
                    </div>
                  </div>
                );
              })}</ProgressiveList>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export const HomeView = memo(HomeViewInner);
