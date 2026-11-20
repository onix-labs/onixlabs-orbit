/**
 * An answered request.
 */
export interface IpcSuccess<TValue> {
  readonly ok: true;
  readonly value: TValue;
}
