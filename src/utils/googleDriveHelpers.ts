import { GoogleDriveAudioFile, Track } from '../types/music';
import { SLEEVE_PALETTES } from '../data/catalog';
import { parseLocalFileName } from './musicLogic';

/**
 * Provisioned Google Drive OAuth scopes matching the app's configured OAuth client.
 */
export const DRIVE_SCOPES: readonly string[] = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.activity',
  'https://www.googleapis.com/auth/drive.activity.readonly',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/drive.apps.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.install',
  'https://www.googleapis.com/auth/drive.meet.readonly',
  'https://www.googleapis.com/auth/drive.metadata',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/drive.photos.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.scripts',
];

export const SUPPORTED_DRIVE_AUDIO_EXTENSIONS = [
  'mp3',
  'wav',
  'flac',
  'm4a',
] as const;

const SUPPORTED_DRIVE_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/vnd.wave',
  'audio/flac',
  'audio/x-flac',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/aac',
]);

/**
 * Checks whether a Google Drive file is a supported audio format (MP3, WAV, FLAC, M4A).
 */
export function isSupportedDriveAudioFile(
  name: string,
  mimeType?: string
): boolean {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (
    SUPPORTED_DRIVE_AUDIO_EXTENSIONS.includes(
      ext as (typeof SUPPORTED_DRIVE_AUDIO_EXTENSIONS)[number]
    )
  ) {
    return true;
  }
  const normalizedMime = (mimeType || '').toLowerCase().trim();
  return SUPPORTED_DRIVE_MIME_TYPES.has(normalizedMime);
}

/**
 * Builds a Google Drive v3 API query (`q`) that lists non-trashed MP3, WAV, FLAC, and M4A
 * audio files, optionally filtered by a safely escaped search string.
 */
export function buildDriveAudioQuery(searchTerm?: string): string {
  const mimeOrExtFilter = [
    "mimeType = 'audio/mpeg'",
    "mimeType = 'audio/mp3'",
    "mimeType = 'audio/wav'",
    "mimeType = 'audio/x-wav'",
    "mimeType = 'audio/flac'",
    "mimeType = 'audio/x-flac'",
    "mimeType = 'audio/mp4'",
    "mimeType = 'audio/x-m4a'",
    "mimeType = 'audio/m4a'",
    "name contains '.mp3'",
    "name contains '.wav'",
    "name contains '.flac'",
    "name contains '.m4a'",
  ].join(' or ');

  const clauses = ['trashed = false', `(${mimeOrExtFilter})`];

  const trimmed = (searchTerm || '').trim();
  if (trimmed.length > 0) {
    const escaped = trimmed.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    clauses.push(`name contains '${escaped}'`);
  }

  return clauses.join(' and ');
}

/**
 * Formats a byte size string/number from Google Drive metadata into readable KB/MB labels.
 */
export function formatDriveFileSize(bytes?: string | number): string {
  const numeric = typeof bytes === 'string' ? Number(bytes) : bytes;
  if (!numeric || !Number.isFinite(numeric) || numeric <= 0) return '—';
  if (numeric < 1024 * 1024) {
    return `${Math.max(1, Math.round(numeric / 1024))} KB`;
  }
  return `${(numeric / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Returns a crisp uppercase audio format badge for Drive files (`MP3`, `FLAC`, `WAV`, `M4A`).
 */
export function getDriveAudioFormatBadge(
  name: string,
  mimeType?: string
): string {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'flac' || mimeType?.toLowerCase().includes('flac')) return 'FLAC';
  if (ext === 'wav' || mimeType?.toLowerCase().includes('wav')) return 'WAV';
  if (
    ext === 'm4a' ||
    mimeType?.toLowerCase().includes('m4a') ||
    mimeType?.toLowerCase().includes('mp4')
  ) {
    return 'M4A';
  }
  return 'MP3';
}

/**
 * Maps a Google Drive audio file record into a Sillon `Track` compatible with
 * audioEngine.ts, mediaSession.ts, and LibraryView.
 */
export function mapDriveFileToTrack(
  file: GoogleDriveAudioFile,
  indexOffset: number,
  streamUrl = '',
  extractedMeta?: Partial<Track>
): Track {
  const parsed = parseLocalFileName(file.name);
  const paletteSeed = SLEEVE_PALETTES[indexOffset % SLEEVE_PALETTES.length];
  const fileSizeBytes = file.size ? Number(file.size) : undefined;
  const year = file.modifiedTime
    ? new Date(file.modifiedTime).getFullYear() || new Date().getFullYear()
    : new Date().getFullYear();

  const artist =
    extractedMeta?.artist ||
    (parsed.artist === 'Local Archive' ? 'Google Drive' : parsed.artist);
  const title = extractedMeta?.title || parsed.title;
  const albumTitle = extractedMeta?.albumTitle || 'Google Drive';

  return {
    id: `gdrive-${file.id}`,
    title,
    artist,
    albumId: extractedMeta?.albumId || 'alb-google-drive',
    albumTitle,
    genre: extractedMeta?.genre || getDriveAudioFormatBadge(file.name, file.mimeType),
    year: extractedMeta?.year || year,
    duration: extractedMeta?.duration ?? 0,
    coverUrl: extractedMeta?.coverUrl || '',
    coverBytes: extractedMeta?.coverBytes,
    fallbackGradient: paletteSeed.gradient,
    accentSeedHex: paletteSeed.hex,
    isFavorite: false,
    isLocalFile: false,
    isGoogleDrive: true,
    driveFileId: file.id,
    driveMimeType: file.mimeType,
    folderPath: 'Google Drive',
    fileName: file.name,
    fileSizeBytes: Number.isFinite(fileSizeBytes) ? fileSizeBytes : undefined,
    playCount: 0,
    audioUrl: streamUrl,
    lyrics: extractedMeta?.lyrics || [],
    addedOrder: indexOffset + 1,
    moodShiftDeg: (indexOffset % 4) * 11,
  };
}
