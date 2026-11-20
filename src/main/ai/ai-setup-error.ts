/**
 * The AI engine cannot do what was asked until the user sets something up: an agent is switched
 * off, has no connection, or its connection has no key. The message says what to do.
 */
export class AiSetupError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = 'AiSetupError';
  }
}
