import type { FrontMatter } from './front-matter';

const fence: RegExp = /^---[ \t]*\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/;

/**
 * Reads the simple YAML front matter that note apps write (Obsidian, Jekyll, Hugo, Bear):
 * `key: value`, `key: [a, b]` and `key:` followed by `- item` lines. Anything more elaborate is
 * left as text; a file without front matter comes back unchanged.
 * @param text The file's text.
 * @returns Returns the attributes and the rest of the text.
 */
export function parseFrontMatter(text: string): FrontMatter {
  const source: string = text.replace(/^﻿/, '');
  const match: RegExpExecArray | null = fence.exec(source);
  if (match?.[1] === undefined) {
    return { attributes: new Map<string, string | ReadonlyArray<string>>(), body: source };
  }
  const attributes: Map<string, string | ReadonlyArray<string>> = new Map<string, string | ReadonlyArray<string>>();
  let listKey: string | undefined = undefined;
  for (const line of match[1].split(/\r?\n/)) {
    const item: RegExpExecArray | null = /^\s+-\s+(.*)$/.exec(line) ?? /^-\s+(.*)$/.exec(line);
    if (item?.[1] !== undefined && listKey !== undefined) {
      const current: string | ReadonlyArray<string> | undefined = attributes.get(listKey);
      attributes.set(listKey, [
        ...(typeof current === 'string' || current === undefined ? [] : current),
        unquote(item[1]),
      ]);
      continue;
    }
    const pair: RegExpExecArray | null = /^([A-Za-z_][\w -]*):\s*(.*)$/.exec(line);
    if (pair?.[1] === undefined) {
      listKey = undefined;
      continue;
    }
    const key: string = pair[1].trim().toLowerCase();
    const value: string = (pair[2] ?? '').trim();
    if (value === '') {
      listKey = key;
      attributes.set(key, []);
    } else if (value.startsWith('[') && value.endsWith(']')) {
      listKey = undefined;
      attributes.set(
        key,
        value
          .slice(1, -1)
          .split(',')
          .map((part: string): string => unquote(part.trim()))
          .filter((part: string): boolean => part !== ''),
      );
    } else {
      listKey = undefined;
      attributes.set(key, unquote(value));
    }
  }
  return { attributes, body: source.slice(match[0].length) };
}

function unquote(value: string): string {
  const quoted: RegExpExecArray | null = /^(["'])(.*)\1$/.exec(value);
  return quoted?.[2] ?? value;
}
