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
import { emptyFoilPrefs } from '../lib/foil';
import { newId } from '../lib/id';
import { purchasesOf, withPurchases } from '../lib/purchases';
import { SEED_STORAGE_KEY, seedSampleData } from '../lib/seed';
import type { AppData, FoilPrefs, Session, Stash } from '../lib/types';

type UndoAction = {
  label: string;
  restore: () => Promise<void>;
};

type Amounts = {
  grams: number | null;
  priceRand: number | null;
  costPerGramRand: number | null;
  /** the user confirmed the bag was free, so no price is needed */
  free?: boolean;
};

type DataContextValue = {
  data: AppData;
  loading: boolean;
  refresh: () => Promise<void>;
  addStash: (
    input: Amounts & {
      name: string;
      purchasedAt: string;
      finishPreviousActive: boolean;
    },
  ) => Promise<string | null>;
  updateStash: (
    id: string,
    input: Amounts & {
      name: string;
      purchasedAt: string;
    },
  ) => Promise<string | null>;
  /** Re-up: add a new bag to an existing strain and put it back on the go. */
  addPurchase: (
    stashId: string,
    input: Amounts & { at: string; finishPreviousActive: boolean },
  ) => Promise<string | null>;
  removePurchase: (stashId: string, purchaseId: string) => Promise<UndoAction | null>;
  setFoil: (update: (prev: FoilPrefs) => FoilPrefs) => Promise<void>;
  deleteStash: (id: string) => Promise<UndoAction>;
  finishStash: (id: string, finishedAt?: string) => Promise<void>;
  setActiveStash: (id: string) => Promise<void>;
  logSession: (stashId: string, at?: string, note?: string) => Promise<string>;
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
        const derived = deriveStashFields(input, { free: input.free });
        if (!derived.ok) return derived.error;

        const id = newId();
        const stash: Stash = withPurchases(
          {
            id,
            name: input.name.trim(),
            grams: 0,
            priceCents: 0,
            costPerGramCents: 0,
            purchasedAt: input.purchasedAt,
            finishedAt: null,
          },
          [
            {
              id: newId(),
              grams: derived.value.grams,
              priceCents: randToCents(derived.value.priceRand),
              at: input.purchasedAt,
            },
          ],
        );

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
        const current = data.stashes.find((s) => s.id === id);
        if (!current) return 'That strain is gone.';
        const identity = { name: input.name.trim() };
        // with several bags the amounts live on each purchase, so only rename here
        if (purchasesOf(current).length > 1) {
          await mutate((prev) => ({
            ...prev,
            stashes: prev.stashes.map((s) => (s.id === id ? { ...s, ...identity } : s)),
          }));
          return null;
        }
        const derived = deriveStashFields(input, { free: input.free });
        if (!derived.ok) return derived.error;
        await mutate((prev) => ({
          ...prev,
          stashes: prev.stashes.map((s) =>
            s.id === id
              ? withPurchases({ ...s, ...identity }, [
                  {
                    id: purchasesOf(s)[0]!.id,
                    grams: derived.value.grams,
                    priceCents: randToCents(derived.value.priceRand),
                    at: input.purchasedAt,
                  },
                ])
              : s,
          ),
        }));
        return null;
      },

      async addPurchase(stashId, input) {
        const derived = deriveStashFields(input, { free: input.free });
        if (!derived.ok) return derived.error;
        const purchase = {
          id: newId(),
          grams: derived.value.grams,
          priceCents: randToCents(derived.value.priceRand),
          at: input.at,
        };
        const finishedAt = new Date().toISOString();
        await mutate((prev) => {
          const previous = prev.activeStashId;
          const stashes = prev.stashes.map((s) => {
            if (s.id === stashId) {
              return { ...withPurchases(s, [...purchasesOf(s), purchase]), finishedAt: null };
            }
            if (input.finishPreviousActive && s.id === previous && !s.finishedAt) {
              return { ...s, finishedAt };
            }
            return s;
          });
          return { ...prev, stashes, activeStashId: stashId };
        });
        return null;
      },

      async removePurchase(stashId, purchaseId) {
        const stash = data.stashes.find((s) => s.id === stashId);
        if (!stash || purchasesOf(stash).length < 2) return null;
        const snapshot = structuredClone(data);
        await mutate((prev) => ({
          ...prev,
          stashes: prev.stashes.map((s) =>
            s.id === stashId
              ? withPurchases(s, purchasesOf(s).filter((p) => p.id !== purchaseId))
              : s,
          ),
        }));
        return {
          label: 'Purchase removed.',
          restore: async () => {
            await saveData(snapshot);
            setData(snapshot);
          },
        };
      },

      async setFoil(update) {
        await mutate((prev) => ({ ...prev, foil: update(prev.foil ?? emptyFoilPrefs()) }));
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
        return session.id;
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