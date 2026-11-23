/**
 * Older messages the pretend inbox carries, for trying a long mailbox: `ORBIT_PRETEND_OLDER_MAIL`,
 * honoured only unpackaged (the end-to-end tests set it), at most 20,000.
 * @param isPackaged Whether this is a packaged build.
 * @returns Returns how many.
 */
export function pretendOlderCount(isPackaged: boolean): number {
  const asked: number = Number.parseInt(process.env['ORBIT_PRETEND_OLDER_MAIL'] ?? '', 10);
  return isPackaged || !Number.isFinite(asked) ? 0 : Math.min(20_000, Math.max(0, asked));
}
