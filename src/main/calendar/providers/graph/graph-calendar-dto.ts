/**
 * The fields of Graph's `calendar` that Orbit reads.
 */
export interface GraphCalendarDto {
  readonly id: string;
  readonly name?: string | null | undefined;
  readonly hexColor?: string | null | undefined;
  readonly color?: string | null | undefined;
  readonly canEdit?: boolean | null | undefined;
  readonly isDefaultCalendar?: boolean | null | undefined;
}
