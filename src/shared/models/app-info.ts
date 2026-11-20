import type { PlatformName } from './platform-name';

/**
 * Facts about the running app that windows need for their layout and about box.
 */
export interface AppInfo {
  readonly name: string;
  readonly version: string;
  readonly platform: PlatformName;
  readonly isPackaged: boolean;
}
