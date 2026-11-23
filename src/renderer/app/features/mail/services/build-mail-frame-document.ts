import type { FrameLook } from './frame-look';
import type { SanitizedMail } from './sanitized-mail';

// A message is designed for a white page, as every mail app shows it; these colours belong to the
// message's own document, which cannot see Orbit's Pebble tokens.
const baseStyles: string = [
  'html { color-scheme: light; }',
  'body { margin: 16px; color: #212529; background: #ffffff; font: 14px/1.5 system-ui, sans-serif; overflow-wrap: anywhere; }',
  'img { max-width: 100%; height: auto; }',
  'img[data-orbit-held] { display: inline-block; min-width: 1em; min-height: 1em; background: #e9ecef; }',
  'a[data-orbit-href] { color: #0b5cad; text-decoration: underline; cursor: pointer; }',
  ':focus, :focus-visible { outline: none; }',
  'pre { white-space: pre-wrap; }',
  'details.orbit-quoted > summary { color: #6c757d; font-size: 12px; cursor: pointer; margin: 8px 0; }',
].join('\n');

// A plain message in dark colours: the sender's text colours give way, as they were chosen for white.
const darkStyles: string = [
  'html { color-scheme: dark; }',
  'body { color: #e3e5e8; background: #1d2125; }',
  'body *:not(a) { color: inherit !important; background-color: transparent !important; border-color: #3a4048 !important; }',
  'a[data-orbit-href] { color: #8ab4f8; }',
  'img[data-orbit-held] { background: #2c3238; }',
  'details.orbit-quoted > summary { color: #9aa1a9; }',
].join('\n');

/**
 * Builds the document the reading pane's sandboxed frame shows. Its own content security policy
 * allows no scripts, no connections, no fonts or frames from anywhere and pictures only from the
 * message itself (or over HTTPS once the user allows them); no referrer is ever sent.
 * @param mail The sanitised message.
 * @param allowRemoteImages Whether remote pictures may load.
 * @param look Dark or as sent, and how large; as sent and full size by default.
 * @returns Returns the document, for the frame's `srcdoc`.
 */
export function buildMailFrameDocument(
  mail: SanitizedMail,
  allowRemoteImages: boolean,
  look: FrameLook = { isDark: false, zoom: 1 },
): string {
  const zoom: number = Math.min(2, Math.max(0.5, look.zoom));
  const lookStyles: string = [look.isDark ? darkStyles : '', zoom === 1 ? '' : `html { zoom: ${String(zoom)}; }`].join(
    '\n',
  );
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
    `<style>${lookStyles}</style>`,
    `</head><body>${mail.body}</body></html>`,
  ].join('');
}
