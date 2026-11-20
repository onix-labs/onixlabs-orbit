import { execFile } from 'node:child_process';

import type { ExecFileOptions } from './exec-file-options';
import type { ExecFileOutput } from './exec-file-output';
import { ExecFileFailedError } from './exec-file-failed-error';

/**
 * Runs a program with Node's `execFile`: no shell, so arguments are never interpreted, and the
 * main process's event loop keeps running while it works.
 * @param file The program.
 * @param args Its arguments.
 * @param options Its limits.
 * @returns Returns what it printed.
 */
export async function runExecFile(
  file: string,
  args: ReadonlyArray<string>,
  options: ExecFileOptions,
): Promise<ExecFileOutput> {
  return new Promise<ExecFileOutput>(
    (resolve: (output: ExecFileOutput) => void, reject: (error: ExecFileFailedError) => void): void => {
      execFile(
        file,
        [...args],
        { timeout: options.timeout, maxBuffer: options.maxBuffer, encoding: 'utf8', windowsHide: true, shell: false },
        (error: Error | null, stdout: string, stderr: string): void => {
          if (error === null) {
            resolve({ stdout, stderr });
          } else {
            reject(new ExecFileFailedError(`${file} failed.`, stderr, { cause: error }));
          }
        },
      );
    },
  );
}
