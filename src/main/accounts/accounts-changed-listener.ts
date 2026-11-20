/**
 * Hears that the connected accounts changed: one was added, removed, or signed in again, or its
 * sign-in lapsed.
 */
export type AccountsChangedListener = () => void;
