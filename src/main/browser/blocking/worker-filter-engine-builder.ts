import { Worker } from 'node:worker_threads';

import { FilterEngineBuilder } from './filter-engine-builder';

/** Longer than building the engine takes on any Mac; a thread that takes longer is given up on. */
const timeoutMs: number = 60_000;

/**
 * {@link FilterEngineBuilder} on a thread of its own (`filter-engine-worker.js`), so building the
 * engine never holds up the main process. Each build has a fresh thread, ended when it answers.
 */
export class WorkerFilterEngineBuilder extends FilterEngineBuilder {
  /**
   * @param workerPath Where the thread's script is.
   */
  public constructor(private readonly workerPath: string) {
    super();
  }

  public async build(lists: ReadonlyArray<string>): Promise<Uint8Array> {
    const worker: Worker = new Worker(this.workerPath);
    try {
      return await new Promise<Uint8Array>((resolve: (engine: Uint8Array) => void, reject: (error: Error) => void) => {
        const timer: ReturnType<typeof setTimeout> = setTimeout((): void => {
          reject(new Error('Building the blocking engine took too long.'));
        }, timeoutMs);
        worker.once('message', (message: unknown): void => {
          clearTimeout(timer);
          if (message instanceof Uint8Array) {
            resolve(message);
          } else {
            reject(new Error('The filter lists’ thread answered with something else.'));
          }
        });
        worker.once('error', (error: Error): void => {
          clearTimeout(timer);
          reject(error);
        });
        worker.postMessage([...lists]);
      });
    } finally {
      await worker.terminate();
    }
  }
}
