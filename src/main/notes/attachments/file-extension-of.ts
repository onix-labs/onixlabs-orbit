/**
 * The extension a kept file's id ends with: the file's own, in lower case, when it is a short run
 * of letters and digits, and `bin` otherwise. It only names the copy in Orbit's folder (and in an
 * export); what the file really is comes from its bytes.
 * @param fileName The file's name.
 * @returns Returns the extension, without the dot.
 */
export function fileExtensionOf(fileName: string): string {
  const dot: number = fileName.lastIndexOf('.');
  const extension: string = dot < 0 ? '' : fileName.slice(dot + 1).toLowerCase();
  return /^[a-z0-9]{1,10}$/.test(extension) ? extension : 'bin';
}
