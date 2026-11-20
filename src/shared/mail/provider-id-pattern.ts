/**
 * The shape every provider's mail ids share: up to 1024 printable characters. Microsoft Graph's
 * ids are long base64 strings, Gmail's short hex; neither ever holds spaces or control characters.
 */
export const providerIdPattern: RegExp = /^[\x21-\x7e]{1,1024}$/;
