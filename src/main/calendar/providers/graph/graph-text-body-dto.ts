/**
 * Graph's `itemBody`.
 */
export interface GraphTextBodyDto {
  /** `html` or `text`. */
  readonly contentType?: string | null | undefined;
  readonly content?: string | null | undefined;
}
