import type { SelectOption } from '@pebble/components/select/select-option';
import { DockUserAgent } from '@shared/dock/dock-user-agent';

/**
 * The browsers a docked app can say it is.
 */
export const dockUserAgentOptions: ReadonlyArray<SelectOption> = [
  { value: DockUserAgent.Orbit, label: 'Orbit (recommended)' },
  { value: DockUserAgent.Chrome, label: 'Google Chrome' },
  { value: DockUserAgent.Safari, label: 'Safari' },
];
