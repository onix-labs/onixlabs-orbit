import type { EventCategory } from '@shared/calendar/models/event-category';

/**
 * The colour an event is drawn in from its categories, as Outlook draws it: its first category
 * that has a colour in the account's list. Names match whatever their case, as in Outlook.
 * @param categories The event's categories.
 * @param list The account's categories with their colours, if Orbit has them.
 * @returns Returns the colour as `#rrggbb`, or `undefined` to draw the event in its calendar's.
 */
export function categoryColorOf(
  categories: ReadonlyArray<string> | undefined,
  list: ReadonlyArray<EventCategory> | undefined,
): string | undefined {
  if (categories === undefined || list === undefined || list.length === 0) {
    return undefined;
  }
  for (const name of categories) {
    const lower: string = name.toLowerCase();
    const color: string | undefined = list.find(
      (category: EventCategory): boolean => category.name.toLowerCase() === lower,
    )?.color;
    if (color !== undefined) {
      return color;
    }
  }
  return undefined;
}
