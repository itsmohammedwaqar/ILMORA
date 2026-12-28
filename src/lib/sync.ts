import { supabase } from '@/lib/supabase';

/**
 * ILMORA cloud sync v1.
 *
 * Every localStorage data key below mirrors to one row in public.user_data
 * (user_id, key, value jsonb, updated_at). Conflict rule: last-write-wins
 * per key, comparing the row's updated_at with the local write timestamp
 * kept in ilmora.syncMeta.v1. On first sign-in, if the cloud is empty the
 * existing local data is pushed up (migration); if both sides have data and
 * no local timestamp exists, the cloud copy wins.
 * Resource file blobs stay in IndexedDB in v1; the private 'resources'
 * storage bucket is provisioned for the next phase.
 */
export const SYNC_KEYS = [
  'ilmora.semesters.v1',
  'ilmora.courseTypes.v1',
  'ilmora.subjects.v1',
  'ilmora.subjectComponents.v1',
  'ilmora.syllabusUnits.v1',
  'ilmora.syllabusTopics.v1',
  'ilmora.academicTasks.v1',
  'ilmora.academicAssessments.v1',
  'ilmora.academicResources.v1',
  'ilmora.gradingProfiles.v1',
  'ilmora.targets.v1',
  'ilmora.events.v1',
  'ilmora.matters.v1',
  'ilmora.drive.v1',
  'ilmora.journal.v1',
  'ilmora.roadmap.v1',
] as const;

const META_KEY = 'ilmora.syncMeta.v1';
const SYNC_SET = new Set<string>(SYNC_KEYS);

type Meta = Record<string, string>;

function readMeta(): Meta {
  try {
    return JSON.parse(window.localStorage.getItem(META_KEY) ?? '{}') as Meta;
  } catch {
    return {};
  }
}

function writeMeta(meta: Meta) {
  try {
    rawSet(META_KEY, JSON.stringify(meta));
  } catch {
    /* storage unavailable */
  }
}

const rawSet = window.localStorage.setItem.bind(window.localStorage);
const rawRemove = window.localStorage.removeItem.bind(window.localStorage);

let userId: string | null = null;
let pushTimer: number | undefined;
const dirty = new Set<string>();
let applyingRemote = false;

async function pushDirty() {
  if (!supabase || !userId || dirty.size === 0) return;
  const keys = [...dirty];
  dirty.clear();
  const meta = readMeta();
  const rows = keys
    .map((key) => {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return null;
      try {
        return {
          user_id: userId as string,
          key,
          value: JSON.parse(raw) as unknown,
          updated_at: meta[key] ?? new Date().toISOString(),
        };
      } catch {
        return null;
      }
    })
    .filter((row) => row !== null);
  if (rows.length > 0) {
    await supabase.from('user_data').upsert(rows, { onConflict: 'user_id,key' });
  }
  const removed = keys.filter((key) => window.localStorage.getItem(key) === null);
  if (removed.length > 0) {
    await supabase.from('user_data').delete().eq('user_id', userId).in('key', removed);
  }
}

function schedulePush(key: string) {
  dirty.add(key);
  window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => void pushDirty(), 1200);
}

/** Intercept writes to synced keys so every existing storage service syncs. */
function patchLocalStorage() {
  window.localStorage.setItem = (key: string, value: string) => {
    rawSet(key, value);
    if (!applyingRemote && SYNC_SET.has(key)) {
      const meta = readMeta();
      meta[key] = new Date().toISOString();
      writeMeta(meta);
      if (userId) schedulePush(key);
    }
  };
  window.localStorage.removeItem = (key: string) => {
    rawRemove(key);
    if (!applyingRemote && SYNC_SET.has(key)) {
      const meta = readMeta();
      delete meta[key];
      writeMeta(meta);
      if (userId) schedulePush(key);
    }
  };
}

async function pullAndMerge(uid: string): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase
    .from('user_data')
    .select('key, value, updated_at')
    .eq('user_id', uid);
  if (error || !data) return false;

  const meta = readMeta();
  let changed = false;
  applyingRemote = true;
  try {
    for (const row of data as { key: string; value: unknown; updated_at: string }[]) {
      if (!SYNC_SET.has(row.key)) continue;
      const localAt = meta[row.key];
      const localRaw = window.localStorage.getItem(row.key);
      if (!localAt || row.updated_at > localAt || localRaw === null) {
        const serialized = JSON.stringify(row.value);
        if (serialized !== localRaw) {
          rawSet(row.key, serialized);
          changed = true;
        }
        meta[row.key] = row.updated_at;
      }
    }
  } finally {
    applyingRemote = false;
  }
  writeMeta(meta);

  // First sign-in migration / local-newer keys: push anything the cloud
  // does not have yet, or where the local write is newer.
  const remoteKeys = new Map(
    (data as { key: string; updated_at: string }[]).map((r) => [r.key, r.updated_at]),
  );
  for (const key of SYNC_KEYS) {
    const localRaw = window.localStorage.getItem(key);
    if (localRaw === null) continue;
    const remoteAt = remoteKeys.get(key);
    if (!remoteAt || (meta[key] && meta[key] > remoteAt)) dirty.add(key);
  }
  await pushDirty();
  return changed;
}

/** Call once at startup. Safe no-op when Supabase env vars are missing. */
export function initSync() {
  const client = supabase;
  if (!client) return;
  patchLocalStorage();
  client.auth.onAuthStateChange((_event, session) => {
    const uid = session?.user?.id ?? null;
    const isNewUser = uid !== null && uid !== userId;
    userId = uid;
    if (uid && isNewUser) {
      void (async () => {
        await client
          .from('profiles')
          .upsert(
            { id: uid, email: session?.user?.email ?? null, updated_at: new Date().toISOString() },
            { onConflict: 'id' },
          );
        const changed = await pullAndMerge(uid);
        if (changed && window.location.pathname !== '/') window.location.reload();
      })();
    }
  });
}
