import type { SegmentedOption } from '@pebble/components/segmented-control/segmented-option';
import { ColorScheme } from '@shared/models/color-scheme';

/**
 * The colour scheme choices, as the settings page shows them.
 */
export const colorSchemeOptions: ReadonlyArray<SegmentedOption> = [
  { value: ColorScheme.System, label: 'Match system', icon: 'device-desktop' },
  { value: ColorScheme.Light, label: 'Light', icon: 'sun' },
  { value: ColorScheme.Dark, label: 'Dark', icon: 'moon' },
];
