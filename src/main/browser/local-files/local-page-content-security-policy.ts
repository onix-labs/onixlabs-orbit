/**
 * The content security policy every local file is served with. The packaged app has Electron's
 * `GrantFileProtocolExtraPrivileges` fuse off, so Chromium already stops a `file:` page fetching
 * other files there; run from source the fuse is on and Electron would let it. Either way a page
 * may not fetch anything at all (`connect-src 'none'`), nor
 * frame, embed or start workers on local files: it can show the files beside it (pictures, styles,
 * scripts, fonts, sound and video) and anything from the web, but not read them, so it has nothing
 * of the disk's to send anywhere.
 */
export const localPageContentSecurityPolicy: string = [
  "default-src 'none'",
  "script-src file: http: https: 'unsafe-inline' 'unsafe-eval'",
  "style-src file: http: https: 'unsafe-inline'",
  'img-src file: http: https: data: blob:',
  'font-src file: http: https: data:',
  'media-src file: http: https: data: blob:',
  'frame-src http: https:',
  "connect-src 'none'",
  "worker-src 'none'",
  "object-src 'none'",
  "form-action 'none'",
].join('; ');
