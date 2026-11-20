import { StringEncryption } from '../secrets/string-encryption';

/**
 * A {@link StringEncryption} for tests: reversible, and never the clear text.
 */
export class MaskingEncryption extends StringEncryption {
  public async isAvailable(): Promise<boolean> {
    return Promise.resolve(true);
  }

  public async encrypt(plainText: string): Promise<Uint8Array> {
    return Promise.resolve(this.mask(new TextEncoder().encode(plainText)));
  }

  public async decrypt(cipherText: Uint8Array): Promise<string> {
    return Promise.resolve(new TextDecoder().decode(this.mask(cipherText)));
  }

  private mask(bytes: Uint8Array): Uint8Array {
    return bytes.map((byte: number): number => byte ^ 0x5a);
  }
}
