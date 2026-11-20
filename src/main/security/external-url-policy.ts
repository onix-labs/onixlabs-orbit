/**
 * Decides which links Orbit hands to the user's default browser: web addresses over HTTPS only, so
 * a page can never use Orbit to launch a local file or another app's URL scheme.
 */
export class ExternalUrlPolicy {
  public isAllowed(url: string): boolean {
    try {
      const parsed: URL = new URL(url);
      return parsed.protocol === 'https:' && parsed.username === '' && parsed.password === '';
    } catch {
      return false;
    }
  }
}
