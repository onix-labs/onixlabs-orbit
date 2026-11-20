import { isTabId } from '@shared/browser/is-tab-id';
import type { TabId } from '@shared/browser/tab-id';

/**
 * Hands out tab ids, unique for the life of the app across every window.
 */
export class TabIdSource {
  private next: number = 1;

  public take(): TabId {
    const id: string = `tab-${String(this.next++)}`;
    if (!isTabId(id)) {
      throw new Error(`${id} is not a tab id.`);
    }
    return id;
  }
}
