import { extname, isAbsolute } from 'node:path';

import type { AppLogger } from '../logging/app-logger';
import type { IncomingFileHandler } from './incoming-file-handler';

/** Longer than any real path; a longer one is refused rather than cut. */
export const maximumIncomingFileLength: number = 4096;
/** Files kept while Orbit starts; more than a person opens in that time. */
const mostWaiting: number = 20;

/**
 * The files the user opens with Orbit from outside it (an `.html` file opened from Finder, or dropped
 * on Orbit's icon in the Dock), however they arrive: macOS's `open-file`, or the command line of a
 * launch. Each part takes the kinds of file it opens by extension (`handle`); a file no part takes,
 * a path that isn't absolute, or one with odd characters in it is refused and logged. Files that
 * arrive while Orbit starts wait until it is `ready`, so they open in the window it opens.
 *
 * Everything from outside is untrusted: a part still checks each file it is given.
 */
export class IncomingFiles {
  private readonly handlers: Map<string, IncomingFileHandler> = new Map<string, IncomingFileHandler>();
  private readonly waiting: Array<string> = [];
  private readonly waitingArguments: Array<string> = [];
  private isReady: boolean = false;

  public constructor(private readonly logger: AppLogger) {}

  /**
   * Takes the files with some extensions.
   * @param extensions The extensions, such as `.html`.
   * @param handler Receives each file's path.
   */
  public handle(extensions: ReadonlyArray<string>, handler: IncomingFileHandler): void {
    for (const extension of extensions) {
      const key: string = extension.toLowerCase();
      if (this.handlers.has(key)) {
        throw new Error(`Files ending ${key} are already handled.`);
      }
      this.handlers.set(key, handler);
    }
  }

  /** Orbit has started and opened its window: files go to their parts from now on. */
  public ready(): void {
    this.isReady = true;
    const paths: ReadonlyArray<string> = [...this.filesIn(this.waitingArguments.splice(0)), ...this.waiting.splice(0)];
    for (const path of paths.slice(0, mostWaiting)) {
      this.dispatch(path);
    }
  }

  /**
   * A file arrived from outside.
   * @param path The file's path.
   */
  public receive(path: string): void {
    if (!this.isReady) {
      if (this.waiting.length < mostWaiting) {
        this.waiting.push(path);
      }
      return;
    }
    this.dispatch(path);
  }

  /**
   * Takes the files from a launch's command line: the arguments that are absolute paths with an
   * extension a part takes (never switches, which start with `-`, nor Orbit's own program). Before
   * Orbit is ready the parts have yet to say what they take, so the command line waits whole.
   * @param argv The command line, without the program.
   * @returns Returns how many files were found, or 0 while the command line waits.
   */
  public receiveArguments(argv: ReadonlyArray<string>): number {
    if (!this.isReady) {
      this.waitingArguments.push(...argv);
      return 0;
    }
    const files: ReadonlyArray<string> = this.filesIn(argv);
    for (const file of files) {
      this.dispatch(file);
    }
    return files.length;
  }

  private filesIn(argv: ReadonlyArray<string>): ReadonlyArray<string> {
    return argv.filter(
      (argument: string): boolean =>
        !argument.startsWith('-') && isAbsolute(argument) && this.handlers.has(extname(argument).toLowerCase()),
    );
  }

  private dispatch(path: string): void {
    const handler: IncomingFileHandler | undefined = this.handlerFor(path);
    if (handler === undefined) {
      this.logger.warn('app', `Refused a file from outside Orbit: ${path.slice(0, 200)}`);
      return;
    }
    try {
      handler(path);
    } catch (error: unknown) {
      this.logger.warn('app', 'Could not open a file from outside Orbit.', error);
    }
  }

  private handlerFor(path: string): IncomingFileHandler | undefined {
    // Control characters (a NUL above all) have no place in a path a person opened.
    if (path.length > maximumIncomingFileLength || !isAbsolute(path) || /[\u0000-\u001f\u007f]/.test(path)) {
      return undefined;
    }
    return this.handlers.get(extname(path).toLowerCase());
  }
}
