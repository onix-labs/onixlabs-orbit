import { execFile } from 'node:child_process';
import { access, constants } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import { app } from 'electron';

import { releaseVersionPattern } from './release-version-pattern';
import { UpdateSupport } from './update-support';
import { UpdateSupportCheck } from './update-support-check';

/** ONIXLABS LIMITED, as Apple knows it; the release workflow checks releases for the same one. */
const teamId: string = '66F8GTCBT9';
const codesignTimeout: number = 20_000;

/**
 * {@link UpdateSupportCheck} for the packaged Mac app. Who signed it is only read here, to avoid
 * pointless downloads: whether an update may go in is decided by Electron's updater, which refuses
 * one not signed as this app is.
 */
export class MacUpdateSupportCheck extends UpdateSupportCheck {
  public async check(): Promise<UpdateSupport> {
    if (process.platform !== 'darwin' || !app.isPackaged) {
      return UpdateSupport.NotARelease;
    }
    // …/Orbit.app/Contents/MacOS/Orbit
    const bundle: string = resolve(app.getPath('exe'), '..', '..', '..');
    if (!(await this.isSignedByOnixLabs(bundle))) {
      return UpdateSupport.NotARelease;
    }
    if (!releaseVersionPattern.test(app.getVersion())) {
      return UpdateSupport.TestVersion;
    }
    const problems: ReadonlyArray<string | undefined> = [
      await this.writeProblem(bundle),
      await this.writeProblem(dirname(bundle)),
    ];
    // Straight from the disk image, or from Downloads (macOS then runs a read-only copy).
    if (problems.includes('EROFS')) {
      return UpdateSupport.ReadOnly;
    }
    return problems.every((problem: string | undefined): boolean => problem === undefined)
      ? UpdateSupport.Supported
      : UpdateSupport.NeedsPassword;
  }

  private async isSignedByOnixLabs(bundle: string): Promise<boolean> {
    return new Promise<boolean>((resolveSigned: (isSigned: boolean) => void): void => {
      execFile(
        '/usr/bin/codesign',
        ['--display', '--verbose=2', bundle],
        { timeout: codesignTimeout },
        (error: Error | null, _stdout: string, stderr: string): void => {
          resolveSigned(error === null && stderr.split('\n').includes(`TeamIdentifier=${teamId}`));
        },
      );
    });
  }

  /** Why a place can't be written to (`EROFS`, `EACCES`), or `undefined` when it can. */
  private async writeProblem(path: string): Promise<string | undefined> {
    try {
      await access(path, constants.W_OK);
      return undefined;
    } catch (error: unknown) {
      return error instanceof Error && 'code' in error && typeof error.code === 'string' ? error.code : 'unknown';
    }
  }
}
