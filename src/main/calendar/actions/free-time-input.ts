/**
 * The input of `calendar.find-free-time`.
 */
export interface FreeTimeInput {
  readonly start: string;
  readonly end: string;
  readonly durationMinutes: number;
  readonly workingHoursOnly: boolean;
}
