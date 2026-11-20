import { AccountProvider } from '@shared/accounts/account-provider';
import type { SignInSettings } from '@shared/accounts/sign-in-settings';
import type { SignInSettingsUpdate } from '@shared/accounts/sign-in-settings-update';

import type { SecretStore } from '../secrets/secret-store';
import type { Database } from '../storage/database';
import type { SqliteRow } from '../storage/sqlite-row';
import { createGoogleOAuthConfig } from './oauth/create-google-oauth-config';
import { createMicrosoftOAuthConfig } from './oauth/create-microsoft-oauth-config';
import type { OAuthProviderConfig } from './oauth/oauth-provider-config';

const microsoftClientIdKey: string = 'sign-in.microsoft-client-id';
const googleClientIdKey: string = 'sign-in.google-client-id';
const googleClientSecretName: string = 'accounts:google-client-secret';

/**
 * The app registrations Orbit signs in with: client ids in `mail_settings`, Google's client secret
 * in the secret store. The user's own Microsoft client id wins over a built-in one.
 */
export class SignInSettingsStore {
  public constructor(
    private readonly database: Database,
    private readonly secrets: SecretStore,
    private readonly builtInMicrosoftClientId: string | undefined,
  ) {}

  public async read(): Promise<SignInSettings> {
    return {
      microsoftClientId: await this.value(microsoftClientIdKey),
      hasBuiltInMicrosoftClientId: this.builtInMicrosoftClientId !== undefined,
      googleClientId: await this.value(googleClientIdKey),
      hasGoogleClientSecret: (await this.secrets.read(googleClientSecretName)) !== undefined,
    };
  }

  public async update(update: SignInSettingsUpdate): Promise<SignInSettings> {
    if (update.microsoftClientId !== undefined) {
      await this.setValue(microsoftClientIdKey, update.microsoftClientId);
    }
    if (update.googleClientId !== undefined) {
      await this.setValue(googleClientIdKey, update.googleClientId);
    }
    if (update.googleClientSecret !== undefined) {
      if (update.googleClientSecret === '') {
        await this.secrets.delete(googleClientSecretName);
      } else {
        await this.secrets.save(googleClientSecretName, update.googleClientSecret);
      }
    }
    return this.read();
  }

  /**
   * How to sign in to a provider with what the user has set up.
   * @param provider The provider.
   * @returns Returns the configuration, or `undefined` when its app registration is missing.
   */
  public async configFor(provider: AccountProvider): Promise<OAuthProviderConfig | undefined> {
    if (provider === AccountProvider.Microsoft) {
      const own: string = await this.value(microsoftClientIdKey);
      const clientId: string | undefined = own === '' ? this.builtInMicrosoftClientId : own;
      return clientId === undefined ? undefined : createMicrosoftOAuthConfig(clientId);
    }
    if (provider === AccountProvider.Google) {
      const clientId: string = await this.value(googleClientIdKey);
      const secret: string | undefined = await this.secrets.read(googleClientSecretName);
      return clientId === '' || secret === undefined ? undefined : createGoogleOAuthConfig(clientId, secret);
    }
    return undefined;
  }

  private async value(key: string): Promise<string> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT value FROM mail_settings WHERE key = ?', [
      key,
    ]);
    const value: unknown = rows[0]?.['value'];
    return typeof value === 'string' ? value : '';
  }

  private async setValue(key: string, value: string): Promise<void> {
    await this.database.transaction([
      value === ''
        ? { sql: 'DELETE FROM mail_settings WHERE key = ?', parameters: [key] }
        : {
            sql: 'INSERT INTO mail_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
            parameters: [key, value],
          },
    ]);
  }
}
