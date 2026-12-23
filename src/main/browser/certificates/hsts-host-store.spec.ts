import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import { beforeEach, describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { browserMigrations } from '../storage/browser-migrations';
import { HstsHostStore } from './hsts-host-store';
import { strictTransportSecurity } from './strict-transport-security';

describe('HstsHostStore', (): void => {
  let database: InProcessDatabase;
  let time: number;

  beforeEach(async (): Promise<void> => {
    database = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
    time = 1000;
  });

  it('keeps the sites that asked across a restart, until their requests lapse', async (): Promise<void> => {
    const store: HstsHostStore = new HstsHostStore(database, defaultProfileId, (): number => time);
    await store.record('bank.example', 'max-age=100; includeSubDomains');
    await store.record('short.example', 'max-age=1');
    time = 5000;
    const reloaded: HstsHostStore = new HstsHostStore(database, defaultProfileId, (): number => time);
    await reloaded.load();
    expect(reloaded.isSecureOnly('login.bank.example')).toBe(true);
    expect(reloaded.isSecureOnly('short.example')).toBe(false);
  });

  it('forgets a site that withdrew its request, and every site when cleared', async (): Promise<void> => {
    const store: HstsHostStore = new HstsHostStore(database, defaultProfileId, (): number => time);
    await store.record('a.example', 'max-age=100');
    await store.record('b.example', 'max-age=100');
    await store.record('a.example', 'max-age=0');
    const reloaded: HstsHostStore = new HstsHostStore(database, defaultProfileId, (): number => time);
    await reloaded.load();
    expect(reloaded.isSecureOnly('a.example')).toBe(false);
    expect(reloaded.isSecureOnly('b.example')).toBe(true);
    await reloaded.clear();
    const cleared: HstsHostStore = new HstsHostStore(database, defaultProfileId, (): number => time);
    await cleared.load();
    expect(cleared.isSecureOnly('b.example')).toBe(false);
  });
});

describe('strictTransportSecurity', (): void => {
  it('finds the header whatever its case', (): void => {
    expect(strictTransportSecurity({ 'Strict-Transport-Security': ['max-age=1'] })).toBe('max-age=1');
    expect(strictTransportSecurity({ 'strict-transport-security': ['max-age=2'] })).toBe('max-age=2');
    expect(strictTransportSecurity({ 'content-type': ['text/html'] })).toBeUndefined();
    expect(strictTransportSecurity(undefined)).toBeUndefined();
  });
});
