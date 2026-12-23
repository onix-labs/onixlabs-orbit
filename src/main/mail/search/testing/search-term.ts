/** One term of a service's search language: a word or phrase, or a property narrowed to a value. */
export interface SearchTerm {
  /** The property before the operator, or empty for words anywhere. */
  readonly property: string;
  readonly operator: string;
  readonly value: string;
}
