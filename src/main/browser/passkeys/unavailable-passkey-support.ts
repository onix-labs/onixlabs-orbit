import { PasskeySupport } from './passkey-support';

/**
 * Orbit as it is today: unsigned, so no passkeys.
 */
export class UnavailablePasskeySupport extends PasskeySupport {
  public readonly isAvailable: boolean = false;
}
