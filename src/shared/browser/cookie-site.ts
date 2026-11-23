/**
 * A site (its registrable domain, such as `bbc.co.uk`) and how many cookies the browser keeps for it.
 */
export interface CookieSite {
  readonly site: string;
  readonly cookies: number;
}
