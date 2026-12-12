import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import type { CivilDate } from '@shared/calendar/time/civil-date';

import type { WeekdayLabel } from '../components/mini-month/weekday-label';
import { escapeHtml } from './escape-html';
import { formatDate } from './format-date';
import { formatOccurrenceTime } from './format-occurrence-time';
import { formatTime } from './format-time';
import type { MonthCell } from './month-cell';
import { monthWeeks } from './month-weeks';
import { occurrencesOnDay } from './occurrences-on-day';
import type { PrintableView } from './printable-view';
import { weekdayLabels } from './weekday-labels';

// The printout loads nothing and runs nothing; its policy says so as well.
const head: string = [
  '<meta charset="utf-8">',
  `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">`,
  '<style>',
  '@page { margin: 14mm; }',
  'body { font: 10pt -apple-system, "Segoe UI", system-ui, sans-serif; color: #111; margin: 0; }',
  'h1 { font-size: 16pt; margin: 0 0 10pt; }',
  'h2 { font-size: 11pt; margin: 12pt 0 4pt; padding-bottom: 2pt; border-bottom: 1px solid #bbb; }',
  'section { break-inside: avoid; }',
  'ul { list-style: none; margin: 0; padding: 0; }',
  'li { display: flex; gap: 8pt; padding: 2pt 0; }',
  '.time { flex: none; width: 34mm; color: #555; }',
  '.where, .empty { color: #666; }',
  'table { width: 100%; border-collapse: collapse; table-layout: fixed; }',
  'th { font-weight: 600; font-size: 9pt; padding: 2pt; text-align: left; }',
  'td { vertical-align: top; height: 26mm; border: 1px solid #bbb; padding: 2pt; font-size: 8pt; overflow: hidden; }',
  'td.outside { color: #888; background: #f4f4f4; }',
  'td .date { font-weight: 600; }',
  'td p { margin: 1pt 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
  '</style>',
].join('');

function entry(occurrence: CalendarOccurrence, timeZone: string): string {
  const where: string =
    occurrence.location === '' ? '' : ` <span class="where">· ${escapeHtml(occurrence.location)}</span>`;
  return `<li><span class="time">${escapeHtml(formatOccurrenceTime(occurrence, timeZone))}</span><span>${escapeHtml(occurrence.title)}${where}</span></li>`;
}

function dayList(view: PrintableView, showsEmptyDays: boolean): string {
  return view.days
    .map((date: CivilDate): string => {
      const on: ReadonlyArray<CalendarOccurrence> = occurrencesOnDay(view.occurrences, date, view.timeZone);
      if (on.length === 0 && !showsEmptyDays) {
        return '';
      }
      const heading: string = escapeHtml(formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' }));
      const items: string =
        on.length === 0
          ? '<p class="empty">Nothing planned</p>'
          : `<ul>${on.map((occurrence: CalendarOccurrence): string => entry(occurrence, view.timeZone)).join('')}</ul>`;
      return `<section><h2>${heading}</h2>${items}</section>`;
    })
    .join('');
}

function monthTable(view: PrintableView): string {
  const labels: string = weekdayLabels(view.weekStart, 'short')
    .map((label: WeekdayLabel): string => `<th>${escapeHtml(label.short)}</th>`)
    .join('');
  const rows: string = monthWeeks(view.days, view.focus, view.focus, view.occurrences, view.timeZone)
    .map(
      (week: ReadonlyArray<MonthCell>): string =>
        `<tr>${week
          .map((cell: MonthCell): string => {
            const events: string = cell.occurrences
              .map((occurrence: CalendarOccurrence): string => {
                const time: string = occurrence.isAllDay
                  ? ''
                  : `${formatTime(eventTimeRange(occurrence.start, view.timeZone), view.timeZone)} `;
                return `<p>${escapeHtml(time + occurrence.title)}</p>`;
              })
              .join('');
            return `<td${cell.isInMonth ? '' : ' class="outside"'}><div class="date">${String(cell.date.day)}</div>${events}</td>`;
          })
          .join('')}</tr>`,
    )
    .join('');
  return `<table><thead><tr>${labels}</tr></thead><tbody>${rows}</tbody></table>`;
}

/**
 * A self-contained document of the view the user is on, for printing or a PDF: the month as a
 * table of weeks, the day and week views day by day (saying so for a free day), and the agenda and
 * year as the days that have something on. It has no script and loads nothing.
 * @param view The view and its occurrences.
 * @returns Returns the HTML.
 */
export function printDocument(view: PrintableView): string {
  let body: string;
  switch (view.view) {
    case CalendarViewKind.Month:
      body = monthTable(view);
      break;
    case CalendarViewKind.Day:
    case CalendarViewKind.WorkWeek:
    case CalendarViewKind.Week:
      body = dayList(view, true);
      break;
    case CalendarViewKind.Agenda:
    case CalendarViewKind.Year: {
      const list: string = dayList(view, false);
      body = list === '' ? '<p class="empty">Nothing planned</p>' : list;
      break;
    }
  }
  const title: string = escapeHtml(view.title);
  return `<!doctype html><html><head>${head}<title>${title}</title></head><body><h1>${title}</h1>${body}</body></html>`;
}
