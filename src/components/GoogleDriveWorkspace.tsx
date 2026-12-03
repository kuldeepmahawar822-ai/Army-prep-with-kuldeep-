import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Cloud,
  ExternalLink,
  FilePlus2,
  FolderOpen,
  HardDrive,
  LogOut,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiRequest } from '../api';
import {
  deleteDriveResourceFromFirestore,
  deleteStudyNoteFromFirestore,
  firebaseSignOut,
  FirestoreDriveResource,
  FirestoreStudyNote,
  getDriveAccessToken,
  googleDriveSignIn,
  initFirebaseAuth,
  saveDriveResourceToFirestore,
  saveStudyNoteToFirestore,
  subscribeDriveResources,
  subscribeStudyNotes,
} from '../lib/firebase';
import { deleteDriveFile, DriveFileItem, listDriveFiles, uploadFileToDrive } from '../lib/googleDrive';
import { Course, Language } from '../types';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GoogleDriveWorkspaceProps {
  lang?: Language;
  isAdminMode?: boolean;
  courses?: Course[];
  onAppContentImported?: () => void;
}

type PendingDelete =
  | { kind: 'drive_file'; file: DriveFileItem }
  | { kind: 'vault_item'; item: FirestoreDriveResource }
  | { kind: 'note_item'; note: FirestoreStudyNote };

export const GoogleDriveWorkspace: React.FC<GoogleDriveWorkspaceProps> = ({
  lang = 'en',
  isAdminMode = false,
  courses = [],
  onAppContentImported,
}) => {
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() => getDriveAccessToken());
  const [needsAuth, setNeedsAuth] = useState<boolean>(() => !getDriveAccessToken());
  const [signingIn, setSigningIn] = useState(false);

  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [driveLoading, setDriveLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [vaultItems, setVaultItems] = useState<FirestoreDriveResource[]>([]);
  const [notes, setNotes] = useState<FirestoreStudyNote[]>([]);

  const [uploadName, setUploadName] = useState('');
  const [uploadContent, setUploadContent] = useState('');
  const [uploadCategory, setUploadCategory] =
    useState<FirestoreDriveResource['category']>('Notes');
  const [uploading, setUploading] = useState(false);

  const [importCourseId, setImportCourseId] = useState<string>(courses[0]?.id || '');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);

  useEffect(() => {
    const unsub = initFirebaseAuth(
      (user, token) => {
        setFbUser(user);
        setAccessToken(token);
        setNeedsAuth(false);
      },
      (user) => {
        setFbUser(user);
        setAccessToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!fbUser || !accessToken) {
      setVaultItems([]);
      setNotes([]);
      return;
    }
    const unsubVault = subscribeDriveResources(
      fbUser.uid,
      (items) => setVaultItems(items),
      (err) => setErrorMessage(err.message)
    );
    const unsubNotes = subscribeStudyNotes(
      fbUser.uid,
      (items) => setNotes(items),
      (err) => setErrorMessage(err.message)
    );
    return () => {
      unsubVault();
      unsubNotes();
    };
  }, [fbUser, accessToken]);

  const loadDriveFiles = async (tokenOverride?: string, queryText?: string) => {
    const tok = tokenOverride || accessToken;
    if (!tok) {
      setNeedsAuth(true);
      return;
    }
    setDriveLoading(true);
    setErrorMessage(null);
    try {
      const files = await listDriveFiles(tok, queryText ?? searchQuery);
      setDriveFiles(files);
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not load Google Drive files');
      if (String(err.message || '').toLowerCase().includes('401')) {
        setNeedsAuth(true);
      }
    } finally {
      setDriveLoading(false);
    }
  };

  useEffect(() => {
    if (accessToken) {
      loadDriveFiles(accessToken, '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setErrorMessage(null);
    try {
      const { user, accessToken: tok } = await googleDriveSignIn();
      setFbUser(user);
      setAccessToken(tok);
      setNeedsAuth(false);
      setStatusMessage(`Connected Google Drive for ${user.email || user.displayName}`);
      await loadDriveFiles(tok, '');
    } catch (err: any) {
      setErrorMessage(err.message || 'Google sign-in failed');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOutGoogle = async () => {
    await firebaseSignOut();
    setFbUser(null);
    setAccessToken(null);
    setDriveFiles([]);
    setVaultItems([]);
    setNotes([]);
    setNeedsAuth(true);
    setStatusMessage('Disconnected Google Drive session.');
  };

  const handleUploadNoteAndSync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !fbUser) {
      setNeedsAuth(true);
      return;
    }
    setUploading(true);
    setErrorMessage(null);
    try {
      const cleanTitle = uploadName.trim() || `ArmyPrep_Note_${Date.now()}`;
      const fileName = cleanTitle.endsWith('.txt') ? cleanTitle : `${cleanTitle}.txt`;
      const created = await uploadFileToDrive(accessToken, fileName, uploadContent, 'text/plain');
      await saveDriveResourceToFirestore(fbUser.uid, {
        driveFileId: created.id,
        name: created.name,
        mimeType: created.mimeType,
        webViewLink: created.webViewLink,
        category: uploadCategory,
      });
      await saveStudyNoteToFirestore(fbUser.uid, {
        title: cleanTitle,
        content: uploadContent,
        driveFileId: created.id,
      });
      setUploadName('');
      setUploadContent('');
      setStatusMessage(`Uploaded "${created.name}" to Google Drive and synced to Cloud Vault.`);
      await loadDriveFiles();
    } catch (err: any) {
      setErrorMessage(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveExistingToVault = async (file: DriveFileItem) => {
    if (!fbUser) return;
    try {
      await saveDriveResourceToFirestore(fbUser.uid, {
        driveFileId: file.id,
        name: file.name,
        mimeType: file.mimeType,
        webViewLink: file.webViewLink,
        category: file.mimeType.includes('video') ? 'Video' : 'Notes',
      });
      setStatusMessage(`Saved "${file.name}" to Firestore Cloud Vault.`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save to Cloud Vault');
    }
  };

  const handleImportToStudyMaterial = async (file: DriveFileItem) => {
    try {
      const link = file.webViewLink || `https://drive.google.com/file/d/${file.id}/view`;
      await apiRequest('/api/materials', {
        method: 'POST',
        body: JSON.stringify({
          subject: 'Google Drive Resource',
          chapter: 'Drive Library',
          title: file.name.slice(0, 120),
          summary: `Imported from Google Drive (${file.mimeType})`,
          content: `Google Drive File: ${file.name}\nOpen Link: ${link}`,
          isFree: true,
        }),
      });
      setStatusMessage(`Imported "${file.name}" into Study Library.`);
      onAppContentImported?.();
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not import to Study Library');
    }
  };

  const handleImportToCourseLesson = async (file: DriveFileItem) => {
    const cid = importCourseId || courses[0]?.id;
    if (!cid) return;
    try {
      const link = file.webViewLink || `https://drive.google.com/file/d/${file.id}/view`;
      await apiRequest(`/api/courses/${cid}/lessons`, {
        method: 'POST',
        body: JSON.stringify({
          chapterName: 'Google Drive Lecture',
          title: file.name.slice(0, 120),
          durationMinutes: 30,
          videoProvider: 'recorded',
          videoUrl: link,
          notesSummary: `Imported from Google Drive (${link})`,
          isFreePreview: false,
        }),
      });
      setStatusMessage(`Added "${file.name}" as a lecture in selected course.`);
      onAppContentImported?.();
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not add lecture to course');
    }
  };

  const executeConfirmedDelete = async () => {
    if (!pendingDelete) return;
    setErrorMessage(null);
    try {
      if (pendingDelete.kind === 'drive_file') {
        if (!accessToken) {
          setNeedsAuth(true);
          return;
        }
        await deleteDriveFile(accessToken, pendingDelete.file.id);
        setStatusMessage(`Deleted "${pendingDelete.file.name}" from Google Drive.`);
        await loadDriveFiles();
      } else if (pendingDelete.kind === 'vault_item') {
        await deleteDriveResourceFromFirestore(pendingDelete.item.id);
        setStatusMessage(`Removed "${pendingDelete.item.name}" from Cloud Vault.`);
      } else if (pendingDelete.kind === 'note_item') {
        await deleteStudyNoteFromFirestore(pendingDelete.note.id);
        setStatusMessage(`Deleted synced note "${pendingDelete.note.title}".`);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Delete failed');
    } finally {
      setPendingDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#141B29]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-[#4B5320]/10 p-2.5 text-[#4B5320] dark:bg-[#FF9933]/15 dark:text-[#FF9933]">
              <HardDrive className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {lang === 'hi'
                  ? 'Google Drive एवं Firebase क्लाउड सिंक'
                  : 'Google Drive & Firebase Cloud Vault'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {needsAuth
                  ? 'Connect your Google account to browse Drive study PDFs, upload notes/backups, and sync files in Firebase.'
                  : `Connected as ${fbUser?.email || fbUser?.displayName || 'Google User'}`}
              </p>
            </div>
          </div>

          {needsAuth ? (
            <GoogleSignInButton
              onClick={handleGoogleLogin}
              disabled={signingIn}
              label={signingIn ? 'Connecting...' : 'Sign in with Google'}
            />
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => loadDriveFiles()}
                disabled={driveLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${driveLoading ? 'animate-spin' : ''}`} />
                <span>Refresh Drive</span>
              </button>
              <button
                type="button"
                onClick={handleSignOutGoogle}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900/50 dark:text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Disconnect</span>
              </button>
            </div>
          )}
        </div>

        {statusMessage && (
          <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
            {statusMessage}
          </div>
        )}
        {errorMessage && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            {errorMessage}
          </div>
        )}
      </div>

      {!needsAuth && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Drive Browser */}
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-[#141B29]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <FolderOpen className="h-4 w-4 text-[#4B5320] dark:text-[#FF9933]" />
                <span>Your Google Drive Files</span>
              </h4>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  loadDriveFiles();
                }}
                className="flex items-center gap-2"
              >
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Drive files..."
                    className="rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-[#4B5320] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#4B5320] px-3 py-1.5 text-xs font-semibold text-white dark:bg-[#FF9933] dark:text-[#0A1D37]"
                >
                  Search
                </button>
              </form>
            </div>

            {isAdminMode && courses.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-[#F6F7F4] p-2.5 text-xs dark:border-slate-800 dark:bg-[#0B111C]">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  Import lectures into batch:
                </span>
                <select
                  value={importCourseId || courses[0]?.id || ''}
                  onChange={(e) => setImportCourseId(e.target.value)}
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {driveLoading ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  Loading Google Drive files...
                </div>
              ) : driveFiles.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-slate-800">
                  No matching files found in your Google Drive.
                </div>
              ) : (
                driveFiles.map((file) => (
                  <div
                    key={file.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 dark:border-slate-800"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {file.name}
                      </div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {file.mimeType}
                        {file.modifiedTime ? ` · ${new Date(file.modifiedTime).toLocaleDateString()}` : ''}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {file.webViewLink && (
                        <a
                          href={file.webViewLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>Open</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleSaveExistingToVault(file)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                      >
                        <Cloud className="h-3 w-3" />
                        <span>Sync</span>
                      </button>
                      {isAdminMode && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleImportToStudyMaterial(file)}
                            className="inline-flex items-center gap-1 rounded-md bg-[#0A1D37] px-2 py-1 text-[11px] font-medium text-white dark:bg-slate-700"
                          >
                            <FilePlus2 className="h-3 w-3" />
                            <span>+ Notes</span>
                          </button>
                          {courses.length > 0 && (
                            <button
                              type="button"
                              onClick={() => handleImportToCourseLesson(file)}
                              className="inline-flex items-center gap-1 rounded-md bg-[#4B5320] px-2 py-1 text-[11px] font-medium text-white dark:bg-[#FF9933] dark:text-[#0A1D37]"
                            >
                              <span>+ Course</span>
                            </button>
                          )}
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setPendingDelete({ kind: 'drive_file', file })}
                        className="rounded-md p-1 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                        aria-label={`Delete ${file.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Upload to Drive + Firestore Cloud Vault */}
          <div className="space-y-5 lg:col-span-5">
            <form
              onSubmit={handleUploadNoteAndSync}
              className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#141B29]"
            >
              <h4 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <Upload className="h-4 w-4 text-[#4B5320] dark:text-[#FF9933]" />
                <span>Save Note to Drive & Cloud</span>
              </h4>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  required
                  value={uploadName}
                  onChange={(e) => setUploadName(e.target.value)}
                  placeholder="Note / File Title"
                  className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <select
                  value={uploadCategory}
                  onChange={(e) =>
                    setUploadCategory(e.target.value as FirestoreDriveResource['category'])
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="Notes">Notes</option>
                  <option value="Mock Paper">Mock Paper</option>
                  <option value="PYQ">PYQ</option>
                  <option value="Video">Video</option>
                  <option value="Backup">Backup</option>
                </select>
              </div>
              <textarea
                required
                rows={3}
                value={uploadContent}
                onChange={(e) => setUploadContent(e.target.value)}
                placeholder="Write revision points, formula sheet, or study notes to upload to Google Drive..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={uploading}
                className="w-full rounded-lg bg-[#4B5320] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3A4118] disabled:opacity-50 dark:bg-[#FF9933] dark:text-[#0A1D37]"
              >
                {uploading ? 'Uploading...' : 'Upload to Google Drive & Sync'}
              </button>
            </form>

            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#141B29]">
              <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Cloud className="h-4 w-4 text-[#4B5320] dark:text-[#FF9933]" />
                <span>Synced Cloud Vault ({vaultItems.length})</span>
              </h4>
              <div className="mt-3 space-y-2 max-h-48 overflow-y-auto">
                {vaultItems.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Sync any Google Drive file to keep quick access across sessions.
                  </p>
                ) : (
                  vaultItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold text-slate-800 dark:text-slate-100">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-slate-500">{item.category}</div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {item.webViewLink && (
                          <a
                            href={item.webViewLink}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#4B5320] hover:underline dark:text-[#FF9933]"
                          >
                            Open
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setPendingDelete({ kind: 'vault_item', item })}
                          className="p-1 text-red-500 hover:text-red-700"
                          aria-label="Remove from vault"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {notes.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Cloud Study Notes ({notes.length})
                  </div>
                  <div className="mt-2 space-y-1.5 max-h-36 overflow-y-auto">
                    {notes.map((n) => (
                      <div
                        key={n.id}
                        className="flex items-center justify-between gap-2 rounded-md bg-[#F6F7F4] px-2.5 py-1.5 text-xs dark:bg-[#0B111C]"
                      >
                        <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                          {n.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPendingDelete({ kind: 'note_item', note: n })}
                          className="text-red-500 hover:text-red-700"
                          aria-label="Delete note"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mandatory User Confirmation Dialog for Destructive Operations */}
      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#141B29]">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Confirm Permanent Delete
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {pendingDelete.kind === 'drive_file' &&
                `Are you sure you want to permanently delete "${pendingDelete.file.name}" from your Google Drive?`}
              {pendingDelete.kind === 'vault_item' &&
                `Remove "${pendingDelete.item.name}" from your Firebase Cloud Vault?`}
              {pendingDelete.kind === 'note_item' &&
                `Delete synced cloud note "${pendingDelete.note.title}" from Firebase?`}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeConfirmedDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
