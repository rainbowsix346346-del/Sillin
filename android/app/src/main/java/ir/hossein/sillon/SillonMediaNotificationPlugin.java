package ir.hossein.sillon;

import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * Capacitor bridge for Sillon's native media playback notification.
 * JS calls update(...) whenever track / playback state changes.
 * Every method resolves; none of them can reject or throw into the WebView.
 */
@CapacitorPlugin(
    name = "SillonMediaNotification",
    permissions = {
        @Permission(
            alias = "notifications",
            strings = { android.Manifest.permission.POST_NOTIFICATIONS }
        )
    }
)
public class SillonMediaNotificationPlugin extends Plugin {

    private static final String PERMISSION_ALIAS = "notifications";
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private boolean askedPermission = false;

    @Override
    public void load() {
        SillonMediaNotificationService.setActionListener(this::forwardAction);
    }

    private void forwardAction(String action) {
        JSObject data = new JSObject();
        if (action == null) return;
        if (action.startsWith(SillonMediaNotificationService.ACTION_SEEK_PREFIX)) {
            long ms;
            try {
                ms = Long.parseLong(action.substring(SillonMediaNotificationService.ACTION_SEEK_PREFIX.length()));
            } catch (Throwable e) {
                return;
            }
            data.put("action", "seek");
            data.put("position", ms / 1000.0);
            notifyListeners("action", data);
            return;
        }
        String name;
        switch (action) {
            case SillonMediaNotificationService.ACTION_PLAY:
                name = "play";
                break;
            case SillonMediaNotificationService.ACTION_PAUSE:
                name = "pause";
                break;
            case SillonMediaNotificationService.ACTION_NEXT:
                name = "next";
                break;
            case SillonMediaNotificationService.ACTION_PREV:
                name = "prev";
                break;
            default:
                return;
        }
        data.put("action", name);
        notifyListeners("action", data);
    }

    private Bundle extrasFrom(PluginCall call) {
        Bundle b = new Bundle();
        b.putString(SillonMediaNotificationService.EXTRA_TITLE, call.getString("title", "Sillon"));
        b.putString(SillonMediaNotificationService.EXTRA_ARTIST, call.getString("artist", ""));
        b.putString(SillonMediaNotificationService.EXTRA_ALBUM, call.getString("album", ""));
        Boolean playing = call.getBoolean("playing", false);
        b.putBoolean(SillonMediaNotificationService.EXTRA_PLAYING, playing != null && playing);
        String artUri = call.getString("artUri", "");
        b.putString(SillonMediaNotificationService.EXTRA_ART_URI, artUri == null ? "" : artUri);
        Double position = call.getDouble("position", 0.0);
        Double duration = call.getDouble("duration", 0.0);
        Double rate = call.getDouble("rate", 1.0);
        b.putLong(SillonMediaNotificationService.EXTRA_POSITION_MS,
            position == null || position.isNaN() ? 0L : Math.max(0L, Math.round(position * 1000.0)));
        b.putLong(SillonMediaNotificationService.EXTRA_DURATION_MS,
            duration == null || duration.isNaN() ? 0L : Math.max(0L, Math.round(duration * 1000.0)));
        b.putFloat(SillonMediaNotificationService.EXTRA_RATE,
            rate == null || rate.isNaN() ? 1f : rate.floatValue());
        b.putString(SillonMediaNotificationService.EXTRA_ACCENT, call.getString("accent", ""));
        b.putString(SillonMediaNotificationService.EXTRA_ACCENT_SECONDARY, call.getString("accentSecondary", ""));
        b.putString(SillonMediaNotificationService.EXTRA_ACCENT_WARM, call.getString("accentWarm", ""));
        return b;
    }

    private void deliverUpdate(final Bundle extras) {
        mainHandler.post(() -> {
            try {
                SillonMediaNotificationService running = SillonMediaNotificationService.getInstance();
                if (running != null) {
                    // Already in the foreground: update in place (no new foreground-service start,
                    // which Android 12+ forbids while the app is in the background).
                    running.applyUpdate(extras);
                    return;
                }
                Intent intent = new Intent(getContext(), SillonMediaNotificationService.class);
                intent.setAction(SillonMediaNotificationService.ACTION_UPDATE);
                intent.putExtras(extras);
                if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
                    getContext().startForegroundService(intent);
                } else {
                    getContext().startService(intent);
                }
            } catch (Throwable ignored) {
                // Notification is a nice-to-have; never break playback because of it.
            }
        });
    }

    @PluginMethod
    public void update(PluginCall call) {
        Bundle extras;
        try {
            extras = extrasFrom(call);
        } catch (Throwable e) {
            call.resolve();
            return;
        }
        if (needsPermissionPrompt()) {
            askedPermission = true;
            try {
                requestPermissionForAlias(PERMISSION_ALIAS, call, "notificationPermCallback");
                return;
            } catch (Throwable ignored) {
                // fall through and just try to show it
            }
        }
        deliverUpdate(extras);
        call.resolve();
    }

    @PluginMethod
    public void hide(PluginCall call) {
        mainHandler.post(() -> {
            try {
                SillonMediaNotificationService running = SillonMediaNotificationService.getInstance();
                if (running != null) {
                    running.hideAndStop();
                }
            } catch (Throwable ignored) {}
        });
        call.resolve();
    }

    @PluginMethod
    public void requestPermissions(PluginCall call) {
        if (needsPermissionPrompt()) {
            askedPermission = true;
            try {
                requestPermissionForAlias(PERMISSION_ALIAS, call, "notificationPermCallback");
                return;
            } catch (Throwable ignored) {}
        }
        JSObject result = new JSObject();
        result.put("granted", notificationsEnabled());
        call.resolve(result);
    }

    private boolean notificationsEnabled() {
        try {
            return NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
        } catch (Throwable e) {
            return true;
        }
    }

    private boolean needsPermissionPrompt() {
        return android.os.Build.VERSION.SDK_INT >= 33 && !askedPermission && !notificationsEnabled();
    }

    @PermissionCallback
    private void notificationPermCallback(PluginCall call) {
        try {
            if ("update".equals(call.getMethodName())) {
                // Media-playback foreground notifications are allowed to run even if denied.
                deliverUpdate(extrasFrom(call));
                call.resolve();
                return;
            }
            JSObject result = new JSObject();
            result.put("granted", notificationsEnabled());
            call.resolve(result);
        } catch (Throwable e) {
            call.resolve();
        }
    }
}
