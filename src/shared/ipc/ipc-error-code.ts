/**
 * Why a request was not answered.
 */
export enum IpcErrorCode {
  InvalidRequest = 'invalid-request',
  UntrustedSender = 'untrusted-sender',
  Failed = 'failed',
}
