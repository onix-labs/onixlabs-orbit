import { plainTextOf } from './plain-text-of';

const wordPattern: RegExp = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

/**
 * Counts the words in a note, ignoring its Markdown.
 * @param body The Markdown source.
 * @returns Returns the number of words.
 */
export function countWords(body: string): number {
  return plainTextOf(body).match(wordPattern)?.length ?? 0;
}
