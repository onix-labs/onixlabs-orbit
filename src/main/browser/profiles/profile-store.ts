import { randomUUID } from 'node:crypto';

import type { BrowserProfile } from '@shared/browser/profiles/browser-profile';
import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import type { NewProfileRequest } from '@shared/browser/profiles/new-profile-request';
import { ProfileColor } from '@shared/browser/profiles/profile-color';
import { enumMemberOf } from '@shared/models/enum-member-of';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { SqliteStatement } from '../../storage/sqlite-statement';
import { textOf } from '../storage/text-of';

/** Every table whose rows belong to a profile. */
const profileTables: ReadonlyArray<string> = [
  'history_visits',
  'bookmarks',
  'site_permissions',
  'site_zoom',
  'site_icons',
  'browser_app_link_answers',
  'browser_hsts_hosts',
  'browser_blocking_exceptions',
  'browser_popup_sites',
  'browser_cookie_exceptions',
  'browser_logins',
  'browser_login_never_sites',
];

/** The folder bookmarks hang from, which each profile has one of. */
const rootFolder: string =
  "INSERT INTO bookmarks (profile_id, id, parent_id, kind, title, url, position, created_at) VALUES (?, 'root', NULL, 'folder', 'Bookmarks', NULL, 0, 0)";

/**
 * The browser's profiles, in SQLite. What each one keeps is in the browser's other tables, marked
 * with the profile's id; deleting a profile deletes all of it in one transaction.
 */
export class ProfileStore {
  private kept: ReadonlyArray<BrowserProfile> = [];

  public constructor(
    private readonly database: Database,
    private readonly newId: () => string = randomUUID,
  ) {}

  /** The profiles, in the order they were made; the first is always there. */
  public get profiles(): ReadonlyArray<BrowserProfile> {
    return this.kept;
  }

  /** Reads the profiles, and drops anything written for a profile as it was being deleted. */
  public async load(): Promise<void> {
    await this.database.transaction(
      profileTables.map((table: string): SqliteStatement => ({
        sql: `DELETE FROM ${table} WHERE profile_id NOT IN (SELECT id FROM browser_profiles)`,
        parameters: [],
      })),
    );
    await this.read();
  }

  /** Makes a profile, with nothing in it. */
  public async add(request: NewProfileRequest): Promise<BrowserProfile> {
    const profile: BrowserProfile = { id: this.newId(), name: request.name, color: request.color };
    await this.database.transaction([
      {
        sql: 'INSERT INTO browser_profiles (id, name, color, position) SELECT ?, ?, ?, MAX(position) + 1 FROM browser_profiles',
        parameters: [profile.id, profile.name, profile.color],
      },
      { sql: rootFolder, parameters: [profile.id] },
    ]);
    await this.read();
    return profile;
  }

  public async update(profile: BrowserProfile): Promise<void> {
    await this.database.transaction([
      {
        sql: 'UPDATE browser_profiles SET name = ?, color = ? WHERE id = ?',
        parameters: [profile.name, profile.color, profile.id],
      },
    ]);
    await this.read();
  }

  /** Deletes a profile and every row it has. Never the first one. */
  public async remove(id: string): Promise<void> {
    if (id === defaultProfileId) {
      throw new Error('The first profile can’t be deleted.');
    }
    await this.database.transaction([
      ...profileTables.map((table: string): SqliteStatement => ({
        sql: `DELETE FROM ${table} WHERE profile_id = ?`,
        parameters: [id],
      })),
      { sql: 'DELETE FROM browser_profiles WHERE id = ?', parameters: [id] },
    ]);
    await this.read();
  }

  private async read(): Promise<void> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT id, name, color FROM browser_profiles ORDER BY position',
      [],
    );
    this.kept = rows.map((row: SqliteRow): BrowserProfile => ({
      id: textOf(row, 'id'),
      name: textOf(row, 'name'),
      color: enumMemberOf(Object.values(ProfileColor), textOf(row, 'color')) ?? ProfileColor.Blue,
    }));
  }
}
