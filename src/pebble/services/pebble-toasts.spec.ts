import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Intent } from '../core/intent';
import { PebbleToasts } from './pebble-toasts';
import type { ToastMessage } from './toast-message';

describe('PebbleToasts', (): void => {
  let toasts: PebbleToasts;

  beforeEach((): void => {
    vi.useFakeTimers();
    toasts = TestBed.inject(PebbleToasts);
  });

  afterEach((): void => {
    toasts.clear();
    vi.useRealTimers();
  });

  it('shows a toast and dismisses it on its own', (): void => {
    toasts.show('Message sent', Intent.Success);
    expect(toasts.toasts().map((toast: ToastMessage): string => toast.message)).toEqual(['Message sent']);
    vi.advanceTimersByTime(5000);
    expect(toasts.toasts()).toEqual([]);
  });

  it('keeps a toast with an action a little longer, and one with no duration until dismissed', (): void => {
    toasts.show('Note deleted', Intent.Neutral, { label: 'Undo', run: (): void => undefined });
    const sticky: number = toasts.show('Offline', Intent.Warning, undefined, 0);
    vi.advanceTimersByTime(5000);
    expect(toasts.toasts()).toHaveLength(2);
    vi.advanceTimersByTime(3000);
    expect(toasts.toasts().map((toast: ToastMessage): number => toast.id)).toEqual([sticky]);
    toasts.dismiss(sticky);
    expect(toasts.toasts()).toEqual([]);
  });

  it('runs an action and dismisses its toast', (): void => {
    let undone: number = 0;
    toasts.show('Note deleted', Intent.Neutral, {
      label: 'Undo',
      run: (): void => {
        undone += 1;
      },
    });
    const toast: ToastMessage | undefined = toasts.toasts().at(0);
    if (toast !== undefined) {
      toasts.runAction(toast);
    }
    expect(undone).toBe(1);
    expect(toasts.toasts()).toEqual([]);
  });

  it('shows at most four at once, dropping the oldest', (): void => {
    for (const message of ['1', '2', '3', '4', '5']) {
      toasts.show(message);
    }
    expect(toasts.toasts().map((toast: ToastMessage): string => toast.message)).toEqual(['2', '3', '4', '5']);
  });
});
