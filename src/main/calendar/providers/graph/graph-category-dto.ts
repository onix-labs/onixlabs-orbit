/**
 * The fields of Graph's `outlookCategory` that Orbit reads.
 */
export interface GraphCategoryDto {
  readonly displayName: string;
  /** `preset0` to `preset24`, or `none`. */
  readonly color?: string | null | undefined;
}
