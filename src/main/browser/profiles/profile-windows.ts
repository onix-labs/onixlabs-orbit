/**
 * What the profiles need of the browser's windows.
 */
export interface ProfileWindows {
  /** The profile of the window a page is in; the first profile's for one that has none. */
  profileOf(senderId: number): string;
  openWindow(isPrivate: boolean, profileId: string): void;
  /**
   * Closes every window of a profile, private ones too, and forgets those it could reopen.
   * @returns Returns `false` when one stayed open.
   */
  closeProfile(profileId: string): Promise<boolean>;
  /** Tells every window the profiles there are, and its own. */
  tellProfiles(): void;
}
