/**
 * Bridge to the native SillonMediaNotification plugin (Android).
 * Renders the real system media playback notification with play/pause/next/prev actions.
 * All calls are no-ops on web.
 */

interface SillonMediaNotificationPlugin {
  update(options: {
    title: string;
    artist: string;
    album: string;
    playing: boolean;
    artUri: string;
  }): Promise<void>;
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

let lastSignature = '';

export function syncNativeMediaNotification(payload: {
  title: string;
  artist: string;
  album: string;
  playing: boolean;
  artUri: string;
}): void {
  const plugin = getPlugin();
  if (!plugin) return;
  const signature = `${payload.title}|${payload.artist}|${payload.playing}|${payload.artUri}`;
  if (signature === lastSignature) return;
  lastSignature = signature;
  plugin.update(payload).catch(() => {});
}

export function hideNativeMediaNotification(): void {
  const plugin = getPlugin();
  if (!plugin) return;
  lastSignature = '';
  plugin.hide().catch(() => {});
}

export type NativeMediaAction = 'play' | 'pause' | 'next' | 'prev';

export function addNativeMediaActionListener(
  handler: (action: NativeMediaAction) => void
): () => void {
  type ListenerHandle = { remove: () => unknown };
  const cap = typeof window !== 'undefined'
    ? (
        window as unknown as {
          Capacitor?: {
            addListener?: (
              plugin: string,
              event: string,
              cb: (data: { action: string }) => void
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
      if (data && typeof data.action === 'string') {
        handler(data.action as NativeMediaAction);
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
