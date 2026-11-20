import { CalendarColor } from '@shared/calendar/models/calendar-color';

const hues: ReadonlyArray<readonly [CalendarColor, number]> = [
  [CalendarColor.Coral, 10],
  [CalendarColor.Amber, 30],
  [CalendarColor.Green, 135],
  [CalendarColor.Teal, 171],
  [CalendarColor.Cyan, 188],
  [CalendarColor.Blue, 220],
  [CalendarColor.Violet, 293],
  [CalendarColor.Rose, 343],
];

/**
 * The Pebble calendar colour nearest in hue to a provider's colour (`#FF2968` or `#FF2968FF`).
 * @param hex The colour.
 * @returns Returns the colour, or `undefined` for text that is not a colour, or a grey.
 */
export function nearestCalendarColor(hex: string | undefined): CalendarColor | undefined {
  const match: RegExpExecArray | null = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex ?? '');
  if (match === null) {
    return undefined;
  }
  const [red, green, blue] = [match[1], match[2], match[3]].map(
    (part: string | undefined): number => Number.parseInt(part ?? '0', 16) / 255,
  );
  const r: number = red ?? 0;
  const g: number = green ?? 0;
  const b: number = blue ?? 0;
  const max: number = Math.max(r, g, b);
  const min: number = Math.min(r, g, b);
  if (max - min < 0.1) {
    return undefined;
  }
  let hue: number;
  if (max === r) {
    hue = ((g - b) / (max - min)) * 60;
  } else if (max === g) {
    hue = ((b - r) / (max - min) + 2) * 60;
  } else {
    hue = ((r - g) / (max - min) + 4) * 60;
  }
  hue = (hue + 360) % 360;
  let best: CalendarColor = CalendarColor.Blue;
  let distance: number = Number.POSITIVE_INFINITY;
  for (const [color, target] of hues) {
    const gap: number = Math.min(Math.abs(hue - target), 360 - Math.abs(hue - target));
    if (gap < distance) {
      distance = gap;
      best = color;
    }
  }
  return best;
}
