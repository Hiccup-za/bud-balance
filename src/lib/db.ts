import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { AppData } from './types';
import { DATA_VERSION } from './types';

interface BudDB extends DBSchema {
  meta: {
    key: 'app';
    value: AppData;
  };
}

const DB_NAME = 'bud-balance';
const STORE = 'meta';

let dbPromise: Promise<IDBPDatabase<BudDB>> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<BudDB>(DB_NAME, 1, {
      upgrade(db) {
        db.createObjectStore(STORE);
      },
    });
  }
  return dbPromise;
}

export function emptyData(): AppData {
  return {
    version: DATA_VERSION,
    stashes: [],
    sessions: [],
    activeStashId: null,
  };
}

export async function loadData(): Promise<AppData> {
  const db = await getDb();
  const stored = await db.get(STORE, 'app');
  if (!stored) return emptyData();
  return stored;
}

export async function saveData(data: AppData): Promise<void> {
  const db = await getDb();
  await db.put(STORE, data, 'app');
}

export async function wipeData(): Promise<void> {
  const db = await getDb();
  await db.put(STORE, emptyData(), 'app');
}

export async function exportJson(): Promise<string> {
  const data = await loadData();
  return JSON.stringify(data, null, 2);
}

export async function importJson(raw: string): Promise<AppData> {
  const parsed = JSON.parse(raw) as AppData;
  if (parsed.version !== DATA_VERSION) {
    throw new Error('Unrecognised backup version.');
  }
  if (!Array.isArray(parsed.stashes) || !Array.isArray(parsed.sessions)) {
    throw new Error('Invalid backup shape.');
  }
  await saveData(parsed);
  return parsed;
}