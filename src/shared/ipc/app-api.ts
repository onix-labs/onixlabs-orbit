import type { AppInfo } from '../models/app-info';
import type { ExternalUrlRequest } from '../models/external-url-request';

/**
 * What a window may ask about, or of, the app as a whole.
 */
export interface AppApi {
  getInfo(): Promise<AppInfo>;
  openExternal(request: ExternalUrlRequest): Promise<boolean>;
}
