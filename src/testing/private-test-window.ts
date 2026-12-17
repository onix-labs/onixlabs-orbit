import { PrivateWindow } from '../renderer/app/core/platform/private-window';

/**
 * Stands in for a private browser window, for tests: whatever the test page's address says.
 */
export class PrivateTestWindow extends PrivateWindow {
  public override readonly isPrivate: boolean = true;

  public constructor() {
    super(document);
  }
}
