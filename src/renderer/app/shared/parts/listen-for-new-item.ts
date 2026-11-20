import type { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { ActivatedRoute, ParamMap, Router } from '@angular/router';

/**
 * Calls `onNew` each time File › New (⌘N) brings the user to this part with `new=1`, clearing the
 * query at once so the same menu item works again.
 * @param route The part's route.
 * @param router The router, to clear the query.
 * @param destroyRef Stops listening when the part goes.
 * @param onNew Starts the new item: an event, a to-do, a note.
 */
export function listenForNewItem(
  route: ActivatedRoute,
  router: Router,
  destroyRef: DestroyRef,
  onNew: () => void,
): void {
  route.queryParamMap.pipe(takeUntilDestroyed(destroyRef)).subscribe((params: ParamMap): void => {
    if (params.get('new') === '1') {
      void router.navigate([], {
        relativeTo: route,
        queryParams: { new: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
      onNew();
    }
  });
}
