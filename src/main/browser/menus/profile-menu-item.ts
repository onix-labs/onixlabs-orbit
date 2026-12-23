const prefix: string = 'open-profile:';

/**
 * The browser menu's line that opens a window in a profile.
 * @param profileId The profile.
 * @returns Returns the line's id.
 */
export function profileMenuItem(profileId: string): string {
  return `${prefix}${profileId}`;
}

/**
 * The profile a chosen line of the browser's menu opens a window in.
 * @param choice The line's id.
 * @returns Returns the profile's id, or `undefined` for any other line.
 */
export function profileOfMenuItem(choice: string | undefined): string | undefined {
  return choice?.startsWith(prefix) === true ? choice.slice(prefix.length) : undefined;
}
