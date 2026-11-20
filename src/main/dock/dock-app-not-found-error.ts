/**
 * A request named a docked app that is not in the dock, perhaps because another window removed it.
 */
export class DockAppNotFoundError extends Error {
  public constructor(appId: string) {
    super(`No docked app has the id ${appId}.`);
    this.name = 'DockAppNotFoundError';
  }
}
