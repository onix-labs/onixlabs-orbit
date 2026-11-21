/**
 * Orbit's Microsoft app registration, owned by ONIXLabs (engineering@onixlabs.io), so users sign in
 * with their Microsoft account and never register their own. A client id is not a secret (it is
 * public in every desktop app), so it can live here. A client id the user enters in
 * Settings › Accounts › Sign-in setup still wins over it.
 */
export const builtInMicrosoftClientId: string | undefined = '64b0a9a5-cbc4-44d5-910e-e873cf76a1e5';
