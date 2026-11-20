import type { AccountId } from '@shared/accounts/account-id';
import type { ZodSafeParseResult } from 'zod';

import type { SecretStore } from '../secrets/secret-store';
import type { StoredTokens } from './stored-tokens';
import { storedTokensSchema } from './stored-tokens-schema';

/**
 * Each account's OAuth tokens, encrypted in the secret store. Never in the database in the clear,
 * never sent to a window, never logged.
 */
export class AccountTokenStore {
  public constructor(private readonly secrets: SecretStore) {}

  public async save(accountId: AccountId, tokens: StoredTokens): Promise<void> {
    await this.secrets.save(this.nameOf(accountId), JSON.stringify(tokens));
  }

  /**
   * @param accountId The account.
   * @returns Returns the tokens, or `undefined` when there are none or they cannot be read.
   */
  public async read(accountId: AccountId): Promise<StoredTokens | undefined> {
    const text: string | undefined = await this.secrets.read(this.nameOf(accountId));
    if (text === undefined) {
      return undefined;
    }
    try {
      const result: ZodSafeParseResult<StoredTokens> = storedTokensSchema.safeParse(JSON.parse(text));
      return result.success ? result.data : undefined;
    } catch {
      return undefined;
    }
  }

  public async delete(accountId: AccountId): Promise<void> {
    await this.secrets.delete(this.nameOf(accountId));
  }

  private nameOf(accountId: AccountId): string {
    return `accounts:oauth:${accountId}`;
  }
}
