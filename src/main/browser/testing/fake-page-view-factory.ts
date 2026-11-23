import type { PageView } from '../page-view';
import { PageViewFactory } from '../page-view-factory';
import { FakePageView } from './fake-page-view';

/**
 * Makes {@link FakePageView} pages and keeps them, in the order they were made.
 */
export class FakePageViewFactory extends PageViewFactory {
  public readonly views: Array<FakePageView> = [];

  public create(): FakePageView {
    const view: FakePageView = new FakePageView(1000 + this.views.length);
    this.views.push(view);
    return view;
  }

  /** The pages taken in from another window, and let go of. */
  public readonly adopted: Array<PageView> = [];
  public readonly released: Array<PageView> = [];

  public adopt(view: PageView): void {
    this.adopted.push(view);
  }

  public release(view: PageView): void {
    this.released.push(view);
  }

  public at(index: number): FakePageView {
    const view: FakePageView | undefined = this.views[index];
    if (view === undefined) {
      throw new Error(`No page ${String(index)}.`);
    }
    return view;
  }
}
