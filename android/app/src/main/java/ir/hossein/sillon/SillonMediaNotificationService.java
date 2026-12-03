package ir.hossein.sillon;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.drawable.Icon;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Foreground service behind Sillon's media notification.
 *
 * Uses a real MediaSession + Notification.MediaStyle, so Android and MIUI/HyperOS render
 * the large media player card (cover art, live animated progress bar, seeking,
 * previous / play-pause / next) in the shade and on the lock screen.
 * Tracks without a cover get artwork generated from the app's current accent palette.
 */
public class SillonMediaNotificationService extends Service {

    public static final String CHANNEL_ID = "sillon_media_playback";
    public static final int NOTIFICATION_ID = 8471;

    public static final String ACTION_UPDATE = "ir.hossein.sillon.NOTIFICATION_UPDATE";
    public static final String ACTION_HIDE = "ir.hossein.sillon.NOTIFICATION_HIDE";
    public static final String ACTION_PLAY = "ir.hossein.sillon.NOTIFICATION_PLAY";
    public static final String ACTION_PAUSE = "ir.hossein.sillon.NOTIFICATION_PAUSE";
    public static final String ACTION_NEXT = "ir.hossein.sillon.NOTIFICATION_NEXT";
    public static final String ACTION_PREV = "ir.hossein.sillon.NOTIFICATION_PREV";
    /** Seek events are forwarded to JS as "seek:<milliseconds>". */
    public static final String ACTION_SEEK_PREFIX = "seek:";

    public static final String EXTRA_TITLE = "title";
    public static final String EXTRA_ARTIST = "artist";
    public static final String EXTRA_ALBUM = "album";
    public static final String EXTRA_PLAYING = "playing";
    public static final String EXTRA_ART_URI = "artUri";
    public static final String EXTRA_POSITION_MS = "positionMs";
    public static final String EXTRA_DURATION_MS = "durationMs";
    public static final String EXTRA_RATE = "rate";
    public static final String EXTRA_ACCENT = "accent";
    public static final String EXTRA_ACCENT_SECONDARY = "accentSecondary";
    public static final String EXTRA_ACCENT_WARM = "accentWarm";

    private static final int ART_SIZE = 320;

    private static volatile ActionListener actionListener;
    private static volatile SillonMediaNotificationService instance;

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final ExecutorService artExecutor = Executors.newSingleThreadExecutor();

    private MediaSession session;

    // current state
    private String title = "Sillon";
    private String artist = "";
    private String album = "";
    private boolean playing = false;
    private long positionMs = 0;
    private long durationMs = 0;
    private float rate = 1f;
    private int accent = Color.parseColor("#4A558F");
    private int accentSecondary = Color.parseColor("#7B86C9");
    private int accentWarm = Color.parseColor("#C9A27B");

    private String artKey = null;
    private Bitmap art = null;
    private boolean artIsCover = false;
    private boolean inForeground = false;

    public interface ActionListener {
        void onAction(String action);
    }

    public static void setActionListener(ActionListener listener) {
        actionListener = listener;
    }

    /** The running service, or null. Lets the plugin update it without re-starting a foreground service. */
    public static SillonMediaNotificationService getInstance() {
        return instance;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
        createChannel();
        createSession();
    }

    @Override
    public void onDestroy() {
        instance = null;
        try {
            if (session != null) {
                session.setActive(false);
                session.release();
            }
        } catch (Throwable ignored) {}
        session = null;
        try { artExecutor.shutdownNow(); } catch (Throwable ignored) {}
        super.onDestroy();
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm == null) return;
        NotificationChannel channel = new NotificationChannel(
            CHANNEL_ID,
            "Sillon Playback",
            NotificationManager.IMPORTANCE_LOW
        );
        channel.setDescription("Sillon music playback controls");
        channel.setShowBadge(false);
        channel.setSound(null, null);
        channel.enableVibration(false);
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(channel);
    }

    @SuppressWarnings("deprecation")
    private void createSession() {
        try {
            session = new MediaSession(this, "SillonPlayback");
            session.setFlags(MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
            session.setCallback(new MediaSession.Callback() {
                @Override public void onPlay() { dispatch(ACTION_PLAY); }
                @Override public void onPause() { dispatch(ACTION_PAUSE); }
                @Override public void onStop() { dispatch(ACTION_PAUSE); }
                @Override public void onSkipToNext() { dispatch(ACTION_NEXT); }
                @Override public void onSkipToPrevious() { dispatch(ACTION_PREV); }
                @Override public void onSeekTo(long pos) {
                    positionMs = Math.max(0, pos);
                    applyPlaybackState();
                    dispatch(ACTION_SEEK_PREFIX + positionMs);
                }
            }, mainHandler);
            Intent openApp = getPackageManager().getLaunchIntentForPackage(getPackageName());
            if (openApp != null) {
                session.setSessionActivity(PendingIntent.getActivity(
                    this, 10, openApp,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            }
            session.setActive(true);
        } catch (Throwable e) {
            session = null; // notification still works without a session
        }
    }

    private void dispatch(String action) {
        ActionListener listener = actionListener;
        if (listener != null) {
            mainHandler.post(() -> {
                try { listener.onAction(action); } catch (Throwable ignored) {}
            });
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            // Restarted by the system with no state: show what we have (or nothing) safely.
            if (!inForeground) {
                stopSelf();
            }
            return START_NOT_STICKY;
        }
        String action = intent.getAction();
        if (ACTION_HIDE.equals(action)) {
            hideAndStop();
            return START_NOT_STICKY;
        }
        if (ACTION_UPDATE.equals(action)) {
            Bundle extras = intent.getExtras();
            applyUpdate(extras == null ? new Bundle() : extras);
        } else if (ACTION_PLAY.equals(action)
            || ACTION_PAUSE.equals(action)
            || ACTION_NEXT.equals(action)
            || ACTION_PREV.equals(action)) {
            dispatch(action);
            if (!inForeground) {
                // Never leave a startForegroundService() call without startForeground().
                postNotification();
            }
        } else if (!inForeground) {
            postNotification();
        }
        return START_NOT_STICKY;
    }

    /** Must be called on the main thread. */
    public void applyUpdate(Bundle b) {
        title = nonEmpty(b.getString(EXTRA_TITLE), "Sillon");
        artist = nonNull(b.getString(EXTRA_ARTIST));
        album = nonNull(b.getString(EXTRA_ALBUM));
        playing = b.getBoolean(EXTRA_PLAYING, false);
        positionMs = Math.max(0, b.getLong(EXTRA_POSITION_MS, 0));
        durationMs = Math.max(0, b.getLong(EXTRA_DURATION_MS, 0));
        float r = b.getFloat(EXTRA_RATE, 1f);
        rate = (r > 0f && r < 8f) ? r : 1f;
        int newAccent = SillonArtwork.parseColor(b.getString(EXTRA_ACCENT), accent);
        int newSecondary = SillonArtwork.parseColor(b.getString(EXTRA_ACCENT_SECONDARY), accentSecondary);
        int newWarm = SillonArtwork.parseColor(b.getString(EXTRA_ACCENT_WARM), accentWarm);
        boolean paletteChanged = newAccent != accent || newSecondary != accentSecondary || newWarm != accentWarm;
        accent = newAccent;
        accentSecondary = newSecondary;
        accentWarm = newWarm;

        String artUri = nonNull(b.getString(EXTRA_ART_URI));
        String key = artUri.isEmpty() ? "" : (artUri.length() + ":" + artUri.hashCode());
        if (artKey == null || !artKey.equals(key)) {
            artKey = key;
            art = SillonArtwork.paletteArtwork(ART_SIZE, accent, accentSecondary, accentWarm);
            artIsCover = false;
            if (!artUri.isEmpty()) {
                loadArtAsync(key, artUri);
            }
        } else if (paletteChanged && !artIsCover) {
            art = SillonArtwork.paletteArtwork(ART_SIZE, accent, accentSecondary, accentWarm);
        }

        applyMetadata();
        applyPlaybackState();
        postNotification();
    }

    private void loadArtAsync(final String key, final String artUri) {
        try {
            artExecutor.execute(() -> {
                Bitmap loaded = null;
                try {
                    if (artUri.startsWith("data:")) {
                        loaded = SillonArtwork.decodeDataUrl(artUri, ART_SIZE);
                    } else if (artUri.startsWith("content://media/") && artUri.contains("/audio/media/")) {
                        loaded = SillonArtwork.loadAudioCover(this, artUri, "", "", ART_SIZE);
                    } else if (artUri.startsWith("content://")) {
                        loaded = SillonArtwork.loadFromContentUri(this, artUri, ART_SIZE);
                    }
                } catch (Throwable ignored) {
                    loaded = null;
                }
                final Bitmap result = loaded;
                if (result == null) return;
                mainHandler.post(() -> {
                    if (instance == null || artKey == null || !artKey.equals(key)) return;
                    art = result;
                    artIsCover = true;
                    applyMetadata();
                    postNotification();
                });
            });
        } catch (Throwable ignored) {
            // executor shut down
        }
    }

    private void applyMetadata() {
        if (session == null) return;
        try {
            MediaMetadata.Builder mb = new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, title)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, artist)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, album)
                .putString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE, title)
                .putString(MediaMetadata.METADATA_KEY_DISPLAY_SUBTITLE, artist);
            if (durationMs > 0) {
                mb.putLong(MediaMetadata.METADATA_KEY_DURATION, durationMs);
            }
            if (art != null) {
                mb.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, art);
                mb.putBitmap(MediaMetadata.METADATA_KEY_ART, art);
            }
            session.setMetadata(mb.build());
        } catch (Throwable ignored) {}
    }

    private void applyPlaybackState() {
        if (session == null) return;
        try {
            long actions = PlaybackState.ACTION_PLAY
                | PlaybackState.ACTION_PAUSE
                | PlaybackState.ACTION_PLAY_PAUSE
                | PlaybackState.ACTION_SKIP_TO_NEXT
                | PlaybackState.ACTION_SKIP_TO_PREVIOUS
                | PlaybackState.ACTION_STOP;
            if (durationMs > 0) actions |= PlaybackState.ACTION_SEEK_TO;
            PlaybackState state = new PlaybackState.Builder()
                .setActions(actions)
                .setState(
                    playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                    positionMs,
                    playing ? rate : 0f,
                    SystemClock.elapsedRealtime())
                .build();
            session.setPlaybackState(state);
        } catch (Throwable ignored) {}
    }

    private void postNotification() {
        Notification notification;
        try {
            notification = buildNotification();
        } catch (Throwable e) {
            notification = buildFallbackNotification();
        }
        try {
            if (!inForeground) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    startForeground(NOTIFICATION_ID, notification,
                        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
                } else {
                    startForeground(NOTIFICATION_ID, notification);
                }
                inForeground = true;
            } else {
                NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                if (nm != null) nm.notify(NOTIFICATION_ID, notification);
            }
        } catch (Throwable e) {
            // e.g. foreground start not allowed right now: fall back to a plain notification
            try {
                NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                if (nm != null) nm.notify(NOTIFICATION_ID, notification);
            } catch (Throwable ignored) {}
        }
    }

    @SuppressWarnings("deprecation")
    private Notification.Builder newBuilder() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            return new Notification.Builder(this, CHANNEL_ID);
        }
        return new Notification.Builder(this).setPriority(Notification.PRIORITY_LOW);
    }

    private Notification buildNotification() {
        Notification.Builder builder = newBuilder()
            .setSmallIcon(R.drawable.ic_stat_sillon)
            .setContentTitle(title)
            .setContentText(artist.isEmpty() ? album : artist)
            .setOnlyAlertOnce(true)
            .setOngoing(playing)
            .setShowWhen(false)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setCategory(Notification.CATEGORY_TRANSPORT)
            .setColor(accent);

        if (!album.isEmpty() && !album.equals(artist)) {
            builder.setSubText(album);
        }

        Intent openApp = getPackageManager().getLaunchIntentForPackage(getPackageName());
        if (openApp != null) {
            builder.setContentIntent(PendingIntent.getActivity(
                this, 0, openApp,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }
        builder.setDeleteIntent(servicePendingIntent(ACTION_PAUSE, 9));

        if (art != null) {
            builder.setLargeIcon(art);
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            builder.setColorized(true);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            builder.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        }

        builder.addAction(action(R.drawable.ic_notif_prev, "Previous", ACTION_PREV, 1));
        if (playing) {
            builder.addAction(action(R.drawable.ic_notif_pause, "Pause", ACTION_PAUSE, 2));
        } else {
            builder.addAction(action(R.drawable.ic_notif_play, "Play", ACTION_PLAY, 2));
        }
        builder.addAction(action(R.drawable.ic_notif_next, "Next", ACTION_NEXT, 3));

        Notification.MediaStyle style = new Notification.MediaStyle()
            .setShowActionsInCompactView(0, 1, 2);
        if (session != null) {
            style.setMediaSession(session.getSessionToken());
        }
        builder.setStyle(style);

        return builder.build();
    }

    /** Minimal notification used only if the rich one fails to build for any reason. */
    private Notification buildFallbackNotification() {
        return newBuilder()
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle(title)
            .setContentText(artist)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .build();
    }

    private Notification.Action action(int iconRes, String label, String action, int requestCode) {
        return new Notification.Action.Builder(
            Icon.createWithResource(this, iconRes), label, servicePendingIntent(action, requestCode)
        ).build();
    }

    private PendingIntent servicePendingIntent(String action, int requestCode) {
        Intent intent = new Intent(this, SillonMediaNotificationService.class);
        intent.setAction(action);
        return PendingIntent.getService(
            this, requestCode, intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    @SuppressWarnings("deprecation")
    public void hideAndStop() {
        instance = null;
        try {
            if (session != null) {
                PlaybackState state = new PlaybackState.Builder()
                    .setState(PlaybackState.STATE_STOPPED, 0, 0f)
                    .build();
                session.setPlaybackState(state);
                session.setActive(false);
            }
        } catch (Throwable ignored) {}
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                stopForeground(STOP_FOREGROUND_REMOVE);
            } else {
                stopForeground(true);
            }
        } catch (Throwable ignored) {}
        try {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(NOTIFICATION_ID);
        } catch (Throwable ignored) {}
        inForeground = false;
        stopSelf();
    }

    private static String nonNull(String s) {
        return s == null ? "" : s;
    }

    private static String nonEmpty(String s, String fallback) {
        return (s == null || s.trim().isEmpty()) ? fallback : s;
    }
}
