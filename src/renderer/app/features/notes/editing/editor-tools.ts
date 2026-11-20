import type { EditorTool } from './editor-tool';
import { MarkdownCommand } from './markdown-command';

/**
 * The formatting toolbar, in order. Groups are separated by `undefined`.
 */
export const editorTools: ReadonlyArray<EditorTool> = [
  { command: MarkdownCommand.Heading1, icon: 'h-1', label: 'Heading 1', shortcut: '⌘⌥1' },
  { command: MarkdownCommand.Heading2, icon: 'h-2', label: 'Heading 2', shortcut: '⌘⌥2' },
  { command: MarkdownCommand.Heading3, icon: 'h-3', label: 'Heading 3', shortcut: '⌘⌥3' },
  { command: MarkdownCommand.Bold, icon: 'bold', label: 'Bold', shortcut: '⌘B' },
  { command: MarkdownCommand.Italic, icon: 'italic', label: 'Italic', shortcut: '⌘I' },
  { command: MarkdownCommand.Strikethrough, icon: 'strikethrough', label: 'Strikethrough', shortcut: '⌘⇧X' },
  { command: MarkdownCommand.BulletList, icon: 'list', label: 'Bulleted list', shortcut: '⌘⇧8' },
  { command: MarkdownCommand.NumberedList, icon: 'list-numbers', label: 'Numbered list', shortcut: '⌘⇧7' },
  { command: MarkdownCommand.Checklist, icon: 'list-check', label: 'Checklist', shortcut: '⌘⇧9' },
  { command: MarkdownCommand.Quote, icon: 'quote', label: 'Quote', shortcut: '⌘⇧.' },
  { command: MarkdownCommand.InlineCode, icon: 'code', label: 'Code', shortcut: '⌘E' },
  { command: MarkdownCommand.CodeBlock, icon: 'source-code', label: 'Code block', shortcut: '⌘⇧C' },
  { command: MarkdownCommand.Link, icon: 'link', label: 'Link', shortcut: '⌘K' },
  { command: MarkdownCommand.Image, icon: 'photo', label: 'Image (or paste one)', shortcut: '' },
  { command: MarkdownCommand.Table, icon: 'table', label: 'Table', shortcut: '' },
  { command: MarkdownCommand.Rule, icon: 'separator-horizontal', label: 'Divider', shortcut: '' },
];
