import { extname } from 'node:path';

const types: ReadonlyMap<string, string> = new Map<string, string>([
  ['.pdf', 'application/pdf'],
  ['.txt', 'text/plain'],
  ['.csv', 'text/csv'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.gif', 'image/gif'],
  ['.heic', 'image/heic'],
  ['.zip', 'application/zip'],
  ['.doc', 'application/msword'],
  ['.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ['.xls', 'application/vnd.ms-excel'],
  ['.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  ['.ppt', 'application/vnd.ms-powerpoint'],
  ['.pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  ['.ics', 'text/calendar'],
]);

/**
 * The type Outlook is told a file is, from its name: only a label for the account, as Orbit judges
 * a file by its content whenever it opens one.
 * @param name The file's name.
 * @returns Returns the type, or `application/octet-stream` for a name Orbit doesn't know.
 */
export function contentTypeOfName(name: string): string {
  return types.get(extname(name).toLowerCase()) ?? 'application/octet-stream';
}
