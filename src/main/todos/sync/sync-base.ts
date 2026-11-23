/**
 * The fields of a to-do as they were when Orbit and a service last agreed on them (after the last
 * pull or push), by field. Comparing each side with it says who changed what, with no clock.
 */
export type SyncBase = Readonly<Record<string, unknown>>;
