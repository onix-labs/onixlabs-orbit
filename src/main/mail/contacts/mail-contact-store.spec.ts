import type { MailAddress } from '@shared/mail/mail-address';
import { beforeEach, describe, expect, it } from 'vitest';

import { createMailTestDatabase } from '../../testing/create-mail-test-database';
import { MailContactStore } from './mail-contact-store';

function addresses(found: ReadonlyArray<MailAddress>): ReadonlyArray<string> {
  return found.map((person: MailAddress): string => person.address);
}

describe('MailContactStore', (): void => {
  let now: number;
  let store: MailContactStore;

  beforeEach(async (): Promise<void> => {
    now = 1_000;
    store = new MailContactStore(await createMailTestDatabase(), (): number => now);
  });

  it('suggests people by the start of their address or of a word of their name', async (): Promise<void> => {
    await store.noteHeard([
      { name: 'Ada Lovelace', address: 'ada@example.com' },
      { name: 'Sam Rivera', address: 'sam.rivera@example.com' },
    ]);

    expect(addresses(await store.suggest('lov', [], 5))).toEqual(['ada@example.com']);
    expect(addresses(await store.suggest('SAM', [], 5))).toEqual(['sam.rivera@example.com']);
    expect(await store.suggest('example', [], 5)).toEqual([]);
  });

  it('puts the people written to most first, and never the user’s own address', async (): Promise<void> => {
    await store.noteHeard([{ name: 'Sam One', address: 'sam1@example.com' }]);
    await store.noteWritten([{ name: 'Sam Two', address: 'sam2@example.com' }]);
    await store.noteHeard([{ name: 'Sam Me', address: 'me@example.com' }]);

    expect(addresses(await store.suggest('sam', ['ME@example.com'], 5))).toEqual([
      'sam2@example.com',
      'sam1@example.com',
    ]);
  });

  it('keeps a name it has, rather than an empty one, and skips anything not an address', async (): Promise<void> => {
    await store.noteHeard([{ name: 'Ada Lovelace', address: 'ada@example.com' }]);
    await store.noteWritten([
      { name: '', address: 'ADA@example.com' },
      { name: 'Nobody', address: 'not an address' },
    ]);

    expect(await store.suggest('ada', [], 5)).toEqual([{ name: 'Ada Lovelace', address: 'ada@example.com' }]);
  });

  it('treats what is typed as text, never as a pattern', async (): Promise<void> => {
    await store.noteHeard([{ name: 'Ada', address: 'ada@example.com' }]);

    expect(await store.suggest('%', [], 5)).toEqual([]);
    expect(await store.suggest('_da', [], 5)).toEqual([]);
    expect(await store.suggest("' OR 1=1 --", [], 5)).toEqual([]);
  });
});
