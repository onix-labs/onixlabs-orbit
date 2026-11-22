import type { WebPreferences } from 'electron';

/**
 * How every web page Orbit shows (a tab, a docked app) is run: sandboxed, isolated from any
 * preload, without Node or `<webview>`, with web security on. `plugins` switches on Chromium's
 * built-in PDF viewer, its only plugin (Electron has no others); it runs in its own sandboxed
 * extension frame and loosens nothing else.
 * @param preload A preload for the page's own world, for docked apps only; browser tabs have none.
 * @returns Returns the page's web preferences, all but its session.
 */
export function pageWebPreferences(preload: string | undefined): WebPreferences {
  return {
    sandbox: true,
    contextIsolation: true,
    nodeIntegration: false,
    nodeIntegrationInSubFrames: false,
    nodeIntegrationInWorker: false,
    webviewTag: false,
    webSecurity: true,
    allowRunningInsecureContent: false,
    experimentalFeatures: false,
    safeDialogs: true,
    spellcheck: true,
    plugins: true,
    ...(preload === undefined ? {} : { preload }),
  };
}
