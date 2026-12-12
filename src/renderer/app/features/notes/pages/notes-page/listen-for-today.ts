import type { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { ActivatedRoute, ParamMap, Router } from '@angular/router';

/**
 * Calls `onToday` each time File › Today's Note (⇧⌘D) brings the user to notes with `today=1`,
 * clearing the query at once so the same menu item works again.
 * @param route The notes route.
 * @param router The router, to clear the query.
 * @param destroyRef Stops listening when the page goes.
 * @param onToday Opens today's note.
 */
export function listenForToday(
  route: ActivatedRoute,
  router: Router,
  destroyRef: DestroyRef,
  onToday: () => void,
): void {
  route.queryParamMap.pipe(takeUntilDestroyed(destroyRef)).subscribe((params: ParamMap): void => {
    if (params.get('today') === '1') {
      void router.navigate([], {
        relativeTo: route,
        queryParams: { today: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
      onToday();
    }
  });
}
