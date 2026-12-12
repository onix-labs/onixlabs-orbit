/**
 * Whether an address may be sent an account's password.
 */
export type PasswordDestinationPolicy = (address: string) => boolean;
