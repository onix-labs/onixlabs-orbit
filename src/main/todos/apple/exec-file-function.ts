import type { ExecFileOptions } from './exec-file-options';
import type { ExecFileOutput } from './exec-file-output';

/**
 * Runs a program directly (never through a shell) and waits for it.
 */
export type ExecFileFunction = (
  file: string,
  args: ReadonlyArray<string>,
  options: ExecFileOptions,
) => Promise<ExecFileOutput>;
