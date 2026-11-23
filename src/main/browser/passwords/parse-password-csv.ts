import { mostCredentialLength } from '@shared/browser/saved-login-schema';

import { loginOriginOf } from './login-origin';
import type { NewLogin } from './login-store';

/** What a passwords file held: the sign-ins for web sites, and how many rows weren't one. */
export interface PasswordCsv {
  readonly logins: ReadonlyArray<NewLogin>;
  readonly skipped: number;
}

/** The most rows read from one file. */
const mostRows: number = 50_000;

// The column names each app uses, lower-cased: Chrome (`url`), Safari (`URL`), 1Password (`Url`,
// `Website`), Bitwarden (`login_uri`), Firefox (`url`).
const urlColumns: ReadonlyArray<string> = ['url', 'login_uri', 'website', 'web site', 'login url'];
const usernameColumns: ReadonlyArray<string> = ['username', 'login_username', 'user name', 'login', 'email'];
const passwordColumns: ReadonlyArray<string> = ['password', 'login_password'];

/**
 * Reads a passwords file exported from Chrome, Safari, 1Password, Bitwarden or Firefox: a CSV
 * file with a header row naming the address, username and password columns. Rows that aren't a
 * web site's sign-in (no address, an app's, no password) are skipped, never guessed at.
 * @param text The file's text.
 * @returns Returns the sign-ins, each with the exact origin of its address.
 * @throws {Error} When the file has no header naming an address and a password column.
 */
export function parsePasswordCsv(text: string): PasswordCsv {
  const rows: ReadonlyArray<ReadonlyArray<string>> = parseCsv(text.replace(/^﻿/, ''));
  const [header, ...body] = rows;
  const names: ReadonlyArray<string> = (header ?? []).map((name: string): string => name.trim().toLowerCase());
  const url: number = names.findIndex((name: string): boolean => urlColumns.includes(name));
  const username: number = names.findIndex((name: string): boolean => usernameColumns.includes(name));
  const password: number = names.findIndex((name: string): boolean => passwordColumns.includes(name));
  if (url < 0 || password < 0) {
    throw new Error('This file doesn’t look like a passwords file: it has no address and password columns.');
  }
  const logins: Array<NewLogin> = [];
  let skipped: number = 0;
  for (const row of body.slice(0, mostRows)) {
    if (row.every((cell: string): boolean => cell.trim() === '')) {
      continue;
    }
    const origin: string | undefined = loginOriginOf((row[url] ?? '').trim());
    const name: string = username < 0 ? '' : (row[username] ?? '');
    const secret: string = row[password] ?? '';
    if (
      origin === undefined ||
      secret === '' ||
      secret.length > mostCredentialLength ||
      name.length > mostCredentialLength
    ) {
      skipped++;
      continue;
    }
    logins.push({ origin, username: name, password: secret });
  }
  return { logins, skipped: skipped + Math.max(0, body.length - mostRows) };
}

// RFC 4180: fields split by commas, quoted with double quotes (doubled inside), rows by line ends.
function parseCsv(text: string): ReadonlyArray<ReadonlyArray<string>> {
  const rows: Array<Array<string>> = [];
  let row: Array<string> = [];
  let field: string = '';
  let isQuoted: boolean = false;
  for (let index: number = 0; index < text.length; index++) {
    const character: string = text.charAt(index);
    if (isQuoted) {
      if (character === '"' && text.charAt(index + 1) === '"') {
        field += '"';
        index++;
      } else if (character === '"') {
        isQuoted = false;
      } else {
        field += character;
      }
    } else if (character === '"') {
      isQuoted = true;
    } else if (character === ',') {
      row.push(field);
      field = '';
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && text.charAt(index + 1) === '\n') {
        index++;
      }
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += character;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}
