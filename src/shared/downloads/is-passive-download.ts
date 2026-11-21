// Documents, pictures and media: what opens in a viewer and can't run code, install anything or
// point at other files. Kept deliberately short; anything else waits for the user to open it.
const passiveExtensions: ReadonlySet<string> = new Set<string>([
  'avif',
  'gif',
  'heic',
  'jpeg',
  'jpg',
  'm4a',
  'mov',
  'mp3',
  'mp4',
  'pdf',
  'png',
  'txt',
  'wav',
  'webp',
]);

/**
 * Whether a finished download may open by itself, when the user has asked for that.
 * @param fileName The file's name.
 * @returns Returns `true` for documents, pictures and media only.
 */
export function isPassiveDownload(fileName: string): boolean {
  const dot: number = fileName.lastIndexOf('.');
  return dot >= 0 && passiveExtensions.has(fileName.slice(dot + 1).toLowerCase());
}
