import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  FileAudio,
  Loader2,
  LogOut,
  Play,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { GoogleDriveAudioFile } from '../types/music';
import { BOUNCY_SPRING } from '../data/catalog';
import { Translations } from '../utils/i18n';
import {
  DriveAuthExpiredError,
  getGoogleDriveAccessToken,
  getGoogleDriveCurrentUser,
  initGoogleDriveAuth,
  listGoogleDriveAudioFiles,
  logoutGoogleDrive,
  signInWithGoogleDrive,
} from '../utils/googleDriveAuth';
import {
  formatDriveFileSize,
  getDriveAudioFormatBadge,
} from '../utils/googleDriveHelpers';
import { BubbleBackButton } from './BubbleBackButton';

interface GoogleDriveModalProps {
  isOpen: boolean;
  t: Translations;
  onClose: () => void;
  onSelectDriveFiles: (
    files: GoogleDriveAudioFile[],
    accessToken: string
  ) => void;
}

export function GoogleDriveIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      fill="none"
    >
      <path
        d="M8.5 3.5h7l6 10.5-3.5 6H6l-3.5-6 6-10.5Z"
        fill="currentColor"
        fillOpacity="0.1"
      />
      <path d="M8.56 3.5h6.88l6.06 10.5h-6.88L8.56 3.5Z" fill="#FBBC04" />
      <path d="M2.5 14l6.06-10.5 3.44 5.96L5.94 20 2.5 14Z" fill="#0F9D58" />
      <path d="M5.94 20l3.44-6h12.12l-3.44 6H5.94Z" fill="#4285F4" />
    </svg>
  );
}

export function GoogleDriveModal({
  isOpen,
  t,
  onClose,
  onSelectDriveFiles,
}: GoogleDriveModalProps) {
  const [needsAuth, setNeedsAuth] = useState<boolean>(
    () => !getGoogleDriveAccessToken()
  );
  const [user, setUser] = useState<User | null>(() =>
    getGoogleDriveCurrentUser()
  );
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    getGoogleDriveAccessToken()
  );
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [files, setFiles] = useState<GoogleDriveAudioFile[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Subscribe to Firebase Auth state & in-memory token availability
  useEffect(() => {
    const unsub = initGoogleDriveAuth(
      (authedUser, token) => {
        setUser(authedUser);
        setAccessToken(token);
        setNeedsAuth(false);
      },
      () => {
        setAccessToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsub();
  }, []);

  const loadFiles = useCallback(
    async (token: string, query?: string) => {
      setIsLoadingFiles(true);
      setErrorMessage(null);
      try {
        const audioFiles = await listGoogleDriveAudioFiles(token, query);
        setFiles(audioFiles);
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          setAccessToken(null);
          setNeedsAuth(true);
          setErrorMessage(t.driveAuthExpiredNotice);
        } else {
          setErrorMessage(t.driveErrorNotice);
        }
      } finally {
        setIsLoadingFiles(false);
      }
    },
    [t.driveAuthExpiredNotice, t.driveErrorNotice]
  );

  // Load Drive audio files whenever modal opens with an active token or query changes
  useEffect(() => {
    if (!isOpen || needsAuth || !accessToken) return;
    const handle = window.setTimeout(() => {
      void loadFiles(accessToken, searchQuery);
    }, searchQuery.trim() ? 260 : 0);
    return () => window.clearTimeout(handle);
  }, [isOpen, needsAuth, accessToken, searchQuery, loadFiles]);

  // Reset transient selection when modal closes
  useEffect(() => {
    if (!isOpen) {
      setSelectedIds(new Set());
      setErrorMessage(null);
    }
  }, [isOpen]);

  const handleGoogleSignIn = async () => {
    setIsLoggingIn(true);
    setErrorMessage(null);
    try {
      const result = await signInWithGoogleDrive();
      setUser(result.user);
      setAccessToken(result.accessToken);
      setNeedsAuth(false);
      await loadFiles(result.accessToken, searchQuery);
    } catch {
      setErrorMessage(t.driveErrorNotice);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logoutGoogleDrive();
    } finally {
      setUser(null);
      setAccessToken(null);
      setFiles([]);
      setSelectedIds(new Set());
      setNeedsAuth(true);
    }
  };

  const toggleSelection = (fileId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(fileId)) {
        next.delete(fileId);
      } else {
        next.add(fileId);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedIds.size === files.length && files.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(files.map((f) => f.id)));
    }
  };

  const handlePlaySingle = (file: GoogleDriveAudioFile) => {
    if (!accessToken) {
      setNeedsAuth(true);
      return;
    }
    onSelectDriveFiles([file], accessToken);
    onClose();
  };

  const handlePlaySelected = () => {
    if (!accessToken) {
      setNeedsAuth(true);
      return;
    }
    const chosen = files.filter((f) => selectedIds.has(f.id));
    if (chosen.length === 0) return;
    onSelectDriveFiles(chosen, accessToken);
    onClose();
  };

  const selectedCount = selectedIds.size;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-6"
          style={{ backgroundColor: 'rgba(8, 10, 16, 0.72)' }}
          onClick={onClose}
          data-testid="google-drive-modal-backdrop"
        >
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={BOUNCY_SPRING}
            role="dialog"
            aria-modal="true"
            aria-label={t.driveModalTitle}
            data-testid="google-drive-modal"
            onClick={(e) => e.stopPropagation()}
            className="frosted-modal w-full max-w-xl max-h-[86vh] rounded-[28px] overflow-hidden flex flex-col shadow-2xl"
          >
            {/* Modal Header */}
            <div
              className="flex items-center justify-between gap-3 px-5 py-4 border-b shrink-0"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <BubbleBackButton
                  onClick={onClose}
                  ariaLabel={t.backBtn}
                  testId="google-drive-back-btn"
                />
                <div
                  className="w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <GoogleDriveIcon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2
                    className="font-serif text-lg sm:text-xl font-semibold leading-snug text-wrap-full"
                    style={{ color: 'var(--ink)' }}
                  >
                    {t.driveModalTitle}
                  </h2>
                  <p
                    className="text-xs leading-snug text-wrap-full"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    {t.driveModalSubtitle}
                  </p>
                </div>
              </div>

              {!needsAuth && user && (
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="min-h-[36px] px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                  style={{
                    backgroundColor: 'var(--surface-elevated)',
                    color: 'var(--ink-secondary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                  title={t.driveSignOut}
                  data-testid="google-drive-signout-btn"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.driveSignOut}</span>
                </button>
              )}
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
              {errorMessage && (
                <div
                  className="rounded-2xl px-4 py-3 text-xs font-medium flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--ink)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <span>{errorMessage}</span>
                  <button
                    type="button"
                    onClick={() => setErrorMessage(null)}
                    className="p-1 rounded-full opacity-75 hover:opacity-100 cursor-pointer"
                    aria-label={t.closeBtn}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {needsAuth ? (
                <div className="py-6 sm:py-8 px-2 text-center space-y-5">
                  <div
                    className="w-16 h-16 rounded-[22px] mx-auto flex items-center justify-center shadow-sm"
                    style={{
                      backgroundColor: 'var(--surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <GoogleDriveIcon className="w-9 h-9" />
                  </div>

                  <div className="space-y-2 max-w-sm mx-auto">
                    <h3
                      className="font-serif text-xl sm:text-2xl font-semibold"
                      style={{ color: 'var(--ink)' }}
                    >
                      {t.driveSignInTitle}
                    </h3>
                    <p
                      className="text-xs sm:text-sm leading-relaxed"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {t.driveSignInDesc}
                    </p>
                  </div>

                  {/* Supported Formats Strip */}
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    {(['MP3', 'FLAC', 'WAV', 'M4A'] as const).map((fmt) => (
                      <span
                        key={fmt}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold tracking-wider tabular-nums"
                        style={{
                          backgroundColor: 'var(--surface-elevated)',
                          color: 'var(--ink-secondary)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        {fmt}
                      </span>
                    ))}
                  </div>

                  {/* Official Google GSI Material Sign-In Button */}
                  <div className="pt-1 flex justify-center">
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.96 }}
                      transition={BOUNCY_SPRING}
                      disabled={isLoggingIn}
                      onClick={() => void handleGoogleSignIn()}
                      data-testid="google-drive-signin-btn"
                      className="gsi-material-button inline-flex items-center justify-center gap-3 min-h-[46px] px-5 py-2.5 rounded-full bg-white text-[#1f1f1f] border border-[#747775]/45 shadow-sm hover:shadow-md transition-shadow font-medium text-sm cursor-pointer disabled:opacity-65"
                      dir="ltr"
                    >
                      <span className="w-5 h-5 flex items-center justify-center shrink-0">
                        {isLoggingIn ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[#4285F4]" />
                        ) : (
                          <svg
                            version="1.1"
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 48 48"
                            className="w-5 h-5 block"
                          >
                            <path
                              fill="#EA4335"
                              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                            />
                            <path
                              fill="#4285F4"
                              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                            />
                            <path
                              fill="#FBBC05"
                              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                            />
                            <path
                              fill="#34A853"
                              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                            />
                            <path fill="none" d="M0 0h48v48H0z" />
                          </svg>
                        )}
                      </span>
                      <span className="font-medium tracking-[0.01em]">
                        {isLoggingIn ? t.driveSigningIn : t.driveSignInBtn}
                      </span>
                    </motion.button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Connected account status + search bar */}
                  <div className="space-y-3">
                    {user && (
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className="truncate"
                          style={{ color: 'var(--ink-secondary)' }}
                        >
                          {t.driveConnectedAs}{' '}
                          <strong style={{ color: 'var(--ink)' }}>
                            {user.email || user.displayName}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            accessToken && void loadFiles(accessToken, searchQuery)
                          }
                          disabled={isLoadingFiles}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer shrink-0 disabled:opacity-50"
                          style={{
                            backgroundColor: 'var(--surface-elevated)',
                            color: 'var(--ink)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${
                              isLoadingFiles ? 'animate-spin' : ''
                            }`}
                          />
                          <span>{t.driveRefresh}</span>
                        </button>
                      </div>
                    )}

                    <div
                      className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl"
                      style={{
                        backgroundColor: 'var(--surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <Search
                        className="w-4 h-4 shrink-0"
                        style={{ color: 'var(--ink-muted)' }}
                      />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t.driveSearchPlaceholder}
                        data-testid="google-drive-search-input"
                        className="w-full bg-transparent text-sm outline-none"
                        style={{ color: 'var(--ink)' }}
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="p-1 rounded-full cursor-pointer"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {files.length > 0 && (
                      <div className="flex items-center justify-between text-xs px-1">
                        <span
                          className="tabular-nums"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          {files.length}{' '}
                          {files.length === 1 ? t.itemSingular : t.itemPlural}
                        </span>
                        <button
                          type="button"
                          onClick={handleSelectAll}
                          className="font-semibold cursor-pointer"
                          style={{ color: 'var(--accent)' }}
                        >
                          {selectedCount === files.length
                            ? t.driveClearSelection
                            : t.driveSelectAll}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Audio Files List */}
                  {isLoadingFiles ? (
                    <div className="py-12 text-center space-y-3">
                      <Loader2
                        className="w-7 h-7 animate-spin mx-auto"
                        style={{ color: 'var(--accent)' }}
                      />
                      <p
                        className="text-sm"
                        style={{ color: 'var(--ink-secondary)' }}
                      >
                        {t.driveLoading}
                      </p>
                    </div>
                  ) : files.length === 0 ? (
                    <div className="py-10 text-center space-y-2.5">
                      <FileAudio
                        className="w-10 h-10 mx-auto"
                        style={{ color: 'var(--ink-muted)' }}
                        strokeWidth={1.6}
                      />
                      <h3
                        className="font-serif text-lg font-semibold"
                        style={{ color: 'var(--ink)' }}
                      >
                        {t.driveEmptyTitle}
                      </h3>
                      <p
                        className="text-xs sm:text-sm max-w-xs mx-auto"
                        style={{ color: 'var(--ink-secondary)' }}
                      >
                        {t.driveEmptyDesc}
                      </p>
                    </div>
                  ) : (
                    <div
                      className="rounded-2xl divide-y overflow-hidden"
                      style={{
                        backgroundColor: 'var(--surface)',
                        border: '1px solid var(--border-subtle)',
                      }}
                      data-testid="google-drive-file-list"
                    >
                      {files.map((file) => {
                        const isSelected = selectedIds.has(file.id);
                        const badge = getDriveAudioFormatBadge(
                          file.name,
                          file.mimeType
                        );
                        return (
                          <div
                            key={file.id}
                            className="flex items-center justify-between gap-3 px-3.5 py-3 transition-colors"
                            style={{
                              borderTopColor: 'var(--border-subtle)',
                              backgroundColor: isSelected
                                ? 'var(--accent-soft)'
                                : 'transparent',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => toggleSelection(file.id)}
                              className="flex items-center gap-3 min-w-0 flex-1 text-start cursor-pointer"
                            >
                              <span
                                className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors"
                                style={{
                                  backgroundColor: isSelected
                                    ? 'var(--accent)'
                                    : 'var(--surface-elevated)',
                                  border: isSelected
                                    ? '1px solid var(--accent)'
                                    : '1px solid var(--border-subtle)',
                                  color: '#ffffff',
                                }}
                              >
                                {isSelected && (
                                  <Check className="w-3.5 h-3.5" strokeWidth={2.6} />
                                )}
                              </span>

                              <div className="min-w-0 flex-1">
                                <p
                                  className="text-sm font-semibold leading-snug text-wrap-full"
                                  style={{ color: 'var(--ink)' }}
                                >
                                  {file.name}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5 text-[11px]">
                                  <span
                                    className="px-1.5 py-0.5 rounded font-semibold tracking-wide"
                                    style={{
                                      backgroundColor: 'var(--surface-elevated)',
                                      color: 'var(--accent)',
                                    }}
                                  >
                                    {badge}
                                  </span>
                                  <span
                                    className="tabular-nums"
                                    style={{ color: 'var(--ink-muted)' }}
                                  >
                                    {formatDriveFileSize(file.size)}
                                  </span>
                                </div>
                              </div>
                            </button>

                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.9 }}
                              transition={BOUNCY_SPRING}
                              onClick={() => handlePlaySingle(file)}
                              aria-label={`${t.drivePlayNow} ${file.name}`}
                              className="w-9 h-9 rounded-full flex items-center justify-center text-white shrink-0 cursor-pointer shadow-xs"
                              style={{ backgroundColor: 'var(--accent)' }}
                            >
                              <Play className="w-4 h-4 fill-current" />
                            </motion.button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Sticky Footer Bar when files are selected */}
            {!needsAuth && selectedCount > 0 && (
              <div
                className="px-5 py-3.5 border-t flex items-center justify-between gap-3 shrink-0"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--surface)',
                }}
              >
                <span
                  className="text-xs font-medium tabular-nums"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {selectedCount}{' '}
                  {selectedCount === 1 ? t.itemSingular : t.itemPlural}
                </span>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  transition={BOUNCY_SPRING}
                  onClick={handlePlaySelected}
                  data-testid="google-drive-play-selected-btn"
                  className="min-h-[42px] px-5 py-2 rounded-full text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer shadow-sm"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>
                    {t.drivePlaySelected} ({selectedCount})
                  </span>
                </motion.button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
