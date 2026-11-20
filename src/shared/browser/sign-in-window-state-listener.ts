import type { SignInWindowState } from './sign-in-window-state';

/**
 * Receives a sign-in window's address each time it changes.
 */
export type SignInWindowStateListener = (state: SignInWindowState) => void;
