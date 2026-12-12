/**
 * How much of an article has been taken so far, and where its pictures' addresses are resolved
 * from (`undefined` when pictures were not asked for).
 */
export interface ArticleBudget {
  characters: number;
  pictures: number;
  readonly base: string | undefined;
}
