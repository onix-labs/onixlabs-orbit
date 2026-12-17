/**
 * Outlook's 25 category colours (`preset0` to `preset24`), as Orbit draws them. Microsoft names
 * them (Red, Orange, … DarkCranberry) but leaves the shade to each app; these are mid-tones,
 * neither pale nor black, so an event tinted with one, and its edge, reads in light and dark alike.
 */
const presetColors: ReadonlyMap<string, string> = new Map<string, string>([
  ['preset0', '#e5484d'], // Red
  ['preset1', '#f27b35'], // Orange
  ['preset2', '#a8724f'], // Brown
  ['preset3', '#e2b31f'], // Yellow
  ['preset4', '#4caf6a'], // Green
  ['preset5', '#13a594'], // Teal
  ['preset6', '#8d9a3b'], // Olive
  ['preset7', '#3e7bd6'], // Blue
  ['preset8', '#8e5cc8'], // Purple
  ['preset9', '#c93f70'], // Cranberry
  ['preset10', '#6f8ca3'], // Steel
  ['preset11', '#4f667a'], // DarkSteel
  ['preset12', '#8b8e94'], // Gray
  ['preset13', '#62666c'], // DarkGray
  ['preset14', '#45484e'], // Black
  ['preset15', '#a8323a'], // DarkRed
  ['preset16', '#c25e1f'], // DarkOrange
  ['preset17', '#7a5238'], // DarkBrown
  ['preset18', '#a8850f'], // DarkYellow
  ['preset19', '#2f7d4a'], // DarkGreen
  ['preset20', '#0d7a6e'], // DarkTeal
  ['preset21', '#66702a'], // DarkOlive
  ['preset22', '#2a5aa8'], // DarkBlue
  ['preset23', '#64409a'], // DarkPurple
  ['preset24', '#932b52'], // DarkCranberry
]);

/**
 * The colour Orbit draws an Outlook category in.
 * @param preset Outlook's colour for the category: `preset0` to `preset24`, or `none`.
 * @returns Returns the colour as `#rrggbb`, or `undefined` for a category without one (or a preset
 * Orbit doesn't know), which is drawn in the calendar's colour.
 */
export function outlookCategoryColor(preset: string): string | undefined {
  return presetColors.get(preset.toLowerCase());
}
