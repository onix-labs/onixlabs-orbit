/**
 * How much of a message's own pictures Orbit fetches to show in place.
 */
export const inlinePictureLimits: {
  readonly count: number;
  readonly eachBytes: number;
  readonly totalBytes: number;
} = {
  count: 30,
  eachBytes: 3 * 1024 * 1024,
  totalBytes: 10 * 1024 * 1024,
};
