import type { Bookmarks } from '@shared/browser/bookmarks';
import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import type { BrowserProfile } from '@shared/browser/profiles/browser-profile';
import { ProfileColor } from '@shared/browser/profiles/profile-color';
import { SitePermission } from '@shared/browser/site-permission';
import { PermissionDecision } from '@shared/browser/permission-decision';
import { beforeEach, describe, expect, it } from 'vitest';

import { AppLogger } from '../../logging/app-logger';
import { LogLevel } from '../../logging/log-level';
import { SecretStore } from '../../secrets/secret-store';
import { InProcessDatabase } from '../../storage/in-process-database';
import { orbitMigrations } from '../../storage/migrations/orbit-migrations';
import { Migrator } from '../../storage/migrator';
import { MaskingEncryption } from '../../testing/masking-encryption';
import { AppLinkAnswerStore } from '../app-links/app-link-answer-store';
import { BlockingExceptionStore } from '../blocking/blocking-exception-store';
import { BookmarkStore } from '../bookmarks/bookmark-store';
import { HstsHostStore } from '../certificates/hsts-host-store';
import { CookieExceptionStore } from '../cookies/cookie-exception-store';
import { HistoryStore } from '../history/history-store';
import { SiteIconStore } from '../icons/site-icon-store';
import { LoginStore } from '../passwords/login-store';
import { SitePermissionStore } from '../permissions/site-permission-store';
import { PopupSiteStore } from '../popup-blocking/popup-site-store';
import { browserMigrations } from '../storage/browser-migrations';
import { StoredZoomLevels } from '../zoom/stored-zoom-levels';
import { ProfileStore } from './profile-store';

const origin: string = 'https://site.example';
const host: string = 'site.example';

/** Everything one profile keeps, over the one database every profile shares. */
class Kept {
  public readonly history: HistoryStore;
  public readonly bookmarks: BookmarkStore;
  public readonly permissions: SitePermissionStore;
  public readonly appLinks: AppLinkAnswerStore;
  public readonly hsts: HstsHostStore;
  public readonly blocking: BlockingExceptionStore;
  public readonly popups: PopupSiteStore;
  public readonly cookies: CookieExceptionStore;
  public readonly zoom: StoredZoomLevels;
  public readonly icons: SiteIconStore;
  public readonly logins: LoginStore;

  public constructor(database: InProcessDatabase, secrets: SecretStore, id: string) {
    this.history = new HistoryStore(database, id);
    this.bookmarks = new BookmarkStore(database, id);
    this.permissions = new SitePermissionStore(database, id);
    this.appLinks = new AppLinkAnswerStore(database, id);
    this.hsts = new HstsHostStore(database, id);
    this.blocking = new BlockingExceptionStore(database, id);
    this.popups = new PopupSiteStore(database, id);
    this.cookies = new CookieExceptionStore(database, id);
    this.zoom = new StoredZoomLevels(database, id, new AppLogger([], LogLevel.Error));
    this.icons = new SiteIconStore(database, id);
    this.logins = new LoginStore(database, id, secrets);
  }

  /** Reads everything from the database again, as a restart does. */
  public async load(): Promise<void> {
    await Promise.all([
      this.bookmarks.load(),
      this.permissions.load(),
      this.appLinks.load(),
      this.hsts.load(),
      this.blocking.load(),
      this.popups.load(),
      this.cookies.load(),
      this.zoom.load(),
    ]);
  }

  /** Browses one site, leaving something of every kind. */
  public async use(username: string): Promise<void> {
    await this.history.add(`${origin}/${username}`, username);
    await this.bookmarks.add({ title: username, url: `${origin}/${username}` });
    await this.permissions.remember({
      origin,
      permission: SitePermission.Camera,
      decision: PermissionDecision.Allow,
    });
    await this.appLinks.allow(origin, 'zoommtg');
    await this.hsts.record(host, 'max-age=10000');
    await this.blocking.add(host);
    await this.popups.allow(host);
    await this.cookies.set(host, true);
    this.zoom.set(host, 1.5);
    await this.icons.save({ host, iconUrl: 'data:image/png;base64,AA==', sourceUrl: `${origin}/icon` }, 1);
    await this.logins.save({ origin, username, password: `${username}-secret` });
    await this.logins.neverSave('https://never.example');
  }

  /** What is kept, counted by kind. */
  public async count(): Promise<Readonly<Record<string, number>>> {
    return {
      history: (await this.history.search({ text: '', limit: 10 })).length,
      bookmarks: this.bookmarks.bookmarks.root.children.length,
      permissions: this.permissions.list().length,
      appLinks: this.appLinks.isAllowed(origin, 'zoommtg') ? 1 : 0,
      hsts: this.hsts.isSecureOnly(host) ? 1 : 0,
      blocking: this.blocking.sites.length,
      popups: this.popups.isAllowed(host) ? 1 : 0,
      cookies: this.cookies.sites.length,
      zoom: this.zoom.factorFor(host) === undefined ? 0 : 1,
      icons: (await this.icons.list()).length,
      logins: (await this.logins.list()).length,
      never: (await this.logins.isNeverSaved('https://never.example')) ? 1 : 0,
    };
  }
}

const kinds: ReadonlyArray<string> = [
  'history',
  'bookmarks',
  'permissions',
  'appLinks',
  'hsts',
  'blocking',
  'popups',
  'cookies',
  'zoom',
  'icons',
  'logins',
  'never',
];
const nothing: Readonly<Record<string, number>> = Object.fromEntries(
  kinds.map((kind: string): [string, number] => [kind, 0]),
);
const oneOfEach: Readonly<Record<string, number>> = Object.fromEntries(
  kinds.map((kind: string): [string, number] => [kind, 1]),
);

describe('browser profiles', (): void => {
  let database: InProcessDatabase;
  let secrets: SecretStore;
  let profiles: ProfileStore;
  let work: BrowserProfile;
  let first: Kept;
  let second: Kept;

  beforeEach(async (): Promise<void> => {
    database = new InProcessDatabase();
    await new Migrator(database, [...orbitMigrations, ...browserMigrations]).migrate();
    secrets = new SecretStore(database, new MaskingEncryption());
    profiles = new ProfileStore(database);
    await profiles.load();
    work = await profiles.add({ name: 'Work', color: ProfileColor.Coral });
    first = new Kept(database, secrets, defaultProfileId);
    second = new Kept(database, secrets, work.id);
    await Promise.all([first.load(), second.load()]);
  });

  it('start with nothing, whatever another profile has kept', async (): Promise<void> => {
    await first.use('ada');
    await Promise.all([first.load(), second.load()]);
    expect(await first.count()).toEqual(oneOfEach);
    expect(await second.count()).toEqual(nothing);
  });

  it('keep their own of the same site, with the same names', async (): Promise<void> => {
    await first.use('ada');
    await second.use('ada');
    await Promise.all([first.load(), second.load()]);
    expect(await first.count()).toEqual(oneOfEach);
    expect(await second.count()).toEqual(oneOfEach);
  });

  it('never read, change or delete another profile’s sign-in, even by its id', async (): Promise<void> => {
    await first.use('ada');
    const id: string = (await first.logins.list())[0]?.id ?? '';
    expect(await second.logins.find(id)).toBeUndefined();
    expect(await second.logins.password(id)).toBeUndefined();
    await second.logins.change(id, 'mallory', 'stolen');
    await second.logins.markUsed(id);
    await second.logins.remove(id);
    expect(await first.logins.find(id)).toMatchObject({ username: 'ada', lastUsedAt: undefined });
    expect(await first.logins.password(id)).toBe('ada-secret');
  });

  it('clear and remove only their own', async (): Promise<void> => {
    await first.use('ada');
    await second.use('grace');
    const visit: number = (await first.history.search({ text: '', limit: 10 }))[0]?.id ?? 0;
    await second.history.remove(visit);
    await second.history.clear();
    await second.permissions.clear();
    await second.popups.clear();
    await second.hsts.clear();
    await second.zoom.clear();
    await second.icons.clear();
    await second.appLinks.clear();
    await second.logins.clear();
    await first.load();
    expect(await first.count()).toEqual(oneOfEach);
  });

  it('go with everything they kept when deleted, passwords too, and leave the rest', async (): Promise<void> => {
    await first.use('ada');
    await second.use('grace');
    await second.logins.clear();
    await profiles.remove(work.id);
    expect(profiles.profiles.map((profile: BrowserProfile): string => profile.id)).toEqual([defaultProfileId]);
    const again: Kept = new Kept(database, secrets, work.id);
    const tree: Bookmarks = await again.bookmarks.load();
    await again.load();
    expect(tree.root.children).toEqual([]);
    expect(await again.count()).toEqual(nothing);
    expect(JSON.stringify(await database.query('SELECT * FROM secrets', []))).not.toContain('grace');
    await first.load();
    expect(await first.count()).toEqual(oneOfEach);
  });

  it('drop at the next start what was written while one was being deleted', async (): Promise<void> => {
    await profiles.remove(work.id);
    await second.history.add(`${origin}/late`, 'Late');
    await profiles.load();
    expect(await second.history.search({ text: '', limit: 10 })).toEqual([]);
  });

  it('can’t lose the first one', async (): Promise<void> => {
    await expect(profiles.remove(defaultProfileId)).rejects.toThrow('first profile');
  });

  it('are renamed and recoloured', async (): Promise<void> => {
    await profiles.update({ ...work, name: 'Office', color: ProfileColor.Teal });
    await profiles.load();
    expect(profiles.profiles.at(-1)).toEqual({ id: work.id, name: 'Office', color: ProfileColor.Teal });
  });
});
