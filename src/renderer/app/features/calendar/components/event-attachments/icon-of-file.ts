const icons: ReadonlyMap<string, string> = new Map<string, string>([
  ['pdf', 'file-pdf'],
  ['png', 'file-image'],
  ['jpg', 'file-image'],
  ['jpeg', 'file-image'],
  ['gif', 'file-image'],
  ['heic', 'file-image'],
  ['webp', 'file-image'],
  ['zip', 'file-zip'],
  ['doc', 'file-doc'],
  ['docx', 'file-doc'],
  ['xls', 'file-xls'],
  ['xlsx', 'file-xls'],
  ['csv', 'file-csv'],
  ['ppt', 'file-ppt'],
  ['pptx', 'file-ppt'],
]);

/**
 * The icon for a file, by the kind its name says: only a hint, as the file is judged by its
 * content when opened.
 * @param name The file's name.
 * @returns Returns an icon name.
 */
export function iconOfFile(name: string): string {
  const dot: number = name.lastIndexOf('.');
  return (dot < 0 ? undefined : icons.get(name.slice(dot + 1).toLowerCase())) ?? 'file-text';
}
