import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

// Step A: Automatically patch React web source files before rebuilding dist/
// NOTE: legacy base64 "patchedFiles" snapshots removed — the repo sources under src/ are the single source of truth.
// (The old snapshots silently overwrote src/App.tsx with an outdated version, causing the white-screen crash in release builds.)

// Rebuild web assets so dist/ includes the MediaStore scanner & MediaSession notification fixes
console.log('Rebuilding dist/ with patched Sillon audio & scanner engine...');
execSync('npm run build', { stdio: 'inherit' });

// Step B: Configure AndroidManifest.xml + Native SillonMediaScannerPlugin

const manifestPath = path.join('android', 'app', 'src', 'main', 'AndroidManifest.xml');

if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');

  const permissions = [
    '<uses-permission android:name="android.permission.READ_MEDIA_AUDIO" />',
    '<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />',
    '<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />',
    '<uses-permission android:name="android.permission.WAKE_LOCK" />',
    '<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />',
    '<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />'
  ];

  permissions.forEach((perm) => {
    const permName = perm.match(/android:name="([^"]+)"/)[1];
    if (!manifest.includes(permName)) {
      manifest = manifest.replace('<application', `${perm}\n    <application`);
    }
  });

  if (!manifest.includes('android:requestLegacyExternalStorage="true"')) {
    manifest = manifest.replace(
      '<application',
      '<application android:requestLegacyExternalStorage="true" android:usesCleartextTraffic="true"'
    );
  }

  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('AndroidManifest.xml updated successfully for Sillon!');
}

// 2. Write Native Android MediaStore Scanner + Notification Service Plugin
const javaPkgDir = path.join('android', 'app', 'src', 'main', 'java', 'ir', 'hossein', 'sillon');
fs.mkdirSync(javaPkgDir, { recursive: true });

const scannerPluginJava = `package ir.hossein.sillon;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "SillonMediaScanner",
    permissions = {
        @Permission(
            alias = "audio",
            strings = {
                Manifest.permission.READ_MEDIA_AUDIO,
                Manifest.permission.READ_EXTERNAL_STORAGE
            }
        ),
        @Permission(
            alias = "notifications",
            strings = {
                Manifest.permission.POST_NOTIFICATIONS
            }
        )
    }
)
public class SillonMediaScannerPlugin extends Plugin {

    @PluginMethod
    public void scanAllAudio(PluginCall call) {
        if (!hasAudioPermission()) {
            requestPermissionForAlias("audio", call, "audioPermsCallback");
            return;
        }
        requestNotificationsIfNeeded();
        queryMediaStore(call);
    }

    @PermissionCallback
    private void audioPermsCallback(PluginCall call) {
        if (hasAudioPermission()) {
            requestNotificationsIfNeeded();
            queryMediaStore(call);
        } else {
            JSObject ret = new JSObject();
            ret.put("granted", false);
            ret.put("tracks", new JSArray());
            call.resolve(ret);
        }
    }

    private boolean hasAudioPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return getPermissionState("audio") == PermissionState.GRANTED
                || getContext().checkSelfPermission(Manifest.permission.READ_MEDIA_AUDIO) == android.content.pm.PackageManager.PERMISSION_GRANTED;
        } else {
            return getPermissionState("audio") == PermissionState.GRANTED
                || getContext().checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) == android.content.pm.PackageManager.PERMISSION_GRANTED;
        }
    }

    private void requestNotificationsIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (getContext().checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                try {
                    getActivity().requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 9042);
                } catch (Exception ignored) {}
            }
        }
    }

    private void queryMediaStore(PluginCall call) {
        new Thread(() -> {
            JSArray tracks = new JSArray();
            ContentResolver resolver = getContext().getContentResolver();
            Uri collection = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                ? MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
                : MediaStore.Audio.Media.EXTERNAL_CONTENT_URI;

            String[] projection = new String[]{
                MediaStore.Audio.Media._ID,
                MediaStore.Audio.Media.TITLE,
                MediaStore.Audio.Media.ARTIST,
                MediaStore.Audio.Media.ALBUM,
                MediaStore.Audio.Media.ALBUM_ID,
                MediaStore.Audio.Media.DURATION,
                MediaStore.Audio.Media.DATA,
                MediaStore.Audio.Media.YEAR
            };

            // Include every real audio file (many downloaded songs are not flagged IS_MUSIC),
            // only leave out system ringtones / notification / alarm sounds.
            String selection = MediaStore.Audio.Media.IS_RINGTONE + " == 0 AND "
                + MediaStore.Audio.Media.IS_NOTIFICATION + " == 0 AND "
                + MediaStore.Audio.Media.IS_ALARM + " == 0";
            String sortOrder = MediaStore.Audio.Media.DATE_ADDED + " DESC";

            try (Cursor cursor = resolver.query(collection, projection, selection, null, sortOrder)) {
                if (cursor != null) {
                    int idCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media._ID);
                    int titleCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.TITLE);
                    int artistCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ARTIST);
                    int albumCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM);
                    int albumIdCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM_ID);
                    int durCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DURATION);
                    int dataCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DATA);
                    int yearCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.YEAR);

                    while (cursor.moveToNext()) {
                        long id = cursor.getLong(idCol);
                        String title = cursor.getString(titleCol);
                        String artist = cursor.getString(artistCol);
                        String album = cursor.getString(albumCol);
                        long albumId = cursor.getLong(albumIdCol);
                        long durationMs = cursor.getLong(durCol);
                        String filePath = cursor.getString(dataCol);
                        int year = cursor.getInt(yearCol);

                        // skip tiny UI sounds; duration 0 means MediaStore has not parsed it yet - keep those
                        if (durationMs > 0 && durationMs < 5000) continue;

                        Uri contentUri = ContentUris.withAppendedId(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, id);
                        Uri artUri = ContentUris.withAppendedId(Uri.parse("content://media/external/audio/albumart"), albumId);

                        String folderPath = "Device Music";
                        if (filePath != null && filePath.contains("/")) {
                            int lastSlash = filePath.lastIndexOf('/');
                            folderPath = filePath.substring(0, lastSlash);
                        }

                        JSObject item = new JSObject();
                        item.put("id", String.valueOf(id));
                        item.put("title", title != null ? title : "Unknown Track");
                        item.put("artist", (artist != null && !artist.equals("<unknown>")) ? artist : "Unknown Artist");
                        item.put("album", (album != null && !album.equals("<unknown>")) ? album : "Singles");
                        item.put("duration", durationMs > 0 ? Math.round(durationMs / 1000.0) : 0);
                        item.put("contentUri", contentUri.toString());
                        item.put("filePath", filePath != null ? filePath : "");
                        item.put("folderPath", folderPath);
                        item.put("albumArtUri", artUri.toString());
                        item.put("year", year > 1900 ? year : 2025);
                        tracks.put(item);
                    }
                }
            } catch (Exception e) {
                call.reject("MediaStore scan failed: " + e.getMessage());
                return;
            }

            JSObject result = new JSObject();
            result.put("granted", true);
            result.put("tracks", tracks);
            call.resolve(result);
        }).start();
    }

    private static final java.util.concurrent.ExecutorService ART_EXECUTOR =
        java.util.concurrent.Executors.newFixedThreadPool(2);

    /**
     * Returns the embedded cover of one audio item as a small JPEG data URL
     * ({ dataUrl: "" } when the file has no artwork). Never rejects.
     */
    @PluginMethod
    public void getArtwork(PluginCall call) {
        final String contentUri = call.getString("contentUri", "");
        final String filePath = call.getString("filePath", "");
        final String albumArtUri = call.getString("albumArtUri", "");
        Integer sizeArg = call.getInt("size", 320);
        final int size = Math.max(64, Math.min(1024, sizeArg == null ? 320 : sizeArg));
        ART_EXECUTOR.execute(() -> {
            JSObject ret = new JSObject();
            String dataUrl = "";
            try {
                android.graphics.Bitmap bmp = SillonArtwork.loadAudioCover(
                    getContext(), contentUri, filePath, albumArtUri, size);
                if (bmp != null) {
                    dataUrl = SillonArtwork.toJpegDataUrl(bmp, 82);
                }
            } catch (Throwable ignored) {
                dataUrl = "";
            }
            ret.put("dataUrl", dataUrl);
            call.resolve(ret);
        });
    }
}
`;

fs.writeFileSync(path.join(javaPkgDir, 'SillonMediaScannerPlugin.java'), scannerPluginJava, 'utf8');

// 3. Register SillonMediaScannerPlugin in MainActivity.java
const mainActivityPath = path.join(javaPkgDir, 'MainActivity.java');
if (fs.existsSync(mainActivityPath)) {
  let mainAct = fs.readFileSync(mainActivityPath, 'utf8');
  if (!mainAct.includes('SillonMediaScannerPlugin')) {
    mainAct = mainAct.replace(
      'public class MainActivity extends BridgeActivity {}',
      `import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SillonMediaScannerPlugin.class);
        super.onCreate(savedInstanceState);
    }
}`
    );
    // Clean duplicate import if present
    mainAct = mainAct.replace(
      `import com.getcapacitor.BridgeActivity;\n\nimport android.os.Bundle;\nimport com.getcapacitor.BridgeActivity;`,
      `import android.os.Bundle;\nimport com.getcapacitor.BridgeActivity;`
    );
    fs.writeFileSync(mainActivityPath, mainAct, 'utf8');
    console.log('MainActivity.java updated with SillonMediaScannerPlugin!');
  }
}
