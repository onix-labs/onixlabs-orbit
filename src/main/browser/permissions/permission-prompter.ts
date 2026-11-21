import type { PermissionDecision } from '@shared/browser/permission-decision';
import type { SitePermission } from '@shared/browser/site-permission';

import type { ScreenSource } from './screen-source';

/**
 * Asks the user whether a site may have a permission, in the window of the page that asked.
 */
export abstract class PermissionPrompter {
  /**
   * @param contentsId The page that asked.
   * @param origin The site.
   * @param permissions What it asked for.
   * @returns Returns the answer, or `undefined` when the prompt was dismissed or could not be shown.
   */
  public abstract ask(
    contentsId: number,
    origin: string,
    permissions: ReadonlyArray<SitePermission>,
  ): Promise<PermissionDecision | undefined>;

  /**
   * Asks which screen or window a site may be shown.
   * @param contentsId The page that asked.
   * @param site The site, as the user is told it.
   * @param sources What could be shared.
   * @returns Returns the id of the source chosen, or `undefined` when the user shared nothing.
   */
  public abstract chooseScreen(
    contentsId: number,
    site: string,
    sources: ReadonlyArray<ScreenSource>,
  ): Promise<string | undefined>;

  /**
   * Asks whether a site may share a screen or window, before the system's own picker asks which.
   * @param contentsId The page that asked.
   * @param site The site, as the user is told it.
   * @returns Returns whether the user said it may.
   */
  public abstract confirmScreenShare(contentsId: number, site: string): Promise<boolean>;
}
