import { MarkdownCommand } from './markdown-command';

/**
 * The formatting command a key press asks for: ⌘B bold, ⌘I italic, ⌘K link, ⌘E code, ⌘⇧X
 * strikethrough, ⌘⌥1–3 headings, ⌘⇧7 numbers, ⌘⇧8 bullets, ⌘⇧9 checklist, ⌘⇧. quote
 * (Ctrl in place of ⌘ off the Mac).
 * @param event The key press.
 * @returns Returns the command, or `undefined` for any other key.
 */
export function commandForShortcut(event: KeyboardEvent): MarkdownCommand | undefined {
  if (!(event.metaKey || event.ctrlKey)) {
    return undefined;
  }
  const key: string = event.code;
  if (event.altKey) {
    return new Map<string, MarkdownCommand>([
      ['Digit1', MarkdownCommand.Heading1],
      ['Digit2', MarkdownCommand.Heading2],
      ['Digit3', MarkdownCommand.Heading3],
    ]).get(key);
  }
  if (event.shiftKey) {
    return new Map<string, MarkdownCommand>([
      ['KeyX', MarkdownCommand.Strikethrough],
      ['Digit7', MarkdownCommand.NumberedList],
      ['Digit8', MarkdownCommand.BulletList],
      ['Digit9', MarkdownCommand.Checklist],
      ['Period', MarkdownCommand.Quote],
      ['KeyC', MarkdownCommand.CodeBlock],
    ]).get(key);
  }
  return new Map<string, MarkdownCommand>([
    ['KeyB', MarkdownCommand.Bold],
    ['KeyI', MarkdownCommand.Italic],
    ['KeyK', MarkdownCommand.Link],
    ['KeyE', MarkdownCommand.InlineCode],
  ]).get(key);
}
