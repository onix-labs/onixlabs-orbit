/**
 * The time zone the computer is set to.
 * @returns Returns an IANA time zone, or `UTC` when the runtime cannot tell.
 */
export function systemTimeZone(): string {
  const zone: string = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return zone === '' ? 'UTC' : zone;
}
