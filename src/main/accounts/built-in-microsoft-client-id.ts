/**
 * The Microsoft app registration Orbit will carry when ONIXLabs publishes one, so users need not
 * register their own. Until then, sign-in uses the client id the user enters in Settings › Accounts.
 * A client id is not a secret (it is public in every desktop app), so it can live here.
 */
export const builtInMicrosoftClientId: string | undefined = undefined;
