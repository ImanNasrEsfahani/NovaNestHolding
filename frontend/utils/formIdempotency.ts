/** Shared public form retry keys. Only hashes, random UUIDs and timestamps
 * are kept in sessionStorage; entered data and uploaded files are not stored.
 * A confirmed 201/202 receipt releases its own key, not a later attempt's.
 */
const PREFIX = 'novanest:forms:retry:v1:';
const TTL_MS = 24 * 60 * 60 * 1000;
type Pending = { key: string; created: number };
const memory = new Map<string, Pending>();
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function sha256(bytes: BufferSource): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('A secure browser context is required to submit the form.');
  }
  const result = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(result), b => b.toString(16).padStart(2, '0')).join('');
}

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    if (value instanceof Date) return value.toJSON();
    const record = value as Record<string, unknown>;
    return Object.keys(record).sort().reduce<Record<string, unknown>>((result, key) => {
      // Use defineProperty so a user-controlled '__proto__' field is just data.
      Object.defineProperty(result, key, { value: canonical(record[key]), enumerable: true });
      return result;
    }, {});
  }
  return value;
}

async function fileBytes(file: File): Promise<ArrayBuffer> {
  if (typeof file.arrayBuffer === 'function') return file.arrayBuffer();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.readAsArrayBuffer(file);
  });
}

async function fingerprint(endpoint: string, payload: unknown): Promise<string> {
  let data: unknown;
  if (typeof FormData !== 'undefined' && payload instanceof FormData) {
    const entries: Array<[string, FormDataEntryValue]> = [];
    payload.forEach((value, name) => entries.push([name, value]));
    // Preserve the order of repeated fields, but not the order of field names.
    const fields = await Promise.all(entries.map(async ([name, value], index) => ({
      name, index, value: typeof value === 'string' ? value : {
        name: value.name, size: value.size, type: value.type,
        sha256: await sha256(await fileBytes(value)),
      },
    })));
    fields.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : a.index - b.index);
    data = fields.map(({ name, value }) => [name, value]);
  } else {
    data = canonical(payload);
  }
  const route = endpoint.replace(/^\/+|\/+$/g, '').replace(/^entrepreuneur-form$/, 'entrepreneur-form');
  return sha256(new TextEncoder().encode(JSON.stringify({ route, data })));
}

function valid(entry: Pending | null | undefined, now: number): entry is Pending {
  return !!entry && typeof entry.key === 'string' && UUID_V4.test(entry.key) &&
    typeof entry.created === 'number' && Number.isFinite(entry.created) &&
    now >= entry.created && now - entry.created <= TTL_MS;
}

function storage(): Storage | null {
  try { return typeof window === 'undefined' ? null : window.sessionStorage; }
  catch { return null; }
}

function readPending(store: Storage | null, name: string): Pending | null {
  try { return JSON.parse(store?.getItem(name) || 'null') as Pending | null; }
  catch { return null; }
}

function cleanup(now: number, store: Storage | null) {
  memory.forEach((entry, name) => { if (!valid(entry, now)) memory.delete(name); });
  if (!store) return;
  try {
    for (let i = store.length - 1; i >= 0; i--) {
      const name = store.key(i);
      if (name?.startsWith(PREFIX) && !valid(readPending(store, name), now)) store.removeItem(name);
    }
  } catch { /* Browser storage may be unavailable. */ }
}

export function hasSavedReference(status: number, data: unknown): boolean {
  if ((status !== 201 && status !== 202) || !data || typeof data !== 'object') return false;
  const reference = (data as { reference?: unknown }).reference;
  return typeof reference === 'number' && Number.isInteger(reference) && reference > 0;
}

export type FormRetry = { key: string; confirm: (status: number, data: unknown) => void };

export async function prepareFormRetry(endpoint: string, payload: unknown): Promise<FormRetry> {
  const name = PREFIX + await fingerprint(endpoint, payload);
  const now = Date.now();
  const store = storage();
  cleanup(now, store);
  // Prefer memory for concurrent attempts in this page; recover from storage
  // after a refresh. There is no await between key lookup and reservation.
  let entry = memory.get(name) || readPending(store, name);
  if (!valid(entry, now)) {
    if (!globalThis.crypto?.randomUUID) throw new Error('A secure browser context is required to submit the form.');
    entry = { key: globalThis.crypto.randomUUID(), created: now };
  }
  const key = entry.key;
  memory.set(name, entry);
  try { store?.setItem(name, JSON.stringify(entry)); } catch { /* Memory fallback. */ }
  return {
    key,
    confirm(status, data) {
      if (!hasSavedReference(status, data)) return;
      if (memory.get(name)?.key === key) memory.delete(name);
      try {
        if (readPending(store, name)?.key === key) store?.removeItem(name);
      } catch { /* Nothing to remove. */ }
    },
  };
}
