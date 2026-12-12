/**
 * How many tokens a family of models reads at once, by the start of its names.
 */
export interface FamilyContextWindow {
  readonly prefix: string;
  readonly tokens: number;
}
