import type { QuickAddReminder } from './quick-add-reminder';
import type { RepeatRule } from './repeat-rule';
import type { TodoDue } from './todo-due';
import type { TodoPriority } from './todo-priority';

/**
 * What quick add understood from a line: the title that is left, and any due day, repeat,
 * priority, flag, tags, reminder and list it found.
 */
export interface QuickAddResult {
  readonly title: string;
  readonly due?: TodoDue | undefined;
  readonly repeat?: RepeatRule | undefined;
  readonly priority?: TodoPriority | undefined;
  readonly isFlagged: boolean;
  readonly tags: ReadonlyArray<string>;
  /** A "remind me" phrase, if there was one. */
  readonly reminder?: QuickAddReminder | undefined;
  /** The name of the list a `/list` token named, as the list has it. */
  readonly list?: string | undefined;
}
