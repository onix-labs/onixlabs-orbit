import type { Intent } from '../core/intent';
import type { ToastAction } from './toast-action';

/**
 * A toast that is showing.
 */
export interface ToastMessage {
  readonly id: number;
  readonly message: string;
  readonly intent: Intent;
  readonly action?: ToastAction | undefined;
}
