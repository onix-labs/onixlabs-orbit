import type { EditorCommands } from './editor-commands';

/**
 * One formatting change, done with the editor's commands.
 */
export type EditorCommand = (commands: EditorCommands) => void;
