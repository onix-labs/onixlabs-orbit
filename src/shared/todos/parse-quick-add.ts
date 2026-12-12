import { addDays } from './add-days';
import { addMonths } from './add-months';
import { localDateOf } from './local-date-of';
import { normaliseListName } from './normalise-list-name';
import type { QuickAddReminder } from './quick-add-reminder';
import { QuickAddReminderKind } from './quick-add-reminder-kind';
import type { QuickAddResult } from './quick-add-result';
import { RepeatFrequency } from './repeat-frequency';
import type { RepeatRule } from './repeat-rule';
import { TodoPriority } from './todo-priority';
import { Weekday } from './weekday';
import { weekdayOf } from './weekday-of';

const fillers: ReadonlySet<string> = new Set<string>(['on', 'at', 'by', 'due', 'from', 'for']);

const fullWeekdays: ReadonlyMap<string, Weekday> = new Map<string, Weekday>([
  ['sunday', Weekday.Sunday],
  ['monday', Weekday.Monday],
  ['tuesday', Weekday.Tuesday],
  ['wednesday', Weekday.Wednesday],
  ['thursday', Weekday.Thursday],
  ['friday', Weekday.Friday],
  ['saturday', Weekday.Saturday],
]);

// Short names are ordinary words too ("sun cream", "sat down"), so they only count after a word
// that announces a day ("on", "next", "every").
const shortWeekdays: ReadonlyMap<string, Weekday> = new Map<string, Weekday>([
  ['sun', Weekday.Sunday],
  ['mon', Weekday.Monday],
  ['tue', Weekday.Tuesday],
  ['tues', Weekday.Tuesday],
  ['wed', Weekday.Wednesday],
  ['thu', Weekday.Thursday],
  ['thur', Weekday.Thursday],
  ['thurs', Weekday.Thursday],
  ['fri', Weekday.Friday],
  ['sat', Weekday.Saturday],
]);

const months: ReadonlyMap<string, number> = new Map<string, number>([
  ['jan', 1],
  ['january', 1],
  ['feb', 2],
  ['february', 2],
  ['mar', 3],
  ['march', 3],
  ['apr', 4],
  ['april', 4],
  ['may', 5],
  ['jun', 6],
  ['june', 6],
  ['jul', 7],
  ['july', 7],
  ['aug', 8],
  ['august', 8],
  ['sep', 9],
  ['sept', 9],
  ['september', 9],
  ['oct', 10],
  ['october', 10],
  ['nov', 11],
  ['november', 11],
  ['dec', 12],
  ['december', 12],
]);

const units: ReadonlyMap<string, RepeatFrequency> = new Map<string, RepeatFrequency>([
  ['day', RepeatFrequency.Daily],
  ['days', RepeatFrequency.Daily],
  ['week', RepeatFrequency.Weekly],
  ['weeks', RepeatFrequency.Weekly],
  ['month', RepeatFrequency.Monthly],
  ['months', RepeatFrequency.Monthly],
  ['year', RepeatFrequency.Yearly],
  ['years', RepeatFrequency.Yearly],
]);

const priorities: ReadonlyMap<string, TodoPriority> = new Map<string, TodoPriority>([
  ['!high', TodoPriority.High],
  ['!h', TodoPriority.High],
  ['!!!', TodoPriority.High],
  ['!medium', TodoPriority.Medium],
  ['!med', TodoPriority.Medium],
  ['!m', TodoPriority.Medium],
  ['!!', TodoPriority.Medium],
  ['!low', TodoPriority.Low],
  ['!l', TodoPriority.Low],
]);

// Minutes in each unit a "remind me" phrase may use.
const reminderUnits: ReadonlyMap<string, number> = new Map<string, number>([
  ['min', 1],
  ['mins', 1],
  ['minute', 1],
  ['minutes', 1],
  ['hr', 60],
  ['hrs', 60],
  ['hour', 60],
  ['hours', 60],
  ['day', 24 * 60],
  ['days', 24 * 60],
]);

const flags: ReadonlySet<string> = new Set<string>(['!flag', '!flagged', '!important', '!star']);

const weekdaysMondayToFriday: ReadonlyArray<Weekday> = [
  Weekday.Monday,
  Weekday.Tuesday,
  Weekday.Wednesday,
  Weekday.Thursday,
  Weekday.Friday,
];

/**
 * Reads a quick-add line such as "Call mum tomorrow 5pm !high #family" or "Bins out every monday":
 * the words it understands become the due day and time, the repeat, the priority (`!high`,
 * `!medium`, `!low`), the flag (`!flag`), tags (`#tag`) and a reminder ("remind me at 4", "remind me
 * 1 hour before", "remind me in 20 minutes", "no reminder") and the list (`/Work`, or
 * `/Shopping list` for a name of more than one word); the rest is the title. A slash naming no list
 * stays in the title. Days are read the British way (25/12 is Christmas).
 * @param text What the user typed.
 * @param now The current instant, for "today" and "tomorrow".
 * @param listNames Every list's name, for the `/list` token.
 * @returns Returns what it understood.
 */
export function parseQuickAdd(text: string, now: Date, listNames: ReadonlyArray<string> = []): QuickAddResult {
  return new QuickAddParser(text, now, listNames).parse();
}

/** One pass over the words of a line. Kept private: {@link parseQuickAdd} is the way in. */
class QuickAddParser {
  private readonly words: ReadonlyArray<string>;
  private readonly lower: ReadonlyArray<string>;
  private readonly today: string;
  private readonly title: Array<string> = [];
  private readonly tags: Array<string> = [];
  private date: string | undefined = undefined;
  private time: string | undefined = undefined;
  private repeat: RepeatRule | undefined = undefined;
  private priority: TodoPriority | undefined = undefined;
  private isFlagged: boolean = false;
  private reminder: QuickAddReminder | undefined = undefined;
  private list: string | undefined = undefined;

  public constructor(
    private readonly text: string,
    private readonly now: Date,
    private readonly listNames: ReadonlyArray<string>,
  ) {
    this.words = text.trim().split(/\s+/).filter(Boolean);
    this.lower = this.words.map((word: string): string => word.toLocaleLowerCase().replace(/[.,;]+$/, ''));
    this.today = localDateOf(now);
  }

  public parse(): QuickAddResult {
    let index: number = 0;
    while (index < this.words.length) {
      const consumed: number = this.matchAt(index);
      if (consumed === 0) {
        this.title.push(this.words[index] ?? '');
        index += 1;
      } else {
        index += consumed;
      }
    }
    this.settleDate();
    const title: string = this.title.join(' ').trim();
    return {
      title: title === '' ? this.text.trim() : title,
      due: this.date === undefined ? undefined : { date: this.date, time: this.time },
      repeat: this.repeat,
      priority: this.priority,
      isFlagged: this.isFlagged,
      tags: this.tags,
      reminder: this.reminder,
      list: this.list,
    };
  }

  private matchAt(index: number): number {
    const word: string = this.words[index] ?? '';
    const tag: RegExpExecArray | null = /^#([^\s#,]+?)[.,;]?$/.exec(word);
    if (tag?.[1] !== undefined) {
      if (!this.tags.includes(tag[1])) {
        this.tags.push(tag[1]);
      }
      return 1;
    }
    const list: number = this.matchList(index);
    if (list > 0) {
      return list;
    }
    const reminder: number = this.matchReminder(index);
    if (reminder > 0) {
      return reminder;
    }
    const lower: string = this.lower[index] ?? '';
    const priority: TodoPriority | undefined = priorities.get(lower);
    if (priority !== undefined) {
      this.priority = priority;
      return 1;
    }
    if (flags.has(lower)) {
      this.isFlagged = true;
      return 1;
    }
    const consumed: number = this.matchRepeat(index) || this.matchDate(index) || this.matchTime(index);
    if (consumed > 0) {
      this.dropFiller();
    }
    return consumed;
  }

  /**
   * `/Work`, `/shopping-list`, or `/Shopping list` over two words: the most words that name a list
   * win, so "Shopping list" beats "Shopping".
   */
  private matchList(index: number): number {
    const first: string = this.words[index] ?? '';
    if (!first.startsWith('/') || first.length < 2) {
      return 0;
    }
    // Built backwards so that of two lists named alike, the first is the one meant.
    const names: Map<string, string> = new Map<string, string>(
      [...this.listNames].reverse().map((name: string): [string, string] => [normaliseListName(name), name]),
    );
    const longest: number = Math.max(0, ...[...names.keys()].map((name: string): number => name.split(' ').length));
    for (let count: number = Math.min(longest, this.words.length - index); count >= 1; count--) {
      const typed: string = normaliseListName(
        this.words
          .slice(index, index + count)
          .join(' ')
          .slice(1)
          .replace(/[.,;]+$/, ''),
      );
      const name: string | undefined = typed === '' ? undefined : names.get(typed);
      if (name !== undefined) {
        this.list = name;
        return count;
      }
    }
    return 0;
  }

  private matchRepeat(index: number): number {
    const word: string = this.at(index);
    const simple: ReadonlyMap<string, RepeatFrequency> = new Map<string, RepeatFrequency>([
      ['daily', RepeatFrequency.Daily],
      ['weekly', RepeatFrequency.Weekly],
      ['monthly', RepeatFrequency.Monthly],
      ['yearly', RepeatFrequency.Yearly],
      ['annually', RepeatFrequency.Yearly],
      ['fortnightly', RepeatFrequency.Weekly],
    ]);
    const frequency: RepeatFrequency | undefined = simple.get(word);
    if (frequency !== undefined) {
      this.repeat = { frequency, interval: word === 'fortnightly' ? 2 : 1, weekdays: [] };
      return 1;
    }
    if (word !== 'every') {
      return 0;
    }
    const next: string = this.at(index + 1);
    if (next === 'weekday') {
      this.repeat = { frequency: RepeatFrequency.Weekly, interval: 1, weekdays: weekdaysMondayToFriday };
      return 2;
    }
    if (next === 'weekend') {
      this.repeat = { frequency: RepeatFrequency.Weekly, interval: 1, weekdays: [Weekday.Saturday, Weekday.Sunday] };
      return 2;
    }
    const unit: RepeatFrequency | undefined = units.get(next);
    if (unit !== undefined) {
      this.repeat = { frequency: unit, interval: 1, weekdays: [] };
      return 2;
    }
    const interval: number = next === 'other' ? 2 : Number(next);
    const countedUnit: RepeatFrequency | undefined = units.get(this.at(index + 2));
    if (Number.isInteger(interval) && interval >= 1 && interval <= 999 && countedUnit !== undefined) {
      this.repeat = { frequency: countedUnit, interval, weekdays: [] };
      return 3;
    }
    const days: Array<Weekday> = [];
    let cursor: number = index + 1;
    while (cursor < this.words.length) {
      const day: Weekday | undefined = this.weekdayAt(cursor, true);
      if (day !== undefined) {
        days.push(day);
        cursor += 1;
      } else if (this.at(cursor) === 'and' && this.weekdayAt(cursor + 1, true) !== undefined) {
        cursor += 1;
      } else {
        break;
      }
    }
    if (days.length === 0) {
      return 0;
    }
    this.repeat = { frequency: RepeatFrequency.Weekly, interval: 1, weekdays: [...new Set<Weekday>(days)] };
    return cursor - index;
  }

  private matchDate(index: number): number {
    const word: string = this.at(index);
    switch (word) {
      case 'today':
        this.date = this.today;
        return 1;
      case 'tonight':
        this.date = this.today;
        this.time ??= '20:00';
        return 1;
      case 'tomorrow':
      case 'tmr':
      case 'tmrw':
        this.date = addDays(this.today, 1);
        return 1;
      case 'next':
        return this.matchNext(index);
      case 'in':
        return this.matchIn(index);
      default:
        break;
    }
    const announced: boolean = fillers.has(this.lastTitleWord());
    const weekday: Weekday | undefined = this.weekdayAt(index, announced);
    if (weekday !== undefined) {
      this.date = this.nextWeekday(weekday, true);
      return 1;
    }
    const iso: RegExpExecArray | null = /^(\d{4})-(\d{2})-(\d{2})$/.exec(word);
    if (iso !== null && this.isRealDate(Number(iso[1]), Number(iso[2]), Number(iso[3]))) {
      this.date = word;
      return 1;
    }
    const numeric: RegExpExecArray | null = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/.exec(word);
    if (numeric !== null) {
      return this.setDayMonth(Number(numeric[1]), Number(numeric[2]), numeric[3]) ? 1 : 0;
    }
    return this.matchNamedMonth(index);
  }

  private matchNext(index: number): number {
    const next: string = this.at(index + 1);
    if (next === 'week') {
      this.date = this.nextWeekday(Weekday.Monday, false);
      return 2;
    }
    if (next === 'month') {
      this.date = addMonths(this.today, 1);
      return 2;
    }
    if (next === 'year') {
      this.date = addMonths(this.today, 12);
      return 2;
    }
    const weekday: Weekday | undefined = this.weekdayAt(index + 1, true);
    if (weekday !== undefined) {
      this.date = this.nextWeekday(weekday, false);
      return 2;
    }
    return 0;
  }

  private matchIn(index: number): number {
    const amount: number = this.at(index + 1) === 'a' || this.at(index + 1) === 'an' ? 1 : Number(this.at(index + 1));
    const unit: RepeatFrequency | undefined = units.get(this.at(index + 2));
    if (!Number.isInteger(amount) || amount < 1 || amount > 999 || unit === undefined) {
      return 0;
    }
    switch (unit) {
      case RepeatFrequency.Daily:
        this.date = addDays(this.today, amount);
        break;
      case RepeatFrequency.Weekly:
        this.date = addDays(this.today, 7 * amount);
        break;
      case RepeatFrequency.Monthly:
        this.date = addMonths(this.today, amount);
        break;
      case RepeatFrequency.Yearly:
        this.date = addMonths(this.today, 12 * amount);
        break;
    }
    return 3;
  }

  private matchNamedMonth(index: number): number {
    const dayFirst: number | undefined = this.dayNumber(this.at(index));
    const monthAfter: number | undefined = months.get(this.at(index + 1));
    if (dayFirst !== undefined && monthAfter !== undefined) {
      const year: string | undefined = /^\d{4}$/.test(this.at(index + 2)) ? this.at(index + 2) : undefined;
      return this.setDayMonth(dayFirst, monthAfter, year) ? (year === undefined ? 2 : 3) : 0;
    }
    const monthFirst: number | undefined = months.get(this.at(index));
    const dayAfter: number | undefined = this.dayNumber(this.at(index + 1));
    if (monthFirst !== undefined && dayAfter !== undefined) {
      const year: string | undefined = /^\d{4}$/.test(this.at(index + 2)) ? this.at(index + 2) : undefined;
      return this.setDayMonth(dayAfter, monthFirst, year) ? (year === undefined ? 2 : 3) : 0;
    }
    return 0;
  }

  private matchTime(index: number): number {
    const clock: [string, number] | undefined = this.clockAt(index, false);
    if (clock === undefined) {
      return 0;
    }
    this.time = clock[0];
    return clock[1];
  }

  /**
   * Reads "remind me at 4", "remind me 9:30am", "remind me 1 hour before", "remind me in 20
   * minutes" and "no reminder". The time in the phrase is the reminder's, never the due time.
   */
  private matchReminder(index: number): number {
    if (this.at(index) === 'no' && (this.at(index + 1) === 'reminder' || this.at(index + 1) === 'reminders')) {
      this.reminder = { kind: QuickAddReminderKind.None };
      return 2;
    }
    if (this.at(index) !== 'remind' || this.at(index + 1) !== 'me') {
      return 0;
    }
    let cursor: number = index + 2;
    if (this.at(cursor) === 'in') {
      const span: [number, number] | undefined = this.spanAt(cursor + 1);
      if (span !== undefined) {
        this.reminder = { kind: QuickAddReminderKind.In, minutes: span[0] };
        return 3 + span[1];
      }
    }
    const before: [number, number] | undefined = this.spanAt(cursor);
    if (before !== undefined && this.at(cursor + before[1]) === 'before') {
      this.reminder = { kind: QuickAddReminderKind.Before, minutes: before[0] };
      return 3 + before[1];
    }
    if (this.at(cursor) === 'at') {
      cursor += 1;
    }
    const clock: [string, number] | undefined = this.clockAt(cursor, true);
    if (clock !== undefined) {
      this.reminder = { kind: QuickAddReminderKind.At, time: clock[0] };
      return cursor - index + clock[1];
    }
    // "remind me" alone: the default reminder for the due day, which it gets anyway.
    return 2;
  }

  /** "1 hour", "an hour", "15 minutes", "2 days": the minutes, and how many words it took. */
  private spanAt(index: number): [number, number] | undefined {
    const first: string = this.at(index);
    const amount: number = first === 'a' || first === 'an' ? 1 : Number(first);
    const unit: number | undefined = reminderUnits.get(this.at(index + 1));
    if (!Number.isInteger(amount) || amount < 1 || amount > 999 || unit === undefined) {
      return undefined;
    }
    return [amount * unit, 2];
  }

  /**
   * A time of day at `index`: `5pm`, `5 pm`, `5:30pm`, `17:00`, `noon`. With `guessHalf`, a bare
   * hour (`at 4`) is read as people mean it in a reminder: one to six in the afternoon.
   * @returns Returns the time as `HH:MM` and how many words it took.
   */
  private clockAt(index: number, guessHalf: boolean): [string, number] | undefined {
    const word: string = this.at(index);
    if (word === 'noon' || word === 'midday') {
      return ['12:00', 1];
    }
    const twelveHour: RegExpExecArray | null = /^(\d{1,2})(?::(\d{2}))?(am|pm)$/.exec(word);
    if (twelveHour !== null) {
      const time: string | undefined = this.twelveHour(
        Number(twelveHour[1]),
        Number(twelveHour[2] ?? '0'),
        twelveHour[3] ?? 'am',
      );
      return time === undefined ? undefined : [time, 1];
    }
    const spaced: RegExpExecArray | null = /^(\d{1,2})(?::(\d{2}))?$/.exec(word);
    const suffix: string = this.at(index + 1);
    if (spaced !== null && (suffix === 'am' || suffix === 'pm')) {
      const time: string | undefined = this.twelveHour(Number(spaced[1]), Number(spaced[2] ?? '0'), suffix);
      return time === undefined ? undefined : [time, 2];
    }
    const twentyFour: RegExpExecArray | null = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(word);
    if (twentyFour !== null) {
      const hour: number = Number(twentyFour[1] ?? '0');
      const shifted: number = guessHalf && hour >= 1 && hour <= 6 ? hour + 12 : hour;
      return [`${String(shifted).padStart(2, '0')}:${twentyFour[2] ?? '00'}`, 1];
    }
    const bare: RegExpExecArray | null = guessHalf ? /^(\d{1,2})$/.exec(word) : null;
    if (bare !== null) {
      const hour: number = Number(bare[1]);
      if (hour >= 1 && hour <= 12) {
        return [`${String(hour <= 6 ? hour + 12 : hour).padStart(2, '0')}:00`, 1];
      }
    }
    return undefined;
  }

  private twelveHour(hour: number, minute: number, half: string): string | undefined {
    if (hour < 1 || hour > 12 || minute > 59) {
      return undefined;
    }
    const hours: number = (hour % 12) + (half === 'pm' ? 12 : 0);
    return `${String(hours).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  }

  private setDayMonth(day: number, month: number, year: string | undefined): boolean {
    const thisYear: number = Number(this.today.slice(0, 4));
    let fullYear: number = year === undefined ? thisYear : Number(year.length === 2 ? `20${year}` : year);
    if (!this.isRealDate(fullYear, month, day)) {
      return false;
    }
    let date: string = this.format(fullYear, month, day);
    // A day without a year that has already passed means next year's.
    if (year === undefined && date < this.today) {
      fullYear += 1;
      date = this.format(fullYear, month, day);
    }
    this.date = date;
    return true;
  }

  private settleDate(): void {
    if (this.date === undefined && this.time !== undefined) {
      const current: string = `${String(this.now.getHours()).padStart(2, '0')}:${String(this.now.getMinutes()).padStart(2, '0')}`;
      this.date = this.time > current ? this.today : addDays(this.today, 1);
    }
    if (this.date === undefined && this.repeat !== undefined) {
      this.date = this.repeat.weekdays.length > 0 ? this.firstOf(this.repeat.weekdays) : this.today;
    }
  }

  private firstOf(days: ReadonlyArray<Weekday>): string {
    for (let offset: number = 0; offset < 7; offset++) {
      const candidate: string = addDays(this.today, offset);
      if (days.includes(weekdayOf(candidate))) {
        return candidate;
      }
    }
    return this.today;
  }

  private nextWeekday(day: Weekday, includeToday: boolean): string {
    for (let offset: number = includeToday ? 0 : 1; offset < 8; offset++) {
      const candidate: string = addDays(this.today, offset);
      if (weekdayOf(candidate) === day) {
        return candidate;
      }
    }
    return this.today;
  }

  private weekdayAt(index: number, allowShort: boolean): Weekday | undefined {
    const word: string = this.at(index);
    return fullWeekdays.get(word) ?? (allowShort ? shortWeekdays.get(word) : undefined);
  }

  private dayNumber(word: string): number | undefined {
    const match: RegExpExecArray | null = /^(\d{1,2})(st|nd|rd|th)?$/.exec(word);
    return match === null ? undefined : Number(match[1]);
  }

  private isRealDate(year: number, month: number, day: number): boolean {
    const date: Date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  }

  private format(year: number, month: number, day: number): string {
    return `${String(year)}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  private at(index: number): string {
    return this.lower[index] ?? '';
  }

  private lastTitleWord(): string {
    return (this.title.at(-1) ?? '').toLocaleLowerCase();
  }

  private dropFiller(): void {
    if (fillers.has(this.lastTitleWord())) {
      this.title.pop();
    }
  }
}
