import { safeStorage } from 'electron';

import { StringEncryption } from './string-encryption';

/**
 * {@link StringEncryption} over Electron's asynchronous `safeStorage` calls.
 */
export class SafeStorageEncryption extends StringEncryption {
  public async isAvailable(): Promise<boolean> {
    return safeStorage.isAsyncEncryptionAvailable();
  }

  public async encrypt(plainText: string): Promise<Uint8Array> {
    return new Uint8Array(await safeStorage.encryptStringAsync(plainText));
  }

  public async decrypt(cipherText: Uint8Array): Promise<string> {
    const decrypted: Electron.DecryptStringAsyncReturnValue = await safeStorage.decryptStringAsync(
      Buffer.from(cipherText),
    );
    return decrypted.result;
  }
}
