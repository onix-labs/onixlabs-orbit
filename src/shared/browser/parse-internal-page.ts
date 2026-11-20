import { enumMemberOf } from '../models/enum-member-of';
import { InternalPage } from './internal-page';

/**
 * Reads one of Orbit's own pages from what was typed in the address bar.
 * @param input What was typed, such as `orbit://history`.
 * @returns Returns the page, or `undefined` when the input is not one.
 */
export function parseInternalPage(input: string): InternalPage | undefined {
  const match: RegExpExecArray | null = /^orbit:\/\/([a-z-]+)\/?$/i.exec(input.trim());
  const name: string | undefined = match?.[1]?.toLowerCase();
  return name === undefined ? undefined : enumMemberOf(Object.values(InternalPage), name);
}
