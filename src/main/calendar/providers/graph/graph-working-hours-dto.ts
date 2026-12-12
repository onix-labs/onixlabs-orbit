import type { GraphWorkingHoursZoneDto } from './graph-working-hours-zone-dto';

/**
 * Graph's `workingHours`: days, times as `HH:MM:SS.fffffff`, and a Windows or IANA zone name.
 */
export interface GraphWorkingHoursDto {
  readonly daysOfWeek?: ReadonlyArray<string> | null | undefined;
  readonly startTime?: string | null | undefined;
  readonly endTime?: string | null | undefined;
  readonly timeZone?: GraphWorkingHoursZoneDto | null | undefined;
}
