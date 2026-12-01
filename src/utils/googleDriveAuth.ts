import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { GoogleDriveAudioFile } from '../types/music';
import {
  buildDriveAudioQuery,
  DRIVE_SCOPES,
  isSupportedDriveAudioFile,
} from './googleDriveHelpers';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of DRIVE_SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({
  include_granted_scopes: 'true',
});

// Track active sign-in popup and cache OAuth access token STRICTLY in memory
// (never persisted to localStorage or sessionStorage).
let isSigningIn = false;
let cachedAccessToken: string | null = null;

// In-memory stream blob cache keyed by Google Drive file ID so replays & seeks stay instant
const driveStreamCache = new Map<string, { blobUrl: string; blob: Blob }>();

export class DriveAuthExpiredError extends Error {
  constructor(message = 'Google Drive session expired. Please sign in again.') {
    super(message);
    this.name = 'DriveAuthExpiredError';
  }
}

export const initGoogleDriveAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const signInWithGoogleDrive = async (): Promise<{
  user: User;
  accessToken: string;
}> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to retrieve Google Drive access token');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getGoogleDriveAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const getGoogleDriveCurrentUser = (): User | null => {
  return auth.currentUser;
};

export const logoutGoogleDrive = async (): Promise<void> => {
  cachedAccessToken = null;
  await auth.signOut();
};

export const revokeDriveBlobUrls = (): void => {
  for (const entry of driveStreamCache.values()) {
    try {
      URL.revokeObjectURL(entry.blobUrl);
    } catch {
      // Ignore cleanup errors
    }
  }
  driveStreamCache.clear();
};

export const getCachedDriveStream = (
  fileId: string
): { blobUrl: string; blob: Blob } | undefined => {
  return driveStreamCache.get(fileId);
};

interface DriveFilesApiResponse {
  files?: GoogleDriveAudioFile[];
  nextPageToken?: string;
}

/**
 * Lists audio files (MP3, WAV, FLAC, M4A) from the signed-in user's Google Drive.
 */
export async function listGoogleDriveAudioFiles(
  accessToken: string,
  searchTerm?: string
): Promise<GoogleDriveAudioFile[]> {
  const params = new URLSearchParams({
    q: buildDriveAudioQuery(searchTerm),
    fields: 'files(id,name,mimeType,size,modifiedTime,thumbnailLink)',
    orderBy: 'modifiedTime desc',
    pageSize: '80',
    spaces: 'drive',
    includeItemsFromAllDrives: 'true',
    supportsAllDrives: 'true',
  });

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new DriveAuthExpiredError();
  }

  if (!res.ok) {
    throw new Error(`Google Drive request failed (${res.status})`);
  }

  const data = (await res.json()) as DriveFilesApiResponse;
  const rawFiles = Array.isArray(data.files) ? data.files : [];
  return rawFiles.filter((file) =>
    isSupportedDriveAudioFile(file.name, file.mimeType)
  );
}

/**
 * Streams an audio file from Google Drive using an authenticated Bearer request and
 * creates a same-origin untainted Blob URL so Web Audio API AnalyserNode, EQ, seeking,
 * and lock-screen MediaSession work seamlessly with zero CORS taint or token exposure.
 */
export async function fetchGoogleDriveAudioStream(
  fileId: string,
  mimeType: string,
  accessToken: string
): Promise<{ blobUrl: string; blob: Blob }> {
  const existing = driveStreamCache.get(fileId);
  if (existing) return existing;

  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    fileId
  )}?alt=media&supportsAllDrives=true`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new DriveAuthExpiredError();
  }

  if (!res.ok) {
    throw new Error(`Unable to stream Drive audio (${res.status})`);
  }

  const rawBlob = await res.blob();
  const typedBlob =
    rawBlob.type && rawBlob.type.startsWith('audio/')
      ? rawBlob
      : new Blob([rawBlob], { type: mimeType || 'audio/mpeg' });
  const blobUrl = URL.createObjectURL(typedBlob);
  const entry = { blobUrl, blob: typedBlob };
  driveStreamCache.set(fileId, entry);
  return entry;
}
