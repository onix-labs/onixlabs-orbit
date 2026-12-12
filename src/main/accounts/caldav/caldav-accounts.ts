import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { ConnectCalDavRequest } from '@shared/accounts/connect-caldav-request';
import type { ConnectCalDavResult } from '@shared/accounts/connect-caldav-result';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import { SignInOutcome } from '@shared/accounts/sign-in-outcome';
import type { CalDavServerSettings } from '@shared/calendar/caldav/caldav-server-settings';
import { normalizeCalDavAddress } from '@shared/calendar/caldav/normalize-caldav-address';

import { CalendarAuthError } from '../../calendar/http/calendar-auth-error';
import { CalendarHttpError } from '../../calendar/http/calendar-http-error';
import { CalendarNetworkError } from '../../calendar/http/calendar-network-error';
import { CalDavUntrustedAddressError } from '../../calendar/providers/caldav/caldav-untrusted-address-error';
import type { AppLogger } from '../../logging/app-logger';
import { isPrivateHost } from '../../net/is-private-host';
import { XmlParseError } from '../../net/xml/xml-parse-error';
import { SecretStorageUnavailableError } from '../../secrets/secret-storage-unavailable-error';
import type { AccountPasswordStore } from '../account-password-store';
import type { AccountStore } from '../account-store';
import type { CalDavAddressFinder } from './caldav-address-finder';
import type { CalDavServerCheck } from './caldav-server-check';
import type { CalDavServerSettingsStore } from './caldav-server-settings-store';
import type { FoundCalDavAddress } from './found-caldav-address';

const maximumTrustedOrigins: number = 8;

function failed(message: string, redirectedTo?: string): ConnectCalDavResult {
  return { outcome: SignInOutcome.Failed, account: undefined, message, redirectedTo };
}

function originOf(value: string | undefined): string | undefined {
  if (value === undefined || !URL.canParse(value)) {
    return undefined;
  }
  const url: URL = new URL(value);
  return (url.protocol === 'https:' || url.protocol === 'http:') && url.origin === value ? url.origin : undefined;
}

/**
 * Connects calendar accounts on any CalDAV server (Fastmail, Nextcloud, Synology, Zoho, a work
 * server), or signs them in again: the server's calendars are found with the password first, and
 * nothing is kept unless that works. A server without encryption is refused unless the user
 * insisted, and the password never follows the server to another host the user hasn't confirmed.
 */
export class CalDavAccounts {
  public constructor(
    private readonly accounts: AccountStore,
    private readonly passwords: AccountPasswordStore,
    private readonly servers: CalDavServerSettingsStore,
    private readonly finder: CalDavAddressFinder,
    private readonly checker: CalDavServerCheck,
    private readonly newId: () => AccountId,
    private readonly now: () => number,
    private readonly changed: () => Promise<void>,
    private readonly logger: AppLogger,
  ) {}

  public async connect(request: ConnectCalDavRequest): Promise<ConnectCalDavResult> {
    const expected: ConnectedAccount | undefined =
      request.accountId === undefined ? undefined : await this.accounts.get(request.accountId);
    if (request.accountId !== undefined && expected?.provider !== AccountProvider.CalDav) {
      return failed('That account is no longer connected.');
    }
    if (expected !== undefined && expected.email.toLowerCase() !== request.email.toLowerCase()) {
      return failed(`This account is ${expected.email}. To connect ${request.email}, add it as a new account.`);
    }
    const stored: CalDavServerSettings | undefined =
      expected === undefined ? undefined : await this.servers.read(expected.id);
    const address: FoundCalDavAddress | string = await this.addressFor(request, stored);
    if (typeof address === 'string') {
      return failed(address);
    }
    const url: URL = new URL(address.url);
    const confirmed: string | undefined = originOf(request.trustedOrigin);
    if (address.needsConfirming && confirmed !== url.origin) {
      return failed(
        `${request.email.slice(request.email.lastIndexOf('@') + 1)} says its calendars are at ${url.host}. Orbit has sent nothing there yet. Continue only if ${url.host} belongs to your calendar service.`,
        url.origin,
      );
    }
    if (url.protocol === 'http:' && !request.allowsUnencrypted) {
      return failed(
        'That server isn’t encrypted (its address starts http:), so your password and calendars would cross the network where anyone could read them. Use its https: address, or say you understand the risk.',
      );
    }
    const settings: CalDavServerSettings = {
      url: address.url,
      username: this.usernameOf(request, stored),
      allowsUnencrypted: request.allowsUnencrypted && url.protocol === 'http:',
      trustedOrigins: this.trustedOrigins(address.url, stored, confirmed),
    };
    try {
      await this.checker.check(settings, request.password);
    } catch (error: unknown) {
      return this.checkFailure(error, settings);
    }
    return this.keep(request, expected, settings);
  }

  private async addressFor(
    request: ConnectCalDavRequest,
    stored: CalDavServerSettings | undefined,
  ): Promise<FoundCalDavAddress | string> {
    const typed: string = request.serverUrl?.trim() ?? '';
    if (typed !== '') {
      const url: string | undefined = normalizeCalDavAddress(typed);
      return url === undefined
        ? 'That isn’t a server address. Enter one like caldav.example.com or https://cloud.example.com/remote.php/dav.'
        : { url, needsConfirming: false };
    }
    if (stored !== undefined) {
      return { url: stored.url, needsConfirming: false };
    }
    const found: FoundCalDavAddress | undefined = await this.finder.find(request.email);
    return found ?? 'Orbit could not tell where that address’s calendars are. Enter the server address.';
  }

  private usernameOf(request: ConnectCalDavRequest, stored: CalDavServerSettings | undefined): string {
    const typed: string = request.username?.trim() ?? '';
    return typed !== '' ? typed : (stored?.username ?? request.email);
  }

  /** The origins the user confirmed before, while the server is the same one, and the one just confirmed. */
  private trustedOrigins(
    url: string,
    stored: CalDavServerSettings | undefined,
    confirmed: string | undefined,
  ): ReadonlyArray<string> {
    const before: ReadonlyArray<string> =
      stored !== undefined && new URL(stored.url).origin === new URL(url).origin ? stored.trustedOrigins : [];
    const origins: ReadonlyArray<string> = [...before, ...(confirmed === undefined ? [] : [confirmed])].filter(
      (origin: string): boolean => origin !== new URL(url).origin,
    );
    return [...new Set<string>(origins)].slice(-maximumTrustedOrigins);
  }

  private async keep(
    request: ConnectCalDavRequest,
    expected: ConnectedAccount | undefined,
    settings: CalDavServerSettings,
  ): Promise<ConnectCalDavResult> {
    const existing: ConnectedAccount | undefined =
      expected ?? (await this.accounts.findByEmail(AccountProvider.CalDav, request.email));
    const account: Account = {
      id: existing?.id ?? this.newId(),
      provider: AccountProvider.CalDav,
      email: existing?.email ?? request.email,
      displayName: existing?.displayName ?? request.email,
      capabilities: [AccountCapability.Calendar],
    };
    try {
      await this.passwords.save(account.id, request.password);
    } catch (error: unknown) {
      if (error instanceof SecretStorageUnavailableError) {
        return failed('This computer cannot keep the password safely (its keychain is unavailable).');
      }
      throw error;
    }
    await this.servers.save(account.id, settings);
    await this.accounts.save(account, this.now());
    await this.changed();
    return {
      outcome: existing === undefined ? SignInOutcome.Added : SignInOutcome.Reconnected,
      account: await this.accounts.get(account.id),
      message: existing === undefined ? `Connected ${account.email}.` : `Signed in to ${account.email} again.`,
    };
  }

  private checkFailure(error: unknown, settings: CalDavServerSettings): ConnectCalDavResult {
    const given: URL = new URL(settings.url);
    if (error instanceof CalDavUntrustedAddressError) {
      return this.redirectFailure(given, new URL(error.origin), settings);
    }
    if (error instanceof CalendarAuthError) {
      return failed(
        `${given.host} refused that user name and password. Some providers (Fastmail, Yahoo, Zoho) need an app password made in their security settings rather than your own.`,
      );
    }
    if (error instanceof CalendarNetworkError) {
      return failed(`${error.message} Check the server address.`);
    }
    if (error instanceof CalendarHttpError || error instanceof XmlParseError) {
      return failed(
        `${given.host} didn’t answer as a calendar server does, so Orbit found no calendars there. Check the server address; your provider’s help gives its CalDAV address.`,
      );
    }
    this.logger.warn('calendar', 'Connecting a calendar server failed.', error);
    return failed('Orbit could not connect to the calendar server. Check the settings and try again.');
  }

  private redirectFailure(given: URL, target: URL, settings: CalDavServerSettings): ConnectCalDavResult {
    if (target.protocol === 'http:' && !settings.allowsUnencrypted) {
      return failed(
        `${given.host} sent Orbit to ${target.host} without encryption, so Orbit stopped before sending your password.`,
      );
    }
    if (isPrivateHost(target.hostname) && !isPrivateHost(given.hostname)) {
      return failed(
        `${given.host} sent Orbit to ${target.host}, an address on this computer or a private network. Orbit refuses that, so nothing was sent there.`,
      );
    }
    return failed(
      `${given.host} sent Orbit on to ${target.host}. Orbit has sent nothing there yet. Continue only if ${target.host} belongs to your calendar service.`,
      target.origin,
    );
  }
}
