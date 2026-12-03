package ir.hossein.sillon;

import android.content.ContentResolver;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.RadialGradient;
import android.graphics.Shader;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;
import android.util.Size;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/**
 * Artwork helpers shared by the MediaStore scanner (cover thumbnails for the UI)
 * and the media notification (large cover / generated palette artwork).
 * Every method is defensive: it returns null instead of throwing.
 */
public final class SillonArtwork {

    private SillonArtwork() {}

    /** Loads the embedded cover of an audio item, scaled so its longest side is <= maxSize. */
    public static Bitmap loadAudioCover(Context ctx, String contentUri, String filePath, String albumArtUri, int maxSize) {
        Bitmap bmp = null;
        ContentResolver resolver = ctx.getContentResolver();

        // 1) Android 10+: MediaStore thumbnail (reads the embedded picture, cached by the system)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && notEmpty(contentUri)) {
            try {
                bmp = resolver.loadThumbnail(Uri.parse(contentUri), new Size(maxSize, maxSize), null);
            } catch (Throwable ignored) {
                bmp = null;
            }
        }

        // 2) Embedded picture straight from the file (ID3 APIC / FLAC picture / MP4 covr)
        if (bmp == null) {
            byte[] pic = null;
            MediaMetadataRetriever mmr = new MediaMetadataRetriever();
            try {
                if (notEmpty(contentUri)) {
                    mmr.setDataSource(ctx, Uri.parse(contentUri));
                } else if (notEmpty(filePath)) {
                    mmr.setDataSource(filePath);
                }
                pic = mmr.getEmbeddedPicture();
            } catch (Throwable ignored) {
                pic = null;
            } finally {
                try { mmr.release(); } catch (Throwable ignored) {}
            }
            if (pic == null && notEmpty(filePath) && notEmpty(contentUri)) {
                MediaMetadataRetriever mmr2 = new MediaMetadataRetriever();
                try {
                    mmr2.setDataSource(filePath);
                    pic = mmr2.getEmbeddedPicture();
                } catch (Throwable ignored) {
                    pic = null;
                } finally {
                    try { mmr2.release(); } catch (Throwable ignored) {}
                }
            }
            if (pic != null && pic.length > 0) {
                bmp = decodeSampled(pic, maxSize);
            }
        }

        // 3) Legacy album-art provider (pre-Android 10 devices)
        if (bmp == null && notEmpty(albumArtUri)) {
            bmp = loadFromContentUri(ctx, albumArtUri, maxSize);
        }

        return bmp == null ? null : scaleDown(bmp, maxSize);
    }

    public static Bitmap loadFromContentUri(Context ctx, String uri, int maxSize) {
        InputStream is = null;
        try {
            is = ctx.getContentResolver().openInputStream(Uri.parse(uri));
            if (is == null) return null;
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            byte[] buf = new byte[16 * 1024];
            int n;
            while ((n = is.read(buf)) > 0) bos.write(buf, 0, n);
            byte[] data = bos.toByteArray();
            if (data.length == 0) return null;
            return decodeSampled(data, maxSize);
        } catch (Throwable e) {
            return null;
        } finally {
            if (is != null) {
                try { is.close(); } catch (Throwable ignored) {}
            }
        }
    }

    public static Bitmap decodeDataUrl(String dataUrl, int maxSize) {
        try {
            int comma = dataUrl.indexOf(',');
            if (comma <= 0 || !dataUrl.substring(0, comma).contains(";base64")) return null;
            byte[] data = Base64.decode(dataUrl.substring(comma + 1), Base64.DEFAULT);
            return decodeSampled(data, maxSize);
        } catch (Throwable e) {
            return null;
        }
    }

    public static Bitmap decodeSampled(byte[] data, int maxSize) {
        try {
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(data, 0, data.length, bounds);
            int sample = 1;
            int longest = Math.max(bounds.outWidth, bounds.outHeight);
            while (longest / (sample * 2) >= maxSize) sample *= 2;
            BitmapFactory.Options opts = new BitmapFactory.Options();
            opts.inSampleSize = sample;
            Bitmap bmp = BitmapFactory.decodeByteArray(data, 0, data.length, opts);
            return bmp == null ? null : scaleDown(bmp, maxSize);
        } catch (Throwable e) {
            return null;
        }
    }

    public static Bitmap scaleDown(Bitmap src, int maxSize) {
        try {
            int w = src.getWidth();
            int h = src.getHeight();
            int longest = Math.max(w, h);
            if (longest <= maxSize) return src;
            float k = (float) maxSize / (float) longest;
            return Bitmap.createScaledBitmap(src, Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), true);
        } catch (Throwable e) {
            return src;
        }
    }

    public static String toJpegDataUrl(Bitmap bmp, int quality) {
        try {
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            bmp.compress(Bitmap.CompressFormat.JPEG, quality, bos);
            return "data:image/jpeg;base64," + Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP);
        } catch (Throwable e) {
            return "";
        }
    }

    public static int parseColor(String hex, int fallback) {
        if (hex == null) return fallback;
        try {
            String h = hex.trim();
            if (h.isEmpty()) return fallback;
            if (!h.startsWith("#")) h = "#" + h;
            return Color.parseColor(h);
        } catch (Throwable e) {
            return fallback;
        }
    }

    /**
     * Generated artwork for tracks without a cover: the app's current accent palette as a
     * soft gradient with a vinyl record, so the notification always matches the app theme.
     */
    public static Bitmap paletteArtwork(int size, int accent, int secondary, int warm) {
        Bitmap bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        try {
            Canvas c = new Canvas(bmp);
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);

            p.setShader(new LinearGradient(0, 0, size, size,
                new int[]{ darken(accent, 0.55f), accent, secondary },
                new float[]{ 0f, 0.55f, 1f }, Shader.TileMode.CLAMP));
            c.drawRect(0, 0, size, size, p);

            p.setShader(new RadialGradient(size * 0.25f, size * 0.2f, size * 0.75f,
                withAlpha(warm, 150), withAlpha(warm, 0), Shader.TileMode.CLAMP));
            c.drawRect(0, 0, size, size, p);
            p.setShader(null);

            float cx = size / 2f;
            float cy = size / 2f;
            float r = size * 0.36f;

            // record body
            p.setColor(Color.argb(235, 16, 16, 20));
            c.drawCircle(cx, cy, r, p);

            // grooves
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(Math.max(1f, size / 260f));
            for (float g = r * 0.42f; g < r * 0.97f; g += r * 0.075f) {
                p.setColor(Color.argb(46, 255, 255, 255));
                c.drawCircle(cx, cy, g, p);
            }
            // sheen
            p.setStrokeWidth(size * 0.02f);
            p.setColor(withAlpha(secondary, 90));
            c.drawArc(cx - r * 0.8f, cy - r * 0.8f, cx + r * 0.8f, cy + r * 0.8f, 200, 60, false, p);
            p.setStyle(Paint.Style.FILL);

            // label
            p.setShader(new LinearGradient(cx - r * 0.34f, cy - r * 0.34f, cx + r * 0.34f, cy + r * 0.34f,
                accent, warm, Shader.TileMode.CLAMP));
            c.drawCircle(cx, cy, r * 0.34f, p);
            p.setShader(null);
            p.setColor(Color.argb(230, 16, 16, 20));
            c.drawCircle(cx, cy, r * 0.05f, p);
        } catch (Throwable ignored) {
            // a plain bitmap is still fine
        }
        return bmp;
    }

    public static int darken(int color, float factor) {
        return Color.argb(Color.alpha(color),
            Math.round(Color.red(color) * factor),
            Math.round(Color.green(color) * factor),
            Math.round(Color.blue(color) * factor));
    }

    public static int withAlpha(int color, int alpha) {
        return Color.argb(alpha, Color.red(color), Color.green(color), Color.blue(color));
    }

    private static boolean notEmpty(String s) {
        return s != null && !s.isEmpty();
    }
}
