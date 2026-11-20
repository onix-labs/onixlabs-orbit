/**
 * A timer waiting in {@link FakeClock}.
 */
export interface FakeTimer {
  readonly at: number;
  readonly callback: () => void;
}
