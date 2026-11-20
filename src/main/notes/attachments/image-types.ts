const byExtension: ReadonlyMap<string, string> = new Map<string, string>([
  ['png', 'image/png'],
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['gif', 'image/gif'],
  ['webp', 'image/webp'],
  ['svg', 'image/svg+xml'],
  ['avif', 'image/avif'],
  ['bmp', 'image/bmp'],
]);

/**
 * The images notes can hold, by extension and by media type.
 */
export class ImageTypes {
  /**
   * @param fileName A file name or path.
   * @returns Returns the image extension in lower case, or `undefined` for anything else.
   */
  public extensionOf(fileName: string): string | undefined {
    const extension: string = fileName.slice(fileName.lastIndexOf('.') + 1).toLowerCase();
    return fileName.includes('.') && byExtension.has(extension) ? extension : undefined;
  }

  public mediaTypeOf(extension: string): string | undefined {
    return byExtension.get(extension.toLowerCase());
  }

  public extensionFor(mediaType: string): string | undefined {
    for (const [extension, type] of byExtension) {
      if (type === mediaType) {
        return extension;
      }
    }
    return undefined;
  }
}
