const domains: ReadonlyArray<string> = ['office.com', 'office365.com', 'outlook.com', 'microsoft.com', 'live.com'];

/**
 * Whether an upload session's address is Microsoft's own, so a file is never sent anywhere else
 * whatever an answer said.
 * @param address The address Graph gave.
 * @returns Returns `true` for an https address on one of Microsoft's mail domains.
 */
export function isMicrosoftUploadAddress(address: string): boolean {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return false;
  }
  const host: string = url.hostname.toLowerCase();
  return (
    url.protocol === 'https:' &&
    domains.some((domain: string): boolean => host === domain || host.endsWith(`.${domain}`))
  );
}
