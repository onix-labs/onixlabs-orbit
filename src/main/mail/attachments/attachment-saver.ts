/**
 * Saves attachments where the user keeps downloads. Behind an abstraction so tests need no disk.
 */
export abstract class AttachmentSaver {
  /**
   * @param fileName The attachment's name, as the sender gave it (untrusted).
   * @param bytes Its content.
   * @returns Returns the name of the file written, which may differ to avoid overwriting.
   */
  public abstract save(fileName: string, bytes: Uint8Array): Promise<string>;
}
