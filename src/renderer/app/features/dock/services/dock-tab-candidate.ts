/**
 * The window's current browser tab, offered for docking.
 */
export interface DockTabCandidate {
  readonly name: string;
  readonly url: string;
  readonly iconUrl: string | undefined;
}
