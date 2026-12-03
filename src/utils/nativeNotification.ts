/**
 * Bridge to the native SillonMediaNotification plugin (Android).
 * Renders the system media player card (MediaSession + MediaStyle) with cover art,
 * a live progress bar, seeking and previous / play-pause / next actions.
 * All calls are no-ops on web and can never throw into the UI.
 */

export interface NativeNotificationPayload {
  title: string;
  artist: string;
  album: string;
  playing: boolean;
  /** data: URL, content:// URI, blob:/http(s) URL (converted to data: before sending) or '' */
  artUri: string;
  /** seconds */
  position?: number;
  /** seconds */
  duration?: number;
  rate?: number;
}

interface NativeUpdateOptions {
  title: string;
  artist: string;
  album: string;
  playing: boolean;
  artUri: string;
  position: number;
  duration: number;
  rate: number;
  accent: string;
  accentSecondary: string;
  accentWarm: string;
}

interface SillonMediaNotificationPlugin {
  update(options: NativeUpdateOptions): Promise<void>;
  hide(): Promise<void>;
  requestPermissions(): Promise<{ granted: boolean }>;
}

interface SillonCapacitorGlobal {
  isNativePlatform?: () => boolean;
  Plugins?: {
    SillonMediaNotification?: SillonMediaNotificationPlugin;
  };
}

function getPlugin(): SillonMediaNotificationPlugin | undefined {
  if (typeof window === 'undefined') return undefined;
  const cap = (window as unknown as { Capacitor?: SillonCapacitorGlobal }).Capacitor;
  return cap?.Plugins?.SillonMediaNotification;
}

export function isNativeNotificationSupported(): boolean {
  return Boolean(getPlugin());
}

// ---------------------------------------------------------------------------
// Palette (fallback artwork + notification tint follow the app's accent palette)
// ---------------------------------------------------------------------------

let palette = { accent: '#4A558F', accentSecondary: '#7B86C9', accentWarm: '#C9A27B' };

function toHexColor(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const v = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(v)) return v;
  if (/^#[0-9a-f]{3}$/i.test(v)) {
    return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`;
  }
  const m = v.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i);
  if (m) {
    const h = (n: string) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0');
    return `#${h(m[1])}${h(m[2])}${h(m[3])}`;
  }
  return fallback;
}

export function setNativeNotificationPalette(p: {
  accent?: string;
  accentSecondary?: string;
  accentWarm?: string;
}): void {
  const next = {
    accent: toHexColor(p.accent, palette.accent),
    accentSecondary: toHexColor(p.accentSecondary, palette.accentSecondary),
    accentWarm: toHexColor(p.accentWarm, palette.accentWarm),
  };
  if (
    next.accent === palette.accent &&
    next.accentSecondary === palette.accentSecondary &&
    next.accentWarm === palette.accentWarm
  ) {
    return;
  }
  palette = next;
  if (lastPayload) pushUpdate(true);
}

// ---------------------------------------------------------------------------
// Artwork conversion (blob:/http URLs are not readable by the native side)
// ---------------------------------------------------------------------------

const artCache = new Map<string, string>();
const artPending = new Set<string>();

function isNativeReadable(url: string): boolean {
  return url.startsWith('data:') || url.startsWith('content://');
}

function convertArtToDataUrl(url: string): void {
  if (artPending.has(url) || artCache.has(url)) return;
  artPending.add(url);
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      artPending.delete(url);
      try {
        const max = 512;
        const k = Math.min(1, max / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || 1) * k));
        const h = Math.max(1, Math.round((img.naturalHeight || 1) * k));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          artCache.set(url, '');
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        artCache.set(url, canvas.toDataURL('image/jpeg', 0.85));
      } catch {
        artCache.set(url, '');
      }
      if (lastPayload && lastPayload.artUri === url) pushUpdate(true);
    };
    img.onerror = () => {
      artPending.delete(url);
      artCache.set(url, '');
    };
    img.src = url;
  } catch {
    artPending.delete(url);
    artCache.set(url, '');
  }
}

function resolveArt(url: string): string {
  if (!url) return '';
  if (isNativeReadable(url)) return url;
  const cached = artCache.get(url);
  if (cached !== undefined) return cached;
  convertArtToDataUrl(url);
  return '';
}

// ---------------------------------------------------------------------------
// Update throttling: send on real changes, and on position jumps (seek).
// The native progress bar animates on its own from position + playback speed.
// ---------------------------------------------------------------------------

let lastPayload: NativeNotificationPayload | null = null;
let lastSentSignature = '';
let lastSentPosition = 0;
let lastSentAt = 0;
let lastSentPlaying = false;
let lastSentRate = 1;

function safeNumber(n: unknown, fallback: number): number {
  return typeof n === 'number' && Number.isFinite(n) ? n : fallback;
}

function pushUpdate(force: boolean): void {
  const plugin = getPlugin();
  const payload = lastPayload;
  if (!plugin || !payload) return;

  const art = resolveArt(payload.artUri || '');
  const position = Math.max(0, safeNumber(payload.position, 0));
  const duration = Math.max(0, safeNumber(payload.duration, 0));
  const rate = safeNumber(payload.rate, 1) > 0 ? safeNumber(payload.rate, 1) : 1;

  const signature = [
    payload.title,
    payload.artist,
    payload.album,
    payload.playing ? 1 : 0,
    art.length,
    art.slice(-48),
    Math.round(duration),
    rate,
    palette.accent,
    palette.accentSecondary,
    palette.accentWarm,
  ].join('|');

  const now = Date.now();
  const expected = lastSentPlaying
    ? lastSentPosition + ((now - lastSentAt) / 1000) * lastSentRate
    : lastSentPosition;
  const drifted = Math.abs(expected - position) > 2.5;

  if (!force && signature === lastSentSignature && !drifted) return;

  lastSentSignature = signature;
  lastSentPosition = position;
  lastSentAt = now;
  lastSentPlaying = payload.playing;
  lastSentRate = rate;

  try {
    plugin
      .update({
        title: payload.title || 'Sillon',
        artist: payload.artist || '',
        album: payload.album || '',
        playing: Boolean(payload.playing),
        artUri: art,
        position,
        duration,
        rate,
        accent: palette.accent,
        accentSecondary: palette.accentSecondary,
        accentWarm: palette.accentWarm,
      })
      .catch(() => {});
  } catch {
    /* ignore */
  }
}

export function syncNativeMediaNotification(payload: NativeNotificationPayload): void {
  if (!getPlugin()) return;
  lastPayload = {
    ...payload,
    position: payload.position ?? lastPayload?.position ?? 0,
    duration: payload.duration ?? lastPayload?.duration ?? 0,
    rate: payload.rate ?? lastPayload?.rate ?? 1,
  };
  pushUpdate(false);
}

/** Position / duration / rate tick from the player (cheap: only sends on seek-like jumps). */
export function syncNativeMediaPosition(position: number, duration: number, rate: number): void {
  if (!lastPayload || !getPlugin()) return;
  lastPayload = { ...lastPayload, position, duration, rate };
  pushUpdate(false);
}

export function hideNativeMediaNotification(): void {
  const plugin = getPlugin();
  if (!plugin) return;
  lastPayload = null;
  lastSentSignature = '';
  try {
    plugin.hide().catch(() => {});
  } catch {
    /* ignore */
  }
}

// ---------------------------------------------------------------------------
// Actions from the notification / lock screen / headset
// ---------------------------------------------------------------------------

export type NativeMediaAction = 'play' | 'pause' | 'next' | 'prev' | 'seek';

export function addNativeMediaActionListener(
  handler: (action: NativeMediaAction, positionSeconds?: number) => void
): () => void {
  type ListenerHandle = { remove: () => unknown };
  const cap = typeof window !== 'undefined'
    ? (
        window as unknown as {
          Capacitor?: {
            addListener?: (
              plugin: string,
              event: string,
              cb: (data: { action: string; position?: number }) => void
            ) => ListenerHandle | Promise<ListenerHandle>;
          };
        }
      ).Capacitor
    : undefined;
  if (!cap?.addListener) return () => {};
  let handle: ListenerHandle | Promise<ListenerHandle> | undefined;
  try {
    // NOTE: the Android native bridge returns the handle synchronously
    // ({ remove }), while @capacitor/core returns a Promise. Support both.
    handle = cap.addListener('SillonMediaNotification', 'action', (data) => {
      try {
        if (!data || typeof data.action !== 'string') return;
        if (data.action === 'seek') {
          const pos = Number(data.position);
          if (Number.isFinite(pos) && pos >= 0) {
            // keep the drift tracker in sync so we don't bounce an update back
            lastSentPosition = pos;
            lastSentAt = Date.now();
            handler('seek', pos);
          }
          return;
        }
        handler(data.action as NativeMediaAction);
      } catch {
        /* never let a handler error escape into the bridge */
      }
    });
  } catch {
    return () => {};
  }
  return () => {
    try {
      const h = handle;
      if (!h) return;
      if (typeof (h as Promise<ListenerHandle>).then === 'function') {
        (h as Promise<ListenerHandle>)
          .then((x) => x?.remove?.())
          .catch(() => {});
      } else {
        const r = (h as ListenerHandle).remove?.();
        if (r && typeof (r as Promise<unknown>).catch === 'function') {
          (r as Promise<unknown>).catch(() => {});
        }
      }
    } catch {
      /* ignore */
    }
  };
}
