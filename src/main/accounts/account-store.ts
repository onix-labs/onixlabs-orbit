import type { Account } from '@shared/accounts/account';
import type { AccountId } from '@shared/accounts/account-id';
import type { AccountProvider } from '@shared/accounts/account-provider';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import { connectedAccountSchema } from '@shared/accounts/connected-account-schema';
import type { ZodSafeParseResult } from 'zod';

import type { Database } from '../storage/database';
import type { SqliteRow } from '../storage/sqlite-row';
import type { AccountRow } from './account-row';
import { accountRowSchema } from './account-row-schema';

const columns: string = 'id, provider, email, display_name AS displayName, capabilities, needs_sign_in AS needsSignIn';

/**
 * The connected accounts, in `mail_accounts`. A row that no longer passes its check (after a
 * downgrade) is skipped rather than breaking every part that lists accounts.
 */
export class AccountStore {
  public constructor(private readonly database: Database) {}

  public async list(): Promise<ReadonlyArray<ConnectedAccount>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${columns} FROM mail_accounts ORDER BY added_at, email`,
      [],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<ConnectedAccount> => this.toAccount(row));
  }

  public async get(accountId: AccountId): Promise<ConnectedAccount | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${columns} FROM mail_accounts WHERE id = ?`,
      [accountId],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<ConnectedAccount> => this.toAccount(row))[0];
  }

  public async findByEmail(provider: AccountProvider, email: string): Promise<ConnectedAccount | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${columns} FROM mail_accounts WHERE provider = ? AND lower(email) = lower(?)`,
      [provider, email],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<ConnectedAccount> => this.toAccount(row))[0];
  }

  /**
   * Adds an account, or updates it and clears its "needs sign-in" mark.
   * @param account The account.
   * @param addedAt When it was first added, in milliseconds since the epoch.
   */
  public async save(account: Account, addedAt: number): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT INTO mail_accounts (id, provider, email, display_name, capabilities, needs_sign_in, added_at)
              VALUES (?, ?, ?, ?, ?, 0, ?)
              ON CONFLICT (id) DO UPDATE SET email = excluded.email, display_name = excluded.display_name,
                capabilities = excluded.capabilities, needs_sign_in = 0`,
        parameters: [
          account.id,
          account.provider,
          account.email,
          account.displayName,
          JSON.stringify(account.capabilities),
          addedAt,
        ],
      },
    ]);
  }

  public async setNeedsSignIn(accountId: AccountId, needsSignIn: boolean): Promise<void> {
    await this.database.transaction([
      { sql: 'UPDATE mail_accounts SET needs_sign_in = ? WHERE id = ?', parameters: [needsSignIn ? 1 : 0, accountId] },
    ]);
  }

  public async delete(accountId: AccountId): Promise<void> {
    await this.database.transaction([{ sql: 'DELETE FROM mail_accounts WHERE id = ?', parameters: [accountId] }]);
  }

  private toAccount(row: SqliteRow): ReadonlyArray<ConnectedAccount> {
    const checked: ZodSafeParseResult<AccountRow> = accountRowSchema.safeParse(row);
    if (!checked.success) {
      return [];
    }
    let capabilities: unknown;
    try {
      capabilities = JSON.parse(checked.data.capabilities);
    } catch {
      return [];
    }
    const account: ZodSafeParseResult<ConnectedAccount> = connectedAccountSchema.safeParse({
      id: checked.data.id,
      provider: checked.data.provider,
      email: checked.data.email,
      displayName: checked.data.displayName,
      capabilities,
      needsSignIn: checked.data.needsSignIn !== 0,
    });
    return account.success ? [account.data] : [];
  }
}
