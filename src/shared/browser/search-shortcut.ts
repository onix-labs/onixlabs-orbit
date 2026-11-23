/**
 * A short word that searches one site from the address bar: `w cats` searches Wikipedia for cats.
 */
export interface SearchShortcut {
  /** What is typed before a space, in lower case, such as `w`. */
  readonly keyword: string;
  /** The site's name, as the suggestion says it. */
  readonly name: string;
  /** The site's search page, with `%s` where the words go. */
  readonly url: string;
}
