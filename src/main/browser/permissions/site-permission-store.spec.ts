import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import { PermissionDecision } from '@shared/browser/permission-decision';
import { SitePermission } from '@shared/browser/site-permission';
import { beforeEach, describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { browserMigrations } from '../storage/browser-migrations';
import { SitePermissionStore } from './site-permission-store';

describe('SitePermissionStore', (): void => {
  let database: InProcessDatabase;

  beforeEach(async (): Promise<void> => {
    database = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
  });

  it('remembers an answer across a restart', async (): Promise<void> => {
    const store: SitePermissionStore = new SitePermissionStore(database, defaultProfileId);
    await store.remember({
      origin: 'https://meet.example',
      permission: SitePermission.Camera,
      decision: PermissionDecision.Allow,
    });
    const reloaded: SitePermissionStore = new SitePermissionStore(database, defaultProfileId);
    await reloaded.load();
    expect(reloaded.decisionFor('https://meet.example', SitePermission.Camera)).toBe(PermissionDecision.Allow);
    expect(reloaded.decisionFor('https://meet.example', SitePermission.Microphone)).toBeUndefined();
  });

  it('changes and forgets answers', async (): Promise<void> => {
    const store: SitePermissionStore = new SitePermissionStore(database, defaultProfileId);
    await store.remember({
      origin: 'https://a.example',
      permission: SitePermission.Location,
      decision: PermissionDecision.Allow,
    });
    await store.remember({
      origin: 'https://a.example',
      permission: SitePermission.Location,
      decision: PermissionDecision.Block,
    });
    expect(store.list()).toEqual([
      { origin: 'https://a.example', permission: SitePermission.Location, decision: PermissionDecision.Block },
    ]);
    await store.forget('https://a.example', SitePermission.Location);
    const reloaded: SitePermissionStore = new SitePermissionStore(database, defaultProfileId);
    await reloaded.load();
    expect(reloaded.list()).toEqual([]);
  });
});
