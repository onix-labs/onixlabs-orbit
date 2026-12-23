import { randomUUID } from 'node:crypto';

import type { SavedLogin } from '@shared/browser/saved-login';

import type { SecretStore } from '../../secrets/secret-store';
import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { SqliteStatement } from '../../storage/sqlite-statement';
import { numberOf } from '../storage/number-of';
import { textOf } from '../storage/text-of';

/** What saving a sign-in did. */
export enum LoginSaveOutcome {
  Saved = 'saved',
  /** The site's sign-in with that username got the new password. */
  Updated = 'updated',
  /** It was saved already, password and all. */
  Unchanged = 'unchanged',
}

/** A sign-in to keep: an exact origin, a username and its password. */
export interface NewLogin {
  readonly origin: string;
  readonly username: string;
  readonly password: string;
}

/**
 * The sign-ins the browser keeps for sites. Their origins and usernames are in SQLite (migration
 * 115); each password is a secret, encrypted with the system's key (the macOS Keychain's, through
 * `safeStorage`) before it reaches the database, and leaves the main process only to fill a field
 * the user chose it for or to be shown in Settings after the user proved who they are.
 */
export class LoginStore {
  public constructor(
    private readonly database: Database,
    private readonly profileId: string,
    private readonly secrets: SecretStore,
    private readonly now: () => number = Date.now,
  ) {}

  /** Every saved sign-in, by site then username; never a password. */
  public async list(): Promise<ReadonlyArray<SavedLogin>> {
    return loginsOf(
      await this.database.query(
        'SELECT id, origin, username, last_used_at FROM browser_logins WHERE profile_id = ? ORDER BY origin, username',
        [this.profileId],
      ),
    );
  }

  /** The sign-ins saved on exactly this origin, the last used first. */
  public async forOrigin(origin: string): Promise<ReadonlyArray<SavedLogin>> {
    return loginsOf(
      await this.database.query(
        'SELECT id, origin, username, last_used_at FROM browser_logins WHERE profile_id = ? AND origin = ? ' +
          'ORDER BY last_used_at IS NULL, last_used_at DESC, username',
        [this.profileId, origin],
      ),
    );
  }

  public async find(id: string): Promise<SavedLogin | undefined> {
    return loginsOf(
      await this.database.query(
        'SELECT id, origin, username, last_used_at FROM browser_logins WHERE profile_id = ? AND id = ?',
        [this.profileId, id],
      ),
    )[0];
  }

  /** A saved sign-in's password, decrypted. */
  public async password(id: string): Promise<string | undefined> {
    // Another profile's sign-in is as unknown here as one that was never saved.
    return (await this.find(id)) === undefined ? undefined : this.secrets.read(secretName(id));
  }

  /**
   * Saves a sign-in, or gives the site's sign-in with that username its new password.
   * @throws {SecretStorageUnavailableError} When the system can't encrypt it; nothing is kept.
   */
  public async save(login: NewLogin): Promise<LoginSaveOutcome> {
    const existing: SavedLogin | undefined = (await this.forOrigin(login.origin)).find(
      (each: SavedLogin): boolean => each.username === login.username,
    );
    if (existing !== undefined) {
      if ((await this.password(existing.id)) === login.password) {
        return LoginSaveOutcome.Unchanged;
      }
      await this.secrets.save(secretName(existing.id), login.password);
      return LoginSaveOutcome.Updated;
    }
    const id: string = randomUUID();
    // The password first: a row is never left without one.
    await this.secrets.save(secretName(id), login.password);
    await this.database.transaction([
      {
        sql: 'INSERT INTO browser_logins (profile_id, id, origin, username, created_at) VALUES (?, ?, ?, ?, ?)',
        parameters: [this.profileId, id, login.origin, login.username, this.now()],
      },
    ]);
    return LoginSaveOutcome.Saved;
  }

  /** Changes a saved sign-in's username, and its password when one is given. */
  public async change(id: string, username: string, password: string | undefined): Promise<void> {
    if ((await this.find(id)) === undefined) {
      return;
    }
    if (password !== undefined) {
      await this.secrets.save(secretName(id), password);
    }
    await this.database.transaction([
      {
        sql: 'UPDATE OR IGNORE browser_logins SET username = ? WHERE profile_id = ? AND id = ?',
        parameters: [username, this.profileId, id],
      },
    ]);
  }

  /** Removes every sign-in and its password, with the profile they belong to. */
  public async clear(): Promise<void> {
    for (const login of await this.list()) {
      await this.remove(login.id);
    }
    await this.database.transaction([
      { sql: 'DELETE FROM browser_login_never_sites WHERE profile_id = ?', parameters: [this.profileId] },
    ]);
  }

  public async markUsed(id: string): Promise<void> {
    await this.database.transaction([
      {
        sql: 'UPDATE browser_logins SET last_used_at = ? WHERE profile_id = ? AND id = ?',
        parameters: [this.now(), this.profileId, id],
      },
    ]);
  }

  public async remove(id: string): Promise<void> {
    if ((await this.find(id)) === undefined) {
      return;
    }
    await this.database.transaction([
      { sql: 'DELETE FROM browser_logins WHERE profile_id = ? AND id = ?', parameters: [this.profileId, id] },
    ]);
    await this.secrets.delete(secretName(id));
  }

  /** Whether the user said never to save a sign-in for a site. */
  public async isNeverSaved(origin: string): Promise<boolean> {
    return (
      (
        await this.database.query('SELECT origin FROM browser_login_never_sites WHERE profile_id = ? AND origin = ?', [
          this.profileId,
          origin,
        ])
      ).length > 0
    );
  }

  public async neverSave(origin: string): Promise<void> {
    const statement: SqliteStatement = {
      sql: 'INSERT INTO browser_login_never_sites (profile_id, origin) VALUES (?, ?) ON CONFLICT (profile_id, origin) DO NOTHING',
      parameters: [this.profileId, origin],
    };
    await this.database.transaction([statement]);
  }
}

function secretName(id: string): string {
  return `browser-login:${id}`;
}

function loginsOf(rows: ReadonlyArray<SqliteRow>): ReadonlyArray<SavedLogin> {
  return rows.map((row: SqliteRow): SavedLogin => ({
    id: textOf(row, 'id'),
    origin: textOf(row, 'origin'),
    username: textOf(row, 'username'),
    lastUsedAt: row['last_used_at'] === null ? undefined : numberOf(row, 'last_used_at'),
  }));
}
