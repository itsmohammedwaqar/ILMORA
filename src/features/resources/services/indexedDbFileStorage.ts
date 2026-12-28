export interface StoredResourceFile {
  fileId: string;
  blob: Blob;
}

export interface ResourceFileStorage {
  putMany(files: StoredResourceFile[]): Promise<void>;
  getMany(fileIds: string[]): Promise<StoredResourceFile[]>;
  deleteMany(fileIds: string[]): Promise<void>;
}

const DATABASE_NAME = 'ilmora-academic-resources';
const DATABASE_VERSION = 1;
const STORE_NAME = 'files';

function getIndexedDB(): IDBFactory | undefined {
  try {
    return typeof indexedDB === 'undefined' ? undefined : indexedDB;
  } catch {
    return undefined;
  }
}

function openDatabase(): Promise<IDBDatabase> {
  const factory = getIndexedDB();
  if (!factory) return Promise.reject(new Error('IndexedDB is unavailable in this browser.'));

  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = factory.open(DATABASE_NAME, DATABASE_VERSION);
    } catch {
      reject(new Error('The file library could not be opened.'));
      return;
    }
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: 'fileId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error('The file library could not be opened.'));
    request.onblocked = () =>
      reject(new Error('Close other ILMORA tabs to update the file library.'));
  });
}

function runTransaction<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore, result: T[]) => void,
): Promise<T[]> {
  return openDatabase().then(
    (database) =>
      new Promise<T[]>((resolve, reject) => {
        const result: T[] = [];
        let transaction: IDBTransaction;
        try {
          transaction = database.transaction(STORE_NAME, mode);
          action(transaction.objectStore(STORE_NAME), result);
        } catch {
          database.close();
          reject(new Error('The file operation could not be completed.'));
          return;
        }
        transaction.oncomplete = () => {
          database.close();
          resolve(result);
        };
        transaction.onerror = () => {
          database.close();
          reject(new Error('The file operation could not be completed.'));
        };
        transaction.onabort = () => {
          database.close();
          reject(new Error('The file operation was cancelled.'));
        };
      }),
  );
}

export const indexedDbFileStorage: ResourceFileStorage = {
  putMany(files) {
    return runTransaction<void>('readwrite', (store) => {
      for (const file of files) store.put(file);
    }).then(() => undefined);
  },
  getMany(fileIds) {
    return runTransaction<StoredResourceFile>('readonly', (store, result) => {
      for (const fileId of fileIds) {
        const request = store.get(fileId);
        request.onsuccess = () => {
          const value: unknown = request.result;
          if (
            typeof value === 'object' &&
            value !== null &&
            'fileId' in value &&
            'blob' in value &&
            typeof value.fileId === 'string' &&
            value.blob instanceof Blob
          ) {
            result.push(value as StoredResourceFile);
          }
        };
      }
    });
  },
  deleteMany(fileIds) {
    return runTransaction<void>('readwrite', (store) => {
      for (const fileId of fileIds) store.delete(fileId);
    }).then(() => undefined);
  },
};
