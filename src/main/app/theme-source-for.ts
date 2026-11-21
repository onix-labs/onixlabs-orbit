import { ColorScheme } from '@shared/models/color-scheme';
import type { OrbitSettings } from '@shared/models/orbit-settings';

import { ThemeSource } from './theme-source';

/**
 * What Electron's `nativeTheme.themeSource` is set to. It is app-wide: Electron has no way to give
 * one session or page another `prefers-color-scheme` short of attaching the debugger to every page.
 * So when web pages should not follow Orbit's scheme it stays with the system's, and Orbit's own
 * pages still show the chosen scheme, which they apply themselves (`data-color-scheme`).
 * @param settings The settings.
 * @returns Returns the theme source.
 */
export function themeSourceFor(settings: OrbitSettings): ThemeSource {
  if (!settings.pagesFollowTheme) {
    return ThemeSource.System;
  }
  switch (settings.colorScheme) {
    case ColorScheme.Light:
      return ThemeSource.Light;
    case ColorScheme.Dark:
      return ThemeSource.Dark;
    case ColorScheme.System:
      return ThemeSource.System;
  }
}
