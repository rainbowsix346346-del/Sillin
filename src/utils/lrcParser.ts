import { LyricLine } from '../types/music';

const LRC_TIMESTAMP_RE = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

/**
 * Parses timestamped `.lrc` lyrics (supporting multiple timestamps per line and
 * skipping metadata tags like `[ti:...]`, `[ar:...]`) or falls back to evenly
 * spacing plain-text lyric lines across the track duration.
 */
export function parseLrcOrPlainLyrics(
  raw: string,
  trackDurationSec = 180
): LyricLine[] {
  const safeDuration =
    Number.isFinite(trackDurationSec) && trackDurationSec > 0
      ? trackDurationSec
      : 180;
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const timedLines: LyricLine[] = [];

  for (const line of lines) {
    const matches = Array.from(line.matchAll(LRC_TIMESTAMP_RE));
    if (matches.length === 0) continue;

    const text = line.replace(LRC_TIMESTAMP_RE, '').trim();
    if (!text) continue;

    for (const match of matches) {
      const minutes = Number.parseInt(match[1], 10);
      const seconds = Number.parseInt(match[2], 10);
      const fracRaw = match[3] || '';
      const frac =
        fracRaw.length === 3
          ? Number.parseInt(fracRaw, 10) / 1000
          : fracRaw.length === 2
            ? Number.parseInt(fracRaw, 10) / 100
            : fracRaw.length === 1
              ? Number.parseInt(fracRaw, 10) / 10
              : 0;

      const time = Math.max(0, Number((minutes * 60 + seconds + frac).toFixed(3)));
      timedLines.push({ time, text });
    }
  }

  if (timedLines.length > 0) {
    return timedLines.sort((a, b) => a.time - b.time);
  }

  // Fallback for plain text lyrics (ignoring bracketed metadata tags)
  const plainLines = lines.filter((line) => !/^\[[a-z]{2,}:.*\]$/i.test(line));
  if (plainLines.length === 0) return [];

  const step = safeDuration / plainLines.length;
  return plainLines.map((text, index) => ({
    time: Number((index * step).toFixed(2)),
    text,
  }));
}

/**
 * Computes the shortest signed angular delta in degrees from `prevAngleDeg` to `nextAngleDeg`,
 * cleanly handling wrap-around across the -180/+180 boundary.
 */
export function normalizeAngleDelta(
  prevAngleDeg: number,
  nextAngleDeg: number
): number {
  let delta = nextAngleDeg - prevAngleDeg;
  while (delta > 180) delta -= 360;
  while (delta <= -180) delta += 360;
  return delta;
}

/**
 * Converts a vinyl turntable angular delta (degrees) into an audio scrub time delta (seconds).
 * At 1.0 sensitivity, one full 360° platter turn scrubs 16 seconds of audio.
 */
export function angleDeltaToTimeDelta(
  deltaDeg: number,
  sensitivity = 1.0
): number {
  const safeSensitivity =
    Number.isFinite(sensitivity) && sensitivity > 0 ? sensitivity : 1.0;
  return (deltaDeg / 360) * 16 * safeSensitivity;
}
