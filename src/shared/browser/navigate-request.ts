import type { TabId } from './tab-id';

/**
 * A request to go somewhere in one tab. The input is what the user typed: an address, something
 * that looks like one, or words to search for.
 */
export interface NavigateRequest {
  readonly tabId: TabId;
  readonly input: string;
}
