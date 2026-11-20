import type { ExecFileFunction } from './exec-file-function';
import type { ExecFileOutput } from './exec-file-output';
import { JxaRunner } from './jxa-runner';
import { runExecFile } from './run-exec-file';

const osascript: string = '/usr/bin/osascript';

/**
 * {@link JxaRunner} through `osascript -l JavaScript`, run with `execFile` and never a shell.
 */
export class OsascriptJxaRunner extends JxaRunner {
  public constructor(private readonly execFile: ExecFileFunction = runExecFile) {
    super();
  }

  public async run(script: string, input: unknown): Promise<string> {
    const output: ExecFileOutput = await this.execFile(
      osascript,
      ['-l', 'JavaScript', '-e', script, JSON.stringify(input)],
      { timeout: 60_000, maxBuffer: 32 * 1024 * 1024 },
    );
    return output.stdout;
  }
}
