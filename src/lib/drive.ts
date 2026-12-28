/**
 * Google Drive backend for ILMORA semesters.
 *
 * Auth: Google Identity Services token client (browser OAuth), scope
 * drive.file — least privilege: ILMORA can only see/manage files and folders
 * it created itself (or that the user opens with it). It cannot browse the
 * rest of the user's Drive.
 *
 * Requires VITE_GOOGLE_CLIENT_ID (OAuth 2.0 Web client). Without it every
 * function reports "not configured" and the UI shows setup guidance instead
 * of pretending a connection exists. The same Google Cloud OAuth client can
 * also enable the Supabase Google provider (client ID + secret there).
 *
 * Access tokens live in memory only (never localStorage) and expire in
 * about an hour; on a 401 we drop the token and ask the user to reconnect.
 */

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const API = 'https://www.googleapis.com/drive/v3';

export function driveClientId(): string | undefined {
  const id = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
  return id ? id : undefined;
}

export function isDriveConfigured(): boolean {
  return Boolean(driveClientId());
}

interface TokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface TokenClient {
  requestAccessToken: (opts?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: TokenResponse) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => TokenClient;
          revoke: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

let gisPromise: Promise<void> | null = null;
function loadGis(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  gisPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not load Google sign-in. Check your connection and try again.'));
    document.head.appendChild(script);
  });
  return gisPromise;
}

let accessToken: string | null = null;
let tokenExpiresAt = 0;

export function driveConnected(): boolean {
  return Boolean(accessToken) && Date.now() < tokenExpiresAt;
}

/** Opens the Google account picker / consent. Resolves when connected. */
export async function connectDrive(): Promise<void> {
  const clientId = driveClientId();
  if (!clientId) throw new Error('Drive is not configured yet — add a Google OAuth client ID (VITE_GOOGLE_CLIENT_ID).');
  await loadGis();
  const oauth2 = window.google?.accounts.oauth2;
  if (!oauth2) throw new Error('Google sign-in failed to initialise. Reload and try again.');
  await new Promise<void>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (resp) => {
        if (resp.access_token) {
          accessToken = resp.access_token;
          tokenExpiresAt = Date.now() + ((resp.expires_in ?? 3600) - 60) * 1000;
          resolve();
        } else {
          reject(new Error(resp.error_description ?? resp.error ?? 'Google sign-in was cancelled.'));
        }
      },
      error_callback: (err) =>
        reject(new Error(err.message ?? 'Google sign-in popup was closed or blocked. Allow popups and try again.')),
    });
    client.requestAccessToken({ prompt: '' });
  });
}

export function disconnectDrive(): void {
  if (accessToken) window.google?.accounts.oauth2.revoke(accessToken);
  accessToken = null;
  tokenExpiresAt = 0;
}

export class DriveAuthError extends Error {}

async function driveFetch(path: string, init: RequestInit = {}): Promise<unknown> {
  if (!driveConnected()) throw new DriveAuthError('Drive session expired. Reconnect Drive to continue.');
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json', ...init.headers },
  });
  if (res.status === 401) {
    accessToken = null;
    tokenExpiresAt = 0;
    throw new DriveAuthError('Drive session expired. Reconnect Drive to continue.');
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new Error(body?.error?.message ?? `Drive request failed (${res.status}).`);
  }
  return res.status === 204 ? null : res.json();
}

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
  size?: string;
}

const FILE_FIELDS = 'id,name,mimeType,modifiedTime,webViewLink,size';

export async function createFolder(name: string, parentId?: string): Promise<DriveFile> {
  const body: Record<string, unknown> = { name, mimeType: FOLDER_MIME };
  if (parentId) body.parents = [parentId];
  return (await driveFetch(`/files?fields=${FILE_FIELDS}`, {
    method: 'POST',
    body: JSON.stringify(body),
  })) as DriveFile;
}

/** Lists children of a folder (files + subfolders), newest first. */
export async function listChildren(folderId: string): Promise<DriveFile[]> {
  const q = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
  const data = (await driveFetch(
    `/files?q=${q}&fields=files(${FILE_FIELDS})&orderBy=modifiedTime desc&pageSize=200`,
  )) as { files?: DriveFile[] };
  return data.files ?? [];
}

export function isFolder(file: DriveFile): boolean {
  return file.mimeType === FOLDER_MIME;
}

export function folderLink(folderId: string): string {
  return `https://drive.google.com/drive/folders/${folderId}`;
}

/** Boilerplate subfolders inside every subject folder (mirrors Third Sem Resources). */
export const SUBJECT_SUBFOLDERS = [
  '00-Overall-Resources',
  'Unit 1',
  'Unit 2',
  'Unit 3',
  'Unit 4',
  'Unit 5',
] as const;

export interface DriveSubjectFolders {
  subjectId: string;
  subjectName: string;
  folderId: string;
  subfolders: Record<string, string>;
  /** Last known recursive-ish file count (subject folder + subfolders). */
  fileCount?: number;
  countedAt?: string;
}

export interface DriveSemesterRecord {
  semesterId: string;
  semesterName: string;
  folderId: string;
  createdAt: string;
  subjects: DriveSubjectFolders[];
}

/** ilmora.drive.v1 — folder IDs per semester/subject (synced via Supabase). */
export const DRIVE_STORAGE_KEY = 'ilmora.drive.v1';

export function loadDriveRecords(): DriveSemesterRecord[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(DRIVE_STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? (parsed as DriveSemesterRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveDriveRecords(records: DriveSemesterRecord[]): void {
  window.localStorage.setItem(DRIVE_STORAGE_KEY, JSON.stringify(records));
}

/**
 * Creates the full boilerplate tree for a semester:
 *   <Semester name>/
 *     <Subject>/00-Overall-Resources, Unit 1 … Unit 5
 * Reports progress so the UI can show what is being created.
 */
export async function createSemesterStructure(
  semesterName: string,
  subjects: Array<{ id: string; name: string }>,
  onProgress?: (message: string) => void,
): Promise<Omit<DriveSemesterRecord, 'semesterId'>> {
  onProgress?.(`Creating folder “${semesterName}”…`);
  const root = await createFolder(semesterName);
  const subjectRecords: DriveSubjectFolders[] = [];
  for (const subject of subjects) {
    onProgress?.(`Creating ${subject.name}…`);
    const subjectFolder = await createFolder(subject.name, root.id);
    const subfolders: Record<string, string> = {};
    for (const sub of SUBJECT_SUBFOLDERS) {
      const created = await createFolder(sub, subjectFolder.id);
      subfolders[sub] = created.id;
    }
    subjectRecords.push({
      subjectId: subject.id,
      subjectName: subject.name,
      folderId: subjectFolder.id,
      subfolders,
      fileCount: 0,
      countedAt: new Date().toISOString(),
    });
  }
  return {
    semesterName,
    folderId: root.id,
    createdAt: new Date().toISOString(),
    subjects: subjectRecords,
  };
}

/** Counts files in a subject folder and its boilerplate subfolders. */
export async function countSubjectFiles(record: DriveSubjectFolders): Promise<number> {
  const folderIds = [record.folderId, ...Object.values(record.subfolders)];
  let total = 0;
  for (const id of folderIds) {
    const children = await listChildren(id);
    total += children.filter((f) => !isFolder(f)).length;
  }
  return total;
}
