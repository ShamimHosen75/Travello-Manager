/**
 * Sample-data store for modules that have no backend yet.
 *
 * Everything that is not stored in the database lives behind this file, so a
 * real backend can replace a module by changing its service file in src/lib
 * without touching the pages. Data is kept in localStorage per organization
 * and seeded on first read. Never put keys, tokens or other secrets here.
 */

const PREFIX = "travello-sample";
const LATENCY_MS = 120;

function storageKey(name: string, orgId: string) {
  return `${PREFIX}:${name}:${orgId}`;
}

function wait<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), LATENCY_MS));
}

function read<T>(key: string): T | undefined {
  if (typeof window === "undefined") return undefined;
  const raw = window.localStorage.getItem(key);
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return undefined;
  }
}

function write<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function newId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** A list of records, e.g. quotations or documents. */
export function createSampleCollection<T extends { id: string }>(
  name: string,
  seed: (orgId: string) => T[],
) {
  function load(orgId: string): T[] {
    const key = storageKey(name, orgId);
    const stored = read<T[]>(key);
    if (stored) return stored;
    const seeded = seed(orgId);
    write(key, seeded);
    return seeded;
  }

  return {
    list: (orgId: string) => wait(load(orgId)),
    get: (orgId: string, id: string) => wait(load(orgId).find((r) => r.id === id) ?? null),
    create: (orgId: string, record: Omit<T, "id">) => {
      const created = { ...record, id: newId() } as T;
      write(storageKey(name, orgId), [created, ...load(orgId)]);
      return wait(created);
    },
    update: (orgId: string, id: string, patch: Partial<T>) => {
      const rows = load(orgId).map((r) => (r.id === id ? { ...r, ...patch, id } : r));
      write(storageKey(name, orgId), rows);
      return wait(rows.find((r) => r.id === id) ?? null);
    },
    remove: (orgId: string, id: string) => {
      write(
        storageKey(name, orgId),
        load(orgId).filter((r) => r.id !== id),
      );
      return wait(undefined);
    },
  };
}

/** One settings object, e.g. notification preferences. */
export function createSampleRecord<T>(name: string, seed: (orgId: string) => T) {
  function load(orgId: string): T {
    const stored = read<T>(storageKey(name, orgId));
    return stored ?? seed(orgId);
  }
  return {
    get: (orgId: string) => wait(load(orgId)),
    save: (orgId: string, value: T) => {
      write(storageKey(name, orgId), value);
      return wait(value);
    },
  };
}
