import type { ScheduleBlock } from './schedule-block';

/**
 * Places a span on a row that runs from `from` to `to`, as percentages, or leaves it out when it
 * misses the row.
 * @param key A key for the block.
 * @param start The span's start, in milliseconds since the epoch.
 * @param end The span's end.
 * @param from The row's start.
 * @param to The row's end.
 * @param kind How it is drawn.
 * @param label What it says to a screen reader.
 * @returns Returns the block, or `undefined`.
 */
export function spanOnRow(
  key: string,
  start: number,
  end: number,
  from: number,
  to: number,
  kind: string,
  label: string,
): ScheduleBlock | undefined {
  const left: number = Math.max(start, from);
  const right: number = Math.min(end, to);
  if (right <= left || to <= from) {
    return undefined;
  }
  return {
    key,
    left: ((left - from) / (to - from)) * 100,
    width: ((right - left) / (to - from)) * 100,
    kind,
    label,
  };
}
