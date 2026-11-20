import { taskPattern } from './task-pattern';

/**
 * Ticks or unticks the nth checklist item of a note, counting as a Markdown renderer does: from
 * the top, skipping code blocks.
 * @param body The Markdown source.
 * @param index The item's position among the note's checklist items, from 0.
 * @returns Returns the new source, or the same source when there is no such item.
 */
export function toggleTask(body: string, index: number): string {
  const lines: Array<string> = body.split('\n');
  let inFence: boolean = false;
  let seen: number = 0;
  for (let at: number = 0; at < lines.length; at++) {
    const line: string = lines[at] ?? '';
    if (/^\s*(`{3,}|~{3,})/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence || !taskPattern.test(line)) {
      continue;
    }
    if (seen === index) {
      lines[at] = line.replace(
        taskPattern,
        (_match: string, before: string, mark: string, after: string): string =>
          `${before}${mark === ' ' ? 'x' : ' '}${after}`,
      );
      return lines.join('\n');
    }
    seen++;
  }
  return body;
}
