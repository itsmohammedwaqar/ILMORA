import { useMemo, useState } from 'react';
import { ExternalLink, Folder, FolderPlus, HardDrive, RefreshCw, Unplug } from 'lucide-react';
import { AppShell } from '@/components/layout';
import { Badge, Button, Card, EmptyState, PageHeader } from '@/components/ui';
import type { Semester } from '@/features/semesters/types/semester';
import type { Subject } from '@/features/subjects/types/subject';
import { readCollection } from '@/features/intelligence/services/intelligenceStorage';
import {
  SUBJECT_SUBFOLDERS,
  connectDrive,
  countSubjectFiles,
  createSemesterStructure,
  disconnectDrive,
  driveConnected,
  folderLink,
  isDriveConfigured,
  isFolder,
  listChildren,
  loadDriveRecords,
  saveDriveRecords,
  type DriveFile,
  type DriveSemesterRecord,
} from '@/lib/drive';

export function DrivePage() {
  const semesters = readCollection<Semester>('ilmora.semesters.v1');
  const subjects = readCollection<Subject>('ilmora.subjects.v1');
  const [semesterId, setSemesterId] = useState(
    semesters.find((s) => s.status === 'active')?.id ?? semesters[0]?.id ?? '',
  );
  const [records, setRecords] = useState<DriveSemesterRecord[]>(loadDriveRecords);
  const [connected, setConnected] = useState(driveConnected());
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [openSubject, setOpenSubject] = useState<string>('');
  const [files, setFiles] = useState<Record<string, DriveFile[]>>({});

  const semester = semesters.find((s) => s.id === semesterId);
  const semSubjects = useMemo(
    () => subjects.filter((s) => s.semesterId === semesterId),
    [subjects, semesterId],
  );
  const record = records.find((r) => r.semesterId === semesterId);
  const configured = isDriveConfigured();

  function persist(next: DriveSemesterRecord[]) {
    setRecords(next);
    saveDriveRecords(next);
  }

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(label);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong with Drive.');
      setConnected(driveConnected());
    } finally {
      setBusy('');
    }
  }

  const handleConnect = () =>
    run('connect', async () => {
      await connectDrive();
      setConnected(true);
    });

  const handleCreate = () =>
    run('create', async () => {
      if (!semester) return;
      const created = await createSemesterStructure(
        `${semester.name} Resources`,
        semSubjects.map((s) => ({ id: s.id, name: s.name })),
        (msg) => setBusy(msg),
      );
      persist([...records.filter((r) => r.semesterId !== semesterId), { ...created, semesterId }]);
    });

  const handleRefreshCounts = () =>
    run('refresh', async () => {
      if (!record) return;
      const updatedSubjects: DriveSemesterRecord['subjects'] = [];
      for (const subject of record.subjects) {
        const fileCount = await countSubjectFiles(subject);
        updatedSubjects.push({ ...subject, fileCount, countedAt: new Date().toISOString() });
      }
      persist(
        records.map((r) => (r.semesterId === semesterId ? { ...r, subjects: updatedSubjects } : r)),
      );
    });

  const handleListFiles = (subjectFolderId: string, subfolderIds: string[]) =>
    run('list', async () => {
      const all: DriveFile[] = [];
      for (const id of [subjectFolderId, ...subfolderIds]) {
        all.push(...(await listChildren(id)).filter((f) => !isFolder(f)));
      }
      all.sort((a, b) => (b.modifiedTime ?? '').localeCompare(a.modifiedTime ?? ''));
      setFiles((prev) => ({ ...prev, [subjectFolderId]: all }));
      setOpenSubject(subjectFolderId);
    });

  return (
    <AppShell mainClassName="flex-1 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-page space-y-8">
        <PageHeader
          title="Google Drive"
          description="Each semester gets its own Drive folder with the same boilerplate as Third Sem Resources — a folder per subject, each with 00-Overall-Resources and Unit 1–5. Add files in Drive itself; track and open them from here."
        />

        {!configured && (
          <Card className="border-warning/50 bg-warning-surface/60">
            <h2 className="font-semibold text-ink">Drive not configured yet</h2>
            <p className="mt-1 text-sm text-muted">
              ILMORA needs a Google OAuth client ID before it can connect to your Drive. Create one
              in Google Cloud Console (enable the Drive API, create an OAuth 2.0 Web client with
              authorised origins <code>https://ilmora-iota.vercel.app</code> and{' '}
              <code>http://localhost:5173</code>), then set{' '}
              <code>VITE_GOOGLE_CLIENT_ID</code> in Vercel and redeploy. Full steps are in the
              README. The same client can enable Google sign-in in Supabase. Nothing is connected
              until then — the structure preview below shows exactly what will be created.
            </p>
          </Card>
        )}

        {semesters.length === 0 ? (
          <EmptyState
            icon={<HardDrive className="size-5" />}
            heading="No semester yet"
            description="Create a semester and its subjects in Academics first, then come back to build its Drive folder structure."
          />
        ) : (
          <>
            <Card>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <label className="text-sm text-muted">
                  Semester
                  <select
                    className="ml-2 h-control rounded-control border border-line-strong bg-surface px-3 text-sm text-ink"
                    onChange={(e) => setSemesterId(e.target.value)}
                    value={semesterId}
                  >
                    {semesters.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex flex-wrap gap-2">
                  {connected ? (
                    <Button
                      onClick={() => {
                        disconnectDrive();
                        setConnected(false);
                      }}
                      variant="outline"
                    >
                      <Unplug aria-hidden className="size-4" /> Disconnect
                    </Button>
                  ) : (
                    <Button disabled={!configured || Boolean(busy)} onClick={handleConnect}>
                      <HardDrive aria-hidden className="size-4" /> Connect Drive
                    </Button>
                  )}
                  {!record && (
                    <Button
                      disabled={!configured || !connected || Boolean(busy) || semSubjects.length === 0}
                      onClick={handleCreate}
                      variant="secondary"
                    >
                      <FolderPlus aria-hidden className="size-4" /> Create folder structure
                    </Button>
                  )}
                  {record && (
                    <Button
                      disabled={!connected || Boolean(busy)}
                      onClick={handleRefreshCounts}
                      variant="secondary"
                    >
                      <RefreshCw aria-hidden className="size-4" /> Refresh counts
                    </Button>
                  )}
                </div>
              </div>
              <p className="mt-3 text-sm text-muted">
                {connected
                  ? 'Connected to Google Drive (least-privilege access: ILMORA only sees folders it created).'
                  : 'Not connected. Connect with the same Google account you use for ILMORA.'}
              </p>
              {busy && <p className="mt-2 text-sm text-accent">{busy === 'connect' ? 'Waiting for Google sign-in…' : busy}</p>}
              {error && <p className="mt-2 text-sm text-danger">{error}</p>}
            </Card>

            {!record && semester && (
              <Card>
                <h2 className="text-lg font-semibold text-ink">Structure preview</h2>
                <p className="mt-1 text-sm text-muted">
                  This is exactly what “Create folder structure” will make in your Drive.
                </p>
                {semSubjects.length === 0 ? (
                  <p className="mt-4 text-sm text-muted">
                    No subjects in this semester yet — add subjects first so each gets its folder.
                  </p>
                ) : (
                  <ul className="mt-4 space-y-1 font-mono text-sm text-ink">
                    <li className="flex items-center gap-2 font-semibold">
                      <Folder aria-hidden className="size-4 text-accent" /> {semester.name} Resources/
                    </li>
                    {semSubjects.map((subject) => (
                      <li key={subject.id}>
                        <span className="ml-6 flex items-center gap-2">
                          <Folder aria-hidden className="size-4 text-accent" /> {subject.name}/
                        </span>
                        <span className="ml-12 block text-muted">
                          {SUBJECT_SUBFOLDERS.join(' · ')}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            )}

            {record && (
              <Card>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold text-ink">{record.semesterName}</h2>
                  <a
                    className="inline-flex items-center gap-1 text-sm font-medium text-accent underline"
                    href={folderLink(record.folderId)}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Open in Drive <ExternalLink aria-hidden className="size-4" />
                  </a>
                </div>
                <p className="mt-1 text-sm text-muted">
                  Created {new Date(record.createdAt).toLocaleDateString()}. Add resources directly
                  in Drive; counts and file lists here track what is inside.
                </p>
                <ul className="mt-5 space-y-3">
                  {record.subjects.map((subject) => (
                    <li className="rounded-control border border-line p-4" key={subject.subjectId}>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="flex items-center gap-2 font-medium text-ink">
                          <Folder aria-hidden className="size-4 text-accent" /> {subject.subjectName}
                          <Badge variant={subject.fileCount ? 'information' : 'neutral'}>
                            {subject.fileCount ?? 0} files
                          </Badge>
                        </span>
                        <span className="flex flex-wrap gap-2">
                          <Button
                            disabled={!connected || Boolean(busy)}
                            onClick={() =>
                              handleListFiles(subject.folderId, Object.values(subject.subfolders))
                            }
                            variant="outline"
                          >
                            List files
                          </Button>
                          <a
                            className="inline-flex min-h-control items-center gap-1 rounded-control border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted"
                            href={folderLink(subject.folderId)}
                            rel="noreferrer"
                            target="_blank"
                          >
                            Open <ExternalLink aria-hidden className="size-4" />
                          </a>
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {Object.entries(subject.subfolders).map(([name, id]) => (
                          <a
                            className="rounded-badge bg-surface-muted px-2.5 py-1 text-xs text-muted hover:text-accent"
                            href={folderLink(id)}
                            key={id}
                            rel="noreferrer"
                            target="_blank"
                          >
                            {name}
                          </a>
                        ))}
                      </div>
                      {openSubject === subject.folderId && files[subject.folderId] && (
                        <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
                          {files[subject.folderId].length === 0 && (
                            <li className="text-sm text-muted">No files yet in this subject folder.</li>
                          )}
                          {files[subject.folderId].map((file) => (
                            <li className="flex items-center justify-between gap-3 text-sm" key={file.id}>
                              <a
                                className="min-w-0 truncate text-accent underline"
                                href={file.webViewLink ?? folderLink(subject.folderId)}
                                rel="noreferrer"
                                target="_blank"
                              >
                                {file.name}
                              </a>
                              <span className="shrink-0 text-xs text-muted">
                                {file.modifiedTime
                                  ? new Date(file.modifiedTime).toLocaleDateString()
                                  : ''}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
