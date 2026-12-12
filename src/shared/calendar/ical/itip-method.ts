/**
 * The iTIP methods (RFC 5546) Orbit sends by email: an invitation or its update, an answer, and a
 * cancellation.
 */
export enum ItipMethod {
  Request = 'REQUEST',
  Reply = 'REPLY',
  Cancel = 'CANCEL',
}
