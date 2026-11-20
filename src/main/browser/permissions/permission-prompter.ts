import type { PermissionDecision } from '@shared/browser/permission-decision';
import type { SitePermission } from '@shared/browser/site-permission';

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
}
