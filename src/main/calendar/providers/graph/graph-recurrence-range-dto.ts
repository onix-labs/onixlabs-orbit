/**
 * A Graph `recurrenceRange`: `noEnd`, `endDate` or `numbered`.
 */
export interface GraphRecurrenceRangeDto {
  readonly type: string;
  readonly startDate?: string | null | undefined;
  readonly endDate?: string | null | undefined;
  readonly numberOfOccurrences?: number | null | undefined;
  readonly recurrenceTimeZone?: string | null | undefined;
}
