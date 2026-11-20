import type { SmartListKind } from '@shared/todos/smart-list-kind';

/**
 * How the sidebar shows a smart list.
 */
export interface SmartListEntry {
  readonly kind: SmartListKind;
  readonly label: string;
  readonly icon: string;
  /** What the list says when it is empty. */
  readonly emptyText: string;
}
