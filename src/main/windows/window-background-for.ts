import { ColorScheme } from '@shared/models/color-scheme';

const dark: string = '#212529';
const light: string = '#d8dde2';

/**
 * The colour a new Orbit window is filled with before its page draws, matching the scheme its page
 * will show. Read from Orbit's own scheme, not Electron's theme, which follows the system's when web
 * pages are not to follow Orbit's.
 * @param scheme Orbit's colour scheme.
 * @param isSystemDark Whether the system is in dark mode.
 * @returns Returns the colour.
 */
export function windowBackgroundFor(scheme: ColorScheme, isSystemDark: boolean): string {
  switch (scheme) {
    case ColorScheme.Light:
      return light;
    case ColorScheme.Dark:
      return dark;
    case ColorScheme.System:
      return isSystemDark ? dark : light;
  }
}
