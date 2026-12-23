/**
 * Changes a note's text line by line, leaving code (fenced blocks and `inline`) exactly as it is.
 * @param body The Markdown source.
 * @param change Answers the new text for a run of text outside code, given the whole line it is on.
 * @returns Returns the new source.
 */
export function mapOutsideCode(body: string, change: (text: string, line: string) => string): string {
  let inFence: boolean = false;
  return body
    .split('\n')
    .map((line: string): string => {
      if (/^\s*(`{3,}|~{3,})/.test(line)) {
        inFence = !inFence;
        return line;
      }
      if (inFence) {
        return line;
      }
      return line
        .split(/(`[^`]*`)/)
        .map((part: string): string => (part.startsWith('`') ? part : change(part, line)))
        .join('');
    })
    .join('\n');
}
