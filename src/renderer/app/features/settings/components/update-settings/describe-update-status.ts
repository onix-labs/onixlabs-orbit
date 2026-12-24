import { UpdateStage } from '@shared/updates/update-stage';
import type { UpdateStatus } from '@shared/updates/update-status';

/**
 * Says how Orbit's updates stand, in a sentence or two.
 * @param status How they stand.
 * @returns Returns the words.
 */
export function describeUpdateStatus(status: UpdateStatus): string {
  const version: string = status.version ?? 'a newer version';
  switch (status.stage) {
    case UpdateStage.Idle:
      return 'Orbit hasn’t looked for a newer version since it opened.';
    case UpdateStage.Checking:
      return 'Looking for a newer version…';
    case UpdateStage.UpToDate:
      return status.checkedAt === undefined
        ? 'This is the newest version.'
        : `This is the newest version. Last checked ${new Date(status.checkedAt).toLocaleString(undefined, {
            dateStyle: 'medium',
            timeStyle: 'short',
          })}.`;
    case UpdateStage.Available:
      return `Orbit ${version} is out. Your Mac will ask for an administrator’s password to put it in.`;
    case UpdateStage.Downloading:
      return `Downloading Orbit ${version}. You can carry on meanwhile.`;
    case UpdateStage.Ready:
      return `Orbit ${version} is ready. It goes in when you next quit Orbit, or restart to have it now.`;
    case UpdateStage.Failed:
    case UpdateStage.Unavailable:
      return status.problem ?? 'Orbit couldn’t update itself.';
  }
}
