import type { HolidayCalendar } from './holiday-calendar';

function google(key: string, region: string, name: string, calendar: string): HolidayCalendar {
  return {
    key,
    region,
    name,
    url: `https://calendar.google.com/calendar/ical/${calendar}%23holiday%40group.v.calendar.google.com/public/basic.ics`,
  };
}

function govUk(key: string, name: string, division: string): HolidayCalendar {
  return { key, region: 'GB', name, url: `https://www.gov.uk/bank-holidays/${division}.ics` };
}

/**
 * Countries' public holidays as published subscriptions, by country name. Orbit has no holidays of
 * its own: these are the public holiday calendars Google publishes (in English) for anyone to
 * subscribe to, and for the United Kingdom, the government's own bank holiday calendars. Each is a
 * read-only subscription, refreshed as any other is.
 */
export const holidayCalendars: ReadonlyArray<HolidayCalendar> = [
  google('AU', 'AU', 'Australia', 'en.australian'),
  google('AT', 'AT', 'Austria', 'en.austrian'),
  google('BR', 'BR', 'Brazil', 'en.brazilian'),
  google('CA', 'CA', 'Canada', 'en.canadian'),
  google('CN', 'CN', 'China', 'en.china'),
  google('DK', 'DK', 'Denmark', 'en.danish'),
  govUk('GB-ENG', 'England and Wales', 'england-and-wales'),
  google('FI', 'FI', 'Finland', 'en.finnish'),
  google('FR', 'FR', 'France', 'en.french'),
  google('DE', 'DE', 'Germany', 'en.german'),
  google('GR', 'GR', 'Greece', 'en.greek'),
  google('HK', 'HK', 'Hong Kong', 'en.hong_kong'),
  google('IN', 'IN', 'India', 'en.indian'),
  google('ID', 'ID', 'Indonesia', 'en.indonesian'),
  google('IE', 'IE', 'Ireland', 'en.irish'),
  google('IT', 'IT', 'Italy', 'en.italian'),
  google('JP', 'JP', 'Japan', 'en.japanese'),
  google('MY', 'MY', 'Malaysia', 'en.malaysia'),
  google('MX', 'MX', 'Mexico', 'en.mexican'),
  google('NL', 'NL', 'Netherlands', 'en.dutch'),
  google('NZ', 'NZ', 'New Zealand', 'en.new_zealand'),
  govUk('GB-NIR', 'Northern Ireland', 'northern-ireland'),
  google('NO', 'NO', 'Norway', 'en.norwegian'),
  google('PH', 'PH', 'Philippines', 'en.philippines'),
  google('PL', 'PL', 'Poland', 'en.polish'),
  google('PT', 'PT', 'Portugal', 'en.portuguese'),
  google('RU', 'RU', 'Russia', 'en.russian'),
  govUk('GB-SCT', 'Scotland', 'scotland'),
  google('SG', 'SG', 'Singapore', 'en.singapore'),
  google('ZA', 'ZA', 'South Africa', 'en.sa'),
  google('KR', 'KR', 'South Korea', 'en.south_korea'),
  google('ES', 'ES', 'Spain', 'en.spain'),
  google('SE', 'SE', 'Sweden', 'en.swedish'),
  google('TW', 'TW', 'Taiwan', 'en.taiwan'),
  google('GB', 'GB', 'United Kingdom', 'en.uk'),
  google('US', 'US', 'United States', 'en.usa'),
];
