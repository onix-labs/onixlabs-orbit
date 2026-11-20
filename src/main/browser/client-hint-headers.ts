/**
 * The low-entropy client hints Chromium sends with every secure request.
 */
export interface ClientHintHeaders {
  readonly 'Sec-CH-UA': string;
  readonly 'Sec-CH-UA-Mobile': string;
  readonly 'Sec-CH-UA-Platform': string;
}
