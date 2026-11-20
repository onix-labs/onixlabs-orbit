import type { SelectOption } from '@pebble/components/select/select-option';

let cached: ReadonlyArray<SelectOption> | undefined;

/**
 * Every IANA time zone the runtime knows, for a time zone field.
 * @returns Returns the options, by name.
 */
export function timeZoneOptions(): ReadonlyArray<SelectOption> {
  cached ??= ['UTC', ...Intl.supportedValuesOf('timeZone').filter((zone: string): boolean => zone !== 'UTC')].map(
    (zone: string): SelectOption => ({ value: zone, label: zone.replace(/_/g, ' ') }),
  );
  return cached;
}
