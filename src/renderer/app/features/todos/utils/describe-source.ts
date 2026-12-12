import type { TodoSource } from '@shared/todos/todo-source';
import { TodoSourceKind } from '@shared/todos/todo-source-kind';

/**
 * The words on a to-do's link back: "Email from lena@example.com: Dinner on Saturday?", or the
 * page's title and site.
 * @param source Where the to-do came from.
 * @returns Returns the words.
 */
export function describeSource(source: TodoSource): string {
  if (source.kind === TodoSourceKind.Mail) {
    const subject: string = source.subject.trim() === '' ? '(no subject)' : source.subject.trim();
    return `Email from ${source.from}: ${subject}`;
  }
  const host: string = URL.canParse(source.url) ? new URL(source.url).host : source.url;
  const title: string = source.title.trim();
  return title === '' || title === source.url ? host : `${title} (${host})`;
}
