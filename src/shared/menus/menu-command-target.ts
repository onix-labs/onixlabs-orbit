/**
 * Where in Orbit a menu command goes: a top-level route and its query.
 */
export interface MenuCommandTarget {
  readonly path: string;
  readonly query: Readonly<Record<string, string>>;
}
