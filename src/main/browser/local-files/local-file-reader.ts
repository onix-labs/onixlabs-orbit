/** What serving local files needs of the disk, so tests can stand in for it. */
export interface LocalFileReader {
  /** The path with every link followed, or `undefined` when there is no such file. */
  realPath(path: string): Promise<string | undefined>;
  /** Whether the path is a plain file (not a folder). */
  isFile(path: string): Promise<boolean>;
  /** The file, as a response. */
  read(path: string): Promise<Response>;
}
