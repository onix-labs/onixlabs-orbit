import type { SelectOption } from '@pebble/components/select/select-option';
import { UserAgentPreset } from '@shared/browser/user-agent-preset';

/**
 * The identities a site can be given, as Settings › Browser › Site compatibility names them.
 */
export const userAgentPresetOptions: ReadonlyArray<SelectOption> = [
  { value: UserAgentPreset.Orbit, label: 'Orbit (as every other site)' },
  { value: UserAgentPreset.Chromium, label: 'Chromium, without Orbit’s name' },
  { value: UserAgentPreset.Chrome, label: 'Google Chrome' },
  { value: UserAgentPreset.Safari, label: 'Safari' },
];
