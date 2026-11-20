/**
 * A file's YAML front matter, as far as notes need it, and the text after it.
 */
export interface FrontMatter {
  /** Keys in lower case; a value is a string or, for YAML lists, an array of strings. */
  readonly attributes: ReadonlyMap<string, string | ReadonlyArray<string>>;
  readonly body: string;
}
