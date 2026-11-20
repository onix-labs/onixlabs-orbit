/**
 * What is known about a file without reading it.
 */
export interface FileStats {
  readonly size: number;
  readonly isDirectory: boolean;
  readonly createdAt: Date;
  readonly modifiedAt: Date;
}
