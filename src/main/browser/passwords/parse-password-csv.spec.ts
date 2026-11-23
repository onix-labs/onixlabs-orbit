import { describe, expect, it } from 'vitest';

import { parsePasswordCsv } from './parse-password-csv';

describe('parsePasswordCsv', (): void => {
  it('reads Chrome’s file', (): void => {
    expect(
      parsePasswordCsv(
        'name,url,username,password,note\r\n' +
          'example.com,https://example.com/login,ada,"pa,ss""word",\r\n' +
          'app,android://hash@com.example.app/,ada,secret,\r\n',
      ),
    ).toEqual({
      logins: [{ origin: 'https://example.com', username: 'ada', password: 'pa,ss"word' }],
      skipped: 1,
    });
  });

  it('reads Safari’s, 1Password’s and Bitwarden’s column names', (): void => {
    expect(
      parsePasswordCsv('Title,URL,Username,Password,Notes,OTPAuth\nShop,https://shop.example:8443/,bob,pw1,,\n').logins,
    ).toEqual([{ origin: 'https://shop.example:8443', username: 'bob', password: 'pw1' }]);
    expect(parsePasswordCsv('Title,Website,Username,Password\nA,https://a.example,,pw2\n').logins).toEqual([
      { origin: 'https://a.example', username: '', password: 'pw2' },
    ]);
    expect(
      parsePasswordCsv(
        'folder,favorite,type,name,login_uri,login_username,login_password\n,,login,B,https://b.example/x,c,pw3\n',
      ).logins,
    ).toEqual([{ origin: 'https://b.example', username: 'c', password: 'pw3' }]);
  });

  it('keeps passwords with line breaks inside quotes, and skips rows without a password or address', (): void => {
    expect(
      parsePasswordCsv('url,username,password\nhttps://a.example,a,"line\nbreak"\n,b,pw\nhttps://c.example,c,\n'),
    ).toEqual({
      logins: [{ origin: 'https://a.example', username: 'a', password: 'line\nbreak' }],
      skipped: 2,
    });
  });

  it('refuses a file that isn’t a passwords file', (): void => {
    expect((): unknown => parsePasswordCsv('name,email\nAda,ada@example.com\n')).toThrow(/passwords file/);
  });
});
