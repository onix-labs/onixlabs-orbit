/** Microsoft's AADSTS codes that mean the app registration does not suit the account. */
const microsoftHints: ReadonlyArray<readonly [string, string]> = [
  [
    'AADSTS9002331',
    'The app registration accepts personal Microsoft accounts only. Set its supported account types to “Accounts in any organizational directory and personal Microsoft accounts”.',
  ],
  [
    'AADSTS50020',
    'The app registration does not accept this kind of account. Set its supported account types to “Accounts in any organizational directory and personal Microsoft accounts”.',
  ],
  ['AADSTS700016', 'Microsoft does not know that client id. Check the Application (client) ID in Settings › Accounts.'],
  [
    'AADSTS50011',
    'The app registration has no matching redirect address. Add http://localhost under “Mobile and desktop applications”.',
  ],
];

/**
 * Says why the provider's sign-in page refused, in words the user can act on.
 * @param error The `error` the browser brought back (RFC 6749 section 4.1.2.1).
 * @param description The `error_description`, read only for Microsoft's AADSTS codes.
 * @returns Returns the message.
 */
export function describeAuthorizeError(error: string, description: string | null): string {
  for (const [code, hint] of microsoftHints) {
    if (description?.includes(code) === true) {
      return hint;
    }
  }
  return `The provider refused the sign-in (${error.replace(/[^a-z_]/g, '')}).`;
}
