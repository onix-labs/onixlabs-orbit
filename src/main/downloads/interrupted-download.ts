/**
 * What a session needs to carry on a download an earlier run of Orbit left unfinished.
 */
export interface InterruptedDownload {
  /** The partial file, which is also where the finished file ends up. */
  readonly path: string;
  readonly urlChain: ReadonlyArray<string>;
  readonly mimeType: string;
  /** How much of the file is already on disk. */
  readonly offset: number;
  /** The size of the whole file. */
  readonly length: number;
  readonly lastModified: string;
  readonly eTag: string;
  /** When the download first started, in milliseconds since the epoch. */
  readonly startedAt: number;
}
