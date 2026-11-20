import type { TodoLinkAccount } from '@shared/todos/todo-link-account';

/**
 * Whether a provider can be used now, and through which accounts.
 */
export interface TodoProviderAvailability {
  readonly isAvailable: boolean;
  readonly accounts: ReadonlyArray<TodoLinkAccount>;
  /** Why it is unavailable, or what to know before linking. */
  readonly note?: string | undefined;
}
