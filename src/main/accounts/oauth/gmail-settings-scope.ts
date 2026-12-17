/**
 * Google's permission to change Gmail's basic settings: the vacation responder (out-of-office
 * replies) and filters. Orbit's full Gmail scope already reads them; changing them needs this one.
 */
export const gmailSettingsScope: string = 'https://www.googleapis.com/auth/gmail.settings.basic';
