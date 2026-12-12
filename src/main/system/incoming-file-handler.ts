/**
 * Receives a file the user opened with Orbit from outside it (from Finder, or dropped on its icon in
 * the Dock), of a kind a part takes.
 */
export type IncomingFileHandler = (path: string) => void;
