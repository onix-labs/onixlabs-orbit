import { execFile } from 'node:child_process';

import { NotesError } from '../../notes-error';
import { NotesScriptRunner } from './notes-script-runner';

const osascript: string = '/usr/bin/osascript';

/**
 * {@link NotesScriptRunner} through `osascript -l JavaScript`, run with `execFile` and never a
 * shell. macOS asks the user, once, whether Orbit may control Notes; a refusal fails the script.
 */
export class OsascriptNotesScriptRunner extends NotesScriptRunner {
  public async run(script: string, input: unknown): Promise<string> {
    return new Promise<string>((resolve: (output: string) => void, reject: (error: NotesError) => void): void => {
      execFile(
        osascript,
        ['-l', 'JavaScript', '-e', script, JSON.stringify(input)],
        { timeout: 300_000, maxBuffer: 256 * 1024 * 1024, encoding: 'utf8', windowsHide: true, shell: false },
        (error: Error | null, stdout: string): void => {
          if (error === null) {
            resolve(stdout);
          } else {
            reject(new NotesError('Apple Notes could not be read.', { cause: error }));
          }
        },
      );
    });
  }
}
