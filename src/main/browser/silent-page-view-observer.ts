import { PageViewObserver } from './page-view-observer';

/**
 * Hears nothing: given to a page being put away, so what it reports as it closes changes no tab.
 */
export class SilentPageViewObserver extends PageViewObserver {
  public changed(): void {
    // Put away.
  }

  public openRequested(): void {
    // Put away.
  }

  public loadFailed(): void {
    // Put away.
  }

  public navigationStarted(): void {
    // Put away.
  }

  public navigated(): void {
    // Put away.
  }

  public found(): void {
    // Put away.
  }

  public crashed(): void {
    // Put away.
  }

  public fullScreenChanged(): void {
    // Put away.
  }

  public contextMenuRequested(): void {
    // Put away.
  }

  public targetUrlChanged(): void {
    // Put away.
  }
}
