/**
 * Encrypts text with a key the operating system keeps (the macOS Keychain, Windows DPAPI, or the
 * Linux secret service). Asynchronous, because the operating system may need to ask the user.
 */
export abstract class StringEncryption {
  public abstract isAvailable(): Promise<boolean>;

  public abstract encrypt(plainText: string): Promise<Uint8Array>;

  public abstract decrypt(cipherText: Uint8Array): Promise<string>;
}
