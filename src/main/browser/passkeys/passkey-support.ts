/**
 * Whether Orbit can use passkeys and security keys. Electron only shows Touch ID passkeys once the
 * app is signed with an Apple developer identity, and has no way to iCloud Keychain, 1Password or
 * phone sign-in at all (feature 3.9). Until then the guard declines passkey requests so sites offer
 * their other ways to sign in. When real support lands, return `true` here: the guard preload is
 * then not registered, and requests reach Chromium as they would in Chrome.
 */
export abstract class PasskeySupport {
  public abstract readonly isAvailable: boolean;
}
