import { dockIconUrlSchema } from '@shared/dock/dock-icon-url-schema';

/** An icon this size is plenty for the dock; larger pictures are refused rather than kept. */
const maximumBytes: number = 256 * 1024;

/**
 * Reads an image the user chose as an app's icon into a `data:` address.
 * @param file The chosen file.
 * @returns Returns the address, or `undefined` when the file is not a small image.
 */
export async function readIconFile(file: Blob): Promise<string | undefined> {
  if (!file.type.startsWith('image/') || file.size === 0 || file.size > maximumBytes) {
    return undefined;
  }
  const url: string = await new Promise<string>(
    (resolve: (url: string) => void, reject: (error: Error) => void): void => {
      const reader: FileReader = new FileReader();
      reader.addEventListener('load', (): void => {
        resolve(typeof reader.result === 'string' ? reader.result : '');
      });
      reader.addEventListener('error', (): void => {
        reject(reader.error ?? new Error('The image could not be read.'));
      });
      reader.readAsDataURL(file);
    },
  );
  return dockIconUrlSchema.safeParse(url).success ? url : undefined;
}
