import type { PreviewCalendar } from '../renderer/app/core/platform/preview-calendar';
import { PreviewOrbitBridge } from '../renderer/app/core/platform/preview-orbit-bridge';
import { CheckedPreviewCalendar } from './checked-preview-calendar';

/**
 * A {@link PreviewOrbitBridge} whose calendar checks requests as the preload does.
 */
export class CheckedPreviewOrbitBridge extends PreviewOrbitBridge {
  public override readonly calendar: PreviewCalendar = new CheckedPreviewCalendar();
}
