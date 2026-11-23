/**
 * What the page's context menu needs to know about the window the page is in.
 */
export interface PageMenuContext {
  /** Whether Orbit is a released build; Inspect is only offered when not. */
  readonly isPackaged: boolean;
  /** Whether the user turned the developer tools on in Settings, which offers Inspect even then. */
  readonly allowsDeveloperTools?: boolean | undefined;
  /** Whether the window is private, where a new window is already private. */
  readonly isPrivate: boolean;
  /** The platform, for the shortcuts. */
  readonly platform: string;
}
