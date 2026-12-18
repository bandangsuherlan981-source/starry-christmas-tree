import { CardData } from '../types';

export interface ShareRecord {
  images: string[];
  createdAt: number;
  card?: CardData;
}

const DB_NAME = 'starry-christmas';
const STORE_NAME = 'shares';

function randomId(): string {
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 10);
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB error'));
  });
}

function isValidRecord(value: unknown): value is ShareRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as ShareRecord;
  return Array.isArray(record.images) && record.images.every((item) => typeof item === 'string');
}

export function isValidShareId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{4,32}$/.test(id);
}

export async function saveLocalShare(record: ShareRecord): Promise<string> {
  const id = randomId();
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IndexedDB write error'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB write aborted'));
    });
    db.close();
    return id;
  } catch {
    try {
      localStorage.setItem(`share_${id}`, JSON.stringify(record));
      return id;
    } catch {
      throw new Error('图片数据太大，请减少照片数量或大小');
    }
  }
}

export async function loadLocalShare(id: string): Promise<ShareRecord | null> {
  if (!isValidShareId(id)) return null;

  try {
    const db = await openDb();
    const record = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const request = tx.objectStore(STORE_NAME).get(id);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    if (isValidRecord(record)) return record;
  } catch {
    // fall through to localStorage
  }

  try {
    const raw = localStorage.getItem(`share_${id}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isValidRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
