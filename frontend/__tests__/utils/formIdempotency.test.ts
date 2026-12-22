import { TextEncoder } from 'util';
import { webcrypto } from 'crypto';
import { Buffer } from 'buffer';
import { prepareFormRetry, hasSavedReference } from '@/utils/formIdempotency';

beforeEach(() => {
  window.sessionStorage.clear();
  Object.defineProperty(globalThis, 'TextEncoder', { configurable: true, value: TextEncoder });
  // FileReader returns a JSDOM-realm ArrayBuffer. Node Web Crypto rejects
  // that realm's raw buffers, so copy the exact bytes into a native Buffer.
  // Keep real SHA-256 and UUID generation; do not mock the hash result.
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: {
      randomUUID: webcrypto.randomUUID.bind(webcrypto),
      subtle: {
        digest(algorithm: string, input: BufferSource) {
          const bytes = ArrayBuffer.isView(input)
            ? new Uint8Array(input.buffer, input.byteOffset, input.byteLength)
            : new Uint8Array(input);
          return webcrypto.subtle.digest(algorithm, Buffer.from(bytes));
        },
      },
    },
  });
});

const payload = { email: 'retry@example.org', firstName: 'Nadia', language: 'en' };

it('retains the same key through ambiguous failures and field reordering', async () => {
  const first = await prepareFormRetry('/investor-registration', payload);
  first.confirm(500, {});
  first.confirm(201, { reference: 0 });
  const second = await prepareFormRetry('investor-registration', {
    language: 'en', firstName: 'Nadia', email: 'retry@example.org',
  });
  expect(second.key).toBe(first.key);
  const storageName = sessionStorage.key(0)!;
  expect(storageName).not.toContain(payload.email);
  expect(sessionStorage.getItem(storageName)).not.toContain(payload.email);
  second.confirm(202, { reference: 12 });
  expect(sessionStorage.getItem(storageName)).toBeNull();
  expect((await prepareFormRetry('/investor-registration', payload)).key).not.toBe(first.key);
});

it('separates different routes and payloads and unifies entrepreneur aliases', async () => {
  const first = await prepareFormRetry('/entrepreuneur-form', payload);
  expect((await prepareFormRetry('/entrepreneur-form', payload)).key).toBe(first.key);
  expect((await prepareFormRetry('/entrepreneur-form', { ...payload, language: 'fa' })).key).not.toBe(first.key);
  expect((await prepareFormRetry('/affiliate-inquiries/other', payload)).key).not.toBe(first.key);
});

it('uses the same key for concurrently prepared identical submissions', async () => {
  const [a, b] = await Promise.all([
    prepareFormRetry('/join-our-team', payload), prepareFormRetry('/join-our-team', payload),
  ]);
  expect(a.key).toBe(b.key);
  a.confirm(201, { reference: 1 });
  const newAttempt = await prepareFormRetry('/join-our-team', payload);
  b.confirm(201, { reference: 1 });
  expect((await prepareFormRetry('/join-our-team', payload)).key).toBe(newAttempt.key);
});

it('hashes actual file bytes and retains repeated FormData field order', async () => {
  const make = (content: string, interests = ['a', 'b']) => {
    const form = new FormData();
    form.append('email', 'file@example.org');
    interests.forEach(value => form.append('interests', value));
    form.append('cvFile', new File([content], 'cv.pdf', { type: 'application/pdf' }));
    return form;
  };
  const first = await prepareFormRetry('/work-with-us', make('abc'));
  expect((await prepareFormRetry('/work-with-us', make('abc'))).key).toBe(first.key);
  expect((await prepareFormRetry('/work-with-us', make('xyz'))).key).not.toBe(first.key);
  expect((await prepareFormRetry('/work-with-us', make('abc', ['b', 'a']))).key).not.toBe(first.key);
});

it('only recognizes a confirmed 201 or 202 with a positive integer reference', () => {
  expect(hasSavedReference(201, { reference: 1 })).toBe(true);
  expect(hasSavedReference(202, { reference: 1 })).toBe(true);
  expect(hasSavedReference(200, { reference: 1 })).toBe(false);
  expect(hasSavedReference(202, { reference: '1' })).toBe(false);
});
