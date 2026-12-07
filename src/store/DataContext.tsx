import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { emptyData, loadData, saveData, wipeData as wipeDb, importJson } from '../lib/db';
import { deriveStashFields, randToCents } from '../lib/deriveStash';
import { newId } from '../lib/id';
import { SEED_STORAGE_KEY, seedSampleData } from '../lib/seed';
import type { AppData, Session, Stash } from '../lib/types';

type UndoAction = {
  label: string;
  restore: () => Promise<void>;
};

type DataContextValue = {
  data: AppData;
  loading: boolean;
  refresh: () => Promise<void>;
  addStash: (input: {
    name: string;
    grams: number | null;
    priceRand: number | null;
    costPerGramRand: number | null;
    purchasedAt: string;
    finishPreviousActive: boolean;
  }) => Promise<string | null>;
  updateStash: (
    id: string,
    input: {
      name: string;
      grams: number | null;
      priceRand: number | null;
      costPerGramRand: number | null;
      purchasedAt: string;
    },
  ) => Promise<string | null>;
  deleteStash: (id: string) => Promise<UndoAction>;
  finishStash: (id: string, finishedAt?: string) => Promise<void>;
  setActiveStash: (id: string) => Promise<void>;
  logSession: (stashId: string, at?: string, note?: string) => Promise<void>;
  updateSession: (
    id: string,
    patch: { at?: string; note?: string; stashId?: string },
  ) => Promise<void>;
  deleteSession: (id: string) => Promise<UndoAction>;
  wipeAll: () => Promise<void>;
  importData: (json: string) => Promise<void>;
};

const DataContext = createContext<DataContextValue | null>(null);

async function persist(next: AppData) {
  await saveData(next);
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const loaded = await loadData();
    setData(loaded);
  }, []);

  useEffect(() => {
    (async () => {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        if (params.get('seed') === 'empty') {
          await saveData(emptyData());
          setData(emptyData());
          setLoading(false);
          return;
        }
        if (params.get('seed') === '1' || sessionStorage.getItem(SEED_STORAGE_KEY)) {
          sessionStorage.setItem(SEED_STORAGE_KEY, '1');
          const seeded = seedSampleData();
          await saveData(seeded);
          setData(seeded);
          setLoading(false);
          return;
        }
        if (params.get('e2e') === '1') {
          await saveData({
            version: 1,
            stashes: [],
            sessions: [],
            activeStashId: null,
          });
        }
      }
      const loaded = await loadData();
      setData(loaded);
      setLoading(false);
    })();
  }, []);

  const mutate = useCallback(async (updater: (prev: AppData) => AppData) => {
    let next!: AppData;
    await new Promise<void>((resolve, reject) => {
      setData((prev) => {
        if (!prev) {
          resolve();
          return prev;
        }
        next = updater(prev);
        void persist(next).then(resolve).catch(reject);
        return next;
      });
    });
  }, []);

  const value = useMemo<DataContextValue | null>(() => {
    if (!data) return null;

    return {
      data,
      loading,
      refresh,

      async addStash(input) {
        const derived = deriveStashFields({
          grams: input.grams,
          priceRand: input.priceRand,
          costPerGramRand: input.costPerGramRand,
        });
        if (!derived.ok) return derived.error;

        const stash: Stash = {
          id: newId(),
          name: input.name.trim(),
          grams: derived.value.grams,
          priceCents: randToCents(derived.value.priceRand),
          costPerGramCents: randToCents(derived.value.costPerGramRand),
          purchasedAt: input.purchasedAt,
          finishedAt: null,
        };

        await mutate((prev) => {
          let stashes = [...prev.stashes, stash];
          let activeStashId = prev.activeStashId;
          if (input.finishPreviousActive && activeStashId) {
            stashes = stashes.map((s) =>
              s.id === activeStashId
                ? { ...s, finishedAt: new Date().toISOString() }
                : s,
            );
          }
          activeStashId = stash.id;
          return { ...prev, stashes, activeStashId };
        });
        return null;
      },

      async updateStash(id, input) {
        const derived = deriveStashFields({
          grams: input.grams,
          priceRand: input.priceRand,
          costPerGramRand: input.costPerGramRand,
        });
        if (!derived.ok) return derived.error;
        await mutate((prev) => ({
          ...prev,
          stashes: prev.stashes.map((s) =>
            s.id === id
              ? {
                  ...s,
                  name: input.name.trim(),
                  grams: derived.value.grams,
                  priceCents: randToCents(derived.value.priceRand),
                  costPerGramCents: randToCents(derived.value.costPerGramRand),
                  purchasedAt: input.purchasedAt,
                }
              : s,
          ),
        }));
        return null;
      },

      async deleteStash(id) {
        const snapshot = structuredClone(data);
        await mutate((prev) => ({
          ...prev,
          stashes: prev.stashes.filter((s) => s.id !== id),
          sessions: prev.sessions.filter((s) => s.stashId !== id),
          activeStashId: prev.activeStashId === id ? null : prev.activeStashId,
        }));
        return {
          label: 'Stash deleted.',
          restore: async () => {
            await saveData(snapshot);
            setData(snapshot);
          },
        };
      },

      async finishStash(id, finishedAt) {
        const at = finishedAt ?? new Date().toISOString();
        await mutate((prev) => ({
          ...prev,
          stashes: prev.stashes.map((s) =>
            s.id === id ? { ...s, finishedAt: at } : s,
          ),
          activeStashId: prev.activeStashId === id ? null : prev.activeStashId,
        }));
      },

      async setActiveStash(id) {
        await mutate((prev) => ({
          ...prev,
          activeStashId: id,
          stashes: prev.stashes.map((s) =>
            s.id === id ? { ...s, finishedAt: null } : s,
          ),
        }));
      },

      async logSession(stashId, at, note) {
        const session: Session = {
          id: newId(),
          stashId,
          at: at ?? new Date().toISOString(),
          note: note?.trim() || undefined,
        };
        await mutate((prev) => ({
          ...prev,
          sessions: [...prev.sessions, session],
          activeStashId: prev.activeStashId ?? stashId,
        }));
      },

      async updateSession(id, patch) {
        await mutate((prev) => ({
          ...prev,
          sessions: prev.sessions.map((s) =>
            s.id === id ? { ...s, ...patch, note: patch.note?.trim() || s.note } : s,
          ),
        }));
      },

      async deleteSession(id) {
        const snapshot = structuredClone(data);
        await mutate((prev) => ({
          ...prev,
          sessions: prev.sessions.filter((s) => s.id !== id),
        }));
        return {
          label: 'Session deleted.',
          restore: async () => {
            await saveData(snapshot);
            setData(snapshot);
          },
        };
      },

      async wipeAll() {
        await wipeDb();
        setData(emptyData());
      },

      async importData(json) {
        const imported = await importJson(json);
        setData(imported);
      },
    };
  }, [data, loading, mutate, refresh]);

  if (loading || !value) {
    return (
      <div className="app-loading" data-testid="app-loading">
        Loading…
      </div>
    );
  }

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData outside provider');
  return ctx;
}