import { isRendererApi } from './is-renderer-api';
import type { OrbitBridge } from './orbit-bridge';
import { PreloadOrbitBridge } from './preload-orbit-bridge';
import { PreviewOrbitBridge } from './preview-orbit-bridge';

/**
 * Builds the bridge for this window: the preload's API inside Orbit, or the in-memory preview in an
 * ordinary browser.
 * @param global The window's global object.
 * @returns Returns the bridge.
 */
export function createOrbitBridge(global: Window): OrbitBridge {
  const api: unknown = Reflect.get(global, 'orbit');
  return isRendererApi(api) ? new PreloadOrbitBridge(api) : new PreviewOrbitBridge();
}
