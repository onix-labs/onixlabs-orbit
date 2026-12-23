import type { IcsProperty } from '../ical/ics-property';
import { parseIcsContentLine } from '../ical/parse-ics-content-line';
import { unescapeIcsText } from '../ical/unescape-ics-text';
import { daysInMonth } from '../time/days-in-month';
import type { Birthday } from './birthday';

/** `1985-04-12`, `19850412`, or with the year left out `--04-12` and `--0412`; a time may follow. */
const datePattern: RegExp = /^(\d{4}|--)-?(\d{2})-?(\d{2})(?:$|[T ])/;
/** Any leap year, so 29 February counts as a day when the year is not known. */
const leapYear: number = 2000;
const longestName: number = 200;

function decodeQuotedPrintable(value: string): string {
  const bytes: Array<number> = [];
  for (let index: number = 0; index < value.length; index++) {
    const code: string = value.slice(index + 1, index + 3);
    if (value[index] === '=' && /^[0-9A-Fa-f]{2}$/.test(code)) {
      bytes.push(Number.parseInt(code, 16));
      index += 2;
    } else {
      bytes.push(...new TextEncoder().encode(value.charAt(index)));
    }
  }
  return new TextDecoder().decode(Uint8Array.from(bytes));
}

function textOf(property: IcsProperty): string {
  const isQuoted: boolean = property.parameters['ENCODING']?.toUpperCase() === 'QUOTED-PRINTABLE';
  return isQuoted ? decodeQuotedPrintable(property.value) : property.value;
}

function tidy(text: string): string {
  return unescapeIcsText(text).replace(/\s+/g, ' ').trim().slice(0, longestName);
}

/** `N` is family;given;middle;prefix;suffix. */
function nameFromParts(value: string): string {
  const [family = '', given = '', middle = '']: ReadonlyArray<string> = value.split(/(?<!\\);/);
  return tidy([given, middle, family].join(' '));
}

function birthdayOf(name: string, property: IcsProperty): Birthday | undefined {
  const match: RegExpExecArray | null = datePattern.exec(property.value.trim());
  if (match === null) {
    return undefined;
  }
  const written: number = Number(match[1]);
  // Apple writes a made-up year, and says which, when the contact has none.
  const isYearKnown: boolean = written > 0 && property.parameters['X-APPLE-OMIT-YEAR'] !== match[1];
  const month: number = Number(match[2]);
  const day: number = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(isYearKnown ? written : leapYear, month)) {
    return undefined;
  }
  return { name, month, day, ...(isYearKnown ? { year: written } : {}) };
}

/**
 * Reads the birthdays in a contacts file (vCard, `.vcf`), as the Mac's Contacts, iCloud, Google
 * and Outlook export it. Contacts with no name or no birthday are passed over.
 * @param text The file's text.
 * @returns Returns the birthdays, each person's once.
 */
export function readBirthdays(text: string): ReadonlyArray<Birthday> {
  const found: Map<string, Birthday> = new Map<string, Birthday>();
  let fullName: string = '';
  let partsName: string = '';
  let born: IcsProperty | undefined = undefined;
  const lines: ReadonlyArray<string> = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n|\r/);
  for (let index: number = 0; index < lines.length; index++) {
    // A property may be in a group, as in `item1.BDAY:…`.
    let line: string = (lines[index] ?? '').replace(/^[A-Za-z0-9-]+\.(?=[A-Za-z])/, '');
    if (!/^(?:BEGIN|END|FN|N|BDAY)[;:]/i.test(line)) {
      continue;
    }
    // Quoted-printable text goes on to the next line after a closing `=`.
    while (/QUOTED-PRINTABLE/i.test(line) && line.endsWith('=') && index + 1 < lines.length) {
      index++;
      line = line.slice(0, -1) + (lines[index] ?? '');
    }
    const property: IcsProperty | undefined = parseIcsContentLine(line);
    switch (property?.name) {
      case 'BEGIN':
        fullName = '';
        partsName = '';
        born = undefined;
        break;
      case 'FN':
        fullName = tidy(textOf(property));
        break;
      case 'N':
        partsName = nameFromParts(textOf(property));
        break;
      case 'BDAY':
        born = property;
        break;
      case 'END': {
        const name: string = fullName === '' ? partsName : fullName;
        const birthday: Birthday | undefined = name === '' || born === undefined ? undefined : birthdayOf(name, born);
        if (birthday !== undefined) {
          found.set(`${name}\n${String(birthday.month)}-${String(birthday.day)}`, birthday);
        }
        born = undefined;
        break;
      }
      default:
        break;
    }
  }
  return [...found.values()];
}
