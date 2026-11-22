/**
 * The pretend inbox would not send a message, as a real service refuses one (it refuses every
 * address at a `.invalid` domain, which RFC 2606 keeps from ever being real), so a failed send can
 * be tried without a real account.
 */
export class PretendSendRefusedError extends Error {
  public constructor(address: string, options?: ErrorOptions) {
    super(`The pretend inbox does not deliver to ${address}.`, options);
    this.name = 'PretendSendRefusedError';
  }
}
