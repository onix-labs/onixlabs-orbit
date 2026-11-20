import type { MarkdownCommand } from './markdown-command';

/**
 * A button on the editor's formatting toolbar.
 */
export interface EditorTool {
  readonly command: MarkdownCommand;
  readonly icon: string;
  readonly label: string;
  /** The shortcut, as shown in the tooltip. */
  readonly shortcut: string;
}
