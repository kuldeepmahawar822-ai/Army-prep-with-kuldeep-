import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const SCOPES = [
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
] as const;

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}

let isSigningIn = false;
let cachedAccessToken: string | null = null;

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const initFirebaseAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: (user: User | null) => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.(user);
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.(null);
    }
  });
};

export const googleDriveSignIn = async (): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to get Google Drive access token from sign-in');
    }
    cachedAccessToken = credential.accessToken;
    await syncUserProfileToFirestore(result.user);
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getDriveAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const firebaseSignOut = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `id_${Date.now()}`;
}

export async function syncUserProfileToFirestore(user: User) {
  const uid = sanitizeId(user.uid);
  const displayName = (user.displayName || 'Cadet User').trim().slice(0, 100) || 'Cadet User';
  const email = (user.email || '').trim().slice(0, 180);

  const publicRef = doc(db, 'users', uid);
  try {
    const existing = await getDoc(publicRef);
    if (existing.exists()) {
      await updateDoc(publicRef, {
        displayName,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(publicRef, {
        uid,
        displayName,
        role: 'student',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }

  if (email.length >= 3) {
    const privateRef = doc(db, 'users', uid, 'private', 'info');
    try {
      const existingPriv = await getDoc(privateRef);
      if (existingPriv.exists()) {
        await updateDoc(privateRef, {
          email,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(privateRef, {
          uid,
          email,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/private/info`);
    }
  }
}

export interface FirestoreDriveResource {
  id: string;
  uid: string;
  driveFileId: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
  category: 'Notes' | 'Mock Paper' | 'PYQ' | 'Video' | 'Backup';
}

export function subscribeDriveResources(
  uid: string,
  onData: (items: FirestoreDriveResource[]) => void,
  onError?: (err: Error) => void
) {
  const safeUid = sanitizeId(uid);
  const q = query(collection(db, 'drive_resources'), where('uid', '==', safeUid));
  return onSnapshot(
    q,
    (snap) => {
      const items: FirestoreDriveResource[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          uid: String(data.uid || safeUid),
          driveFileId: String(data.driveFileId || ''),
          name: String(data.name || ''),
          mimeType: String(data.mimeType || ''),
          webViewLink: data.webViewLink ? String(data.webViewLink) : undefined,
          category: (data.category as FirestoreDriveResource['category']) || 'Notes',
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'drive_resources');
      } catch (wrapped: any) {
        onError?.(wrapped);
      }
    }
  );
}

export async function saveDriveResourceToFirestore(
  uid: string,
  item: {
    driveFileId: string;
    name: string;
    mimeType: string;
    webViewLink?: string;
    category: 'Notes' | 'Mock Paper' | 'PYQ' | 'Video' | 'Backup';
  }
) {
  const safeUid = sanitizeId(uid);
  const safeDriveId = sanitizeId(item.driveFileId);
  const docId = sanitizeId(`${safeUid}_${safeDriveId}`);
  const path = `drive_resources/${docId}`;
  try {
    const ref = doc(db, 'drive_resources', docId);
    const existing = await getDoc(ref);
    const payload: Record<string, any> = {
      uid: safeUid,
      driveFileId: safeDriveId,
      name: item.name.trim().slice(0, 200) || 'Drive File',
      mimeType: item.mimeType.trim().slice(0, 120) || 'application/octet-stream',
      category: item.category,
      updatedAt: serverTimestamp(),
    };
    if (item.webViewLink) {
      payload.webViewLink = item.webViewLink.trim().slice(0, 500);
    }
    if (existing.exists()) {
      await updateDoc(ref, {
        name: payload.name,
        category: payload.category,
        ...(payload.webViewLink ? { webViewLink: payload.webViewLink } : {}),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteDriveResourceFromFirestore(resourceId: string) {
  const safeId = sanitizeId(resourceId);
  try {
    await deleteDoc(doc(db, 'drive_resources', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `drive_resources/${safeId}`);
  }
}

export interface FirestoreStudyNote {
  id: string;
  uid: string;
  title: string;
  content: string;
  driveFileId?: string;
}

export function subscribeStudyNotes(
  uid: string,
  onData: (items: FirestoreStudyNote[]) => void,
  onError?: (err: Error) => void
) {
  const safeUid = sanitizeId(uid);
  const q = query(collection(db, 'study_notes'), where('uid', '==', safeUid));
  return onSnapshot(
    q,
    (snap) => {
      const items: FirestoreStudyNote[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          uid: String(data.uid || safeUid),
          title: String(data.title || ''),
          content: String(data.content || ''),
          driveFileId: data.driveFileId ? String(data.driveFileId) : undefined,
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'study_notes');
      } catch (wrapped: any) {
        onError?.(wrapped);
      }
    }
  );
}

export async function saveStudyNoteToFirestore(
  uid: string,
  note: { title: string; content: string; driveFileId?: string }
) {
  const safeUid = sanitizeId(uid);
  const noteId = sanitizeId(`note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `study_notes/${noteId}`;
  try {
    await setDoc(doc(db, 'study_notes', noteId), {
      uid: safeUid,
      title: note.title.trim().slice(0, 140) || 'Untitled Note',
      content: note.content.trim().slice(0, 4000) || '-',
      ...(note.driveFileId ? { driveFileId: sanitizeId(note.driveFileId) } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteStudyNoteFromFirestore(noteId: string) {
  const safeId = sanitizeId(noteId);
  try {
    await deleteDoc(doc(db, 'study_notes', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `study_notes/${safeId}`);
  }
}
