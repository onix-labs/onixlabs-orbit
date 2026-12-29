import type { Account } from '@shared/accounts/account';
import type { AccountId } from '@shared/accounts/account-id';
import type { MailSignature } from '@shared/mail/mail-signature';
import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { StoredSignature } from './stored-signature';

const keyPrefix: string = 'signature.';

const storedSignatureSchema: ZodType<StoredSignature> = z.object({
  text: z.string().max(4000),
  isOnReplies: z.boolean(),
});

/**
 * Each account's signature, kept in `mail_settings` as `signature.<account id>`.
 */
export class MailSignatureStore {
  public constructor(private readonly database: Database) {}

  /**
   * Every account's signature, an empty one for an account without.
   * @param accounts The accounts.
   * @returns Returns their signatures, in the same order.
   */
  public async list(accounts: ReadonlyArray<Account>): Promise<ReadonlyArray<MailSignature>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT key, value FROM mail_settings WHERE key LIKE ?',
      [`${keyPrefix}%`],
    );
    const stored: Map<string, StoredSignature> = new Map<string, StoredSignature>();
    for (const row of rows) {
      const key: unknown = row['key'];
      const value: unknown = row['value'];
      if (typeof key === 'string' && typeof value === 'string') {
        const parsed: StoredSignature | undefined = this.parse(value);
        if (parsed !== undefined) {
          stored.set(key.slice(keyPrefix.length), parsed);
        }
      }
    }
    return accounts.map((account: Account): MailSignature => {
      const signature: StoredSignature | undefined = stored.get(account.id);
      return { accountId: account.id, text: signature?.text ?? '', isOnReplies: signature?.isOnReplies ?? false };
    });
  }

  public async save(signature: MailSignature): Promise<void> {
    const key: string = `${keyPrefix}${signature.accountId}`;
    const value: StoredSignature = { text: signature.text, isOnReplies: signature.isOnReplies };
    await this.database.transaction([
      signature.text.trim() === ''
        ? { sql: 'DELETE FROM mail_settings WHERE key = ?', parameters: [key] }
        : {
            sql: 'INSERT INTO mail_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
            parameters: [key, JSON.stringify(value)],
          },
    ]);
  }

  public async forget(accountId: AccountId): Promise<void> {
    await this.database.transaction([
      { sql: 'DELETE FROM mail_settings WHERE key = ?', parameters: [`${keyPrefix}${accountId}`] },
    ]);
  }

  private parse(value: string): StoredSignature | undefined {
    try {
      const result: ZodSafeParseResult<StoredSignature> = storedSignatureSchema.safeParse(JSON.parse(value));
      return result.success ? result.data : undefined;
    } catch {
      return undefined;
    }
  }
}
