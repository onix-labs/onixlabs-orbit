import type { SanitizedMail } from './sanitized-mail';

// A message is designed for a white page, as every mail app shows it; these colours belong to the
// message's own document, which cannot see Orbit's Pebble tokens.
const baseStyles: string = [
  'html { color-scheme: light; }',
  'body { margin: 16px; color: #212529; background: #ffffff; font: 14px/1.5 system-ui, sans-serif; overflow-wrap: anywhere; }',
  'img { max-width: 100%; height: auto; }',
  'img[data-orbit-held] { display: inline-block; min-width: 1em; min-height: 1em; background: #e9ecef; }',
  'a[data-orbit-href] { color: #0b5cad; text-decoration: underline; cursor: pointer; }',
  'a[data-orbit-href]:focus-visible { outline: 2px solid #0b5cad; outline-offset: 2px; }',
  'pre { white-space: pre-wrap; }',
].join('\n');

/**
 * Builds the document the reading pane's sandboxed frame shows. Its own content security policy
 * allows no scripts, no connections, no fonts or frames from anywhere and pictures only from the
 * message itself (or over HTTPS once the user allows them); no referrer is ever sent.
 * @param mail The sanitised message.
 * @param allowRemoteImages Whether remote pictures may load.
 * @returns Returns the document, for the frame's `srcdoc`.
 */
export function buildMailFrameDocument(mail: SanitizedMail, allowRemoteImages: boolean): string {
  const images: string = allowRemoteImages ? 'data: https:' : 'data:';
  const policy: string = `default-src 'none'; img-src ${images}; style-src 'unsafe-inline'; font-src data:; form-action 'none'; base-uri 'none'`;
  // A style sheet cannot end its own element, so nothing in it can add markup to the document.
  const styles: string = mail.styles.replace(/<\/style/gi, '<\\/style');
  return [
    '<!doctype html><html><head><meta charset="utf-8">',
    `<meta http-equiv="Content-Security-Policy" content="${policy}">`,
    '<meta name="referrer" content="no-referrer">',
    `<style>${baseStyles}</style>`,
    `<style>${styles}</style>`,
    `</head><body>${mail.body}</body></html>`,
  ].join('');
}
