import { ExternalOpener } from '../security/external-opener';

function consent(authorizeUrl: URL): URLSearchParams {
  return new URLSearchParams({ code: 'the-code', state: authorizeUrl.searchParams.get('state') ?? '' });
}

/**
 * Stands in for the user's browser in sign-in tests: remembers the sign-in page it was sent to,
 * and answers the way the user would (consent, decline, or a forged redirect).
 */
export class FakeBrowser extends ExternalOpener {
  public readonly opened: Array<string> = [];

  /**
   * @param answer Builds what the provider redirects back with, from the sign-in page's address.
   */
  public constructor(public answer: (authorizeUrl: URL) => URLSearchParams = consent) {
    super();
  }

  public async open(url: string): Promise<void> {
    this.opened.push(url);
    await Promise.resolve();
  }

  public callback(): URLSearchParams {
    const last: string | undefined = this.opened.at(-1);
    if (last === undefined) {
      throw new Error('The browser was never opened.');
    }
    return this.answer(new URL(last));
  }
}
