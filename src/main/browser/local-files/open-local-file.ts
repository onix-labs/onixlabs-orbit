import type { AppLogger } from '../../logging/app-logger';
import type { BrowserWindows } from '../browser-windows';

/**
 * Opens a local file handed to Orbit from outside in a tab, logging what can't be opened.
 * @param windows The browser's windows.
 * @param url The file's `file:` address.
 * @param logger Where a refusal or failure is logged.
 */
export async function openLocalFile(windows: BrowserWindows, url: string, logger: AppLogger): Promise<void> {
  try {
    if (!(await windows.openLocalFile(url))) {
      logger.warn('browser', `Refused a file from outside Orbit: ${url.slice(0, 200)}`);
    }
  } catch (error: unknown) {
    logger.warn('browser', 'Could not open a file from outside Orbit.', error);
  }
}
