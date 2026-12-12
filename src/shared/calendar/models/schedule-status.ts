/**
 * Whether Orbit could see someone's free and busy times.
 */
export enum ScheduleStatus {
  Known = 'known',
  /** Another organisation, a calendar not shared, or a service that can't say: never shown as free. */
  Unknown = 'unknown',
}
