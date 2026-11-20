import type { ToastActionHandler } from './toast-action-handler';

/**
 * The one button a toast can offer ("Undo", "View"). Running it dismisses the toast.
 */
export interface ToastAction {
  readonly label: string;
  readonly run: ToastActionHandler;
}
