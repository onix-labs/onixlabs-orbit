/**
 * Reads a file or blob, such as a pasted image, as a `data:` address.
 * @param blob The file.
 * @returns Returns the address.
 */
export async function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve: (value: string) => void, reject: (reason: Error) => void): void => {
    const reader: FileReader = new FileReader();
    reader.onload = (): void => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('The file could not be read.'));
      }
    };
    reader.onerror = (): void => {
      reject(new Error('The file could not be read.'));
    };
    reader.readAsDataURL(blob);
  });
}
