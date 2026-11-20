/**
 * A value SQLite can store. `null` is SQLite's own absence and is converted at the storage boundary.
 */
export type SqliteValue = string | number | bigint | Uint8Array | null;
