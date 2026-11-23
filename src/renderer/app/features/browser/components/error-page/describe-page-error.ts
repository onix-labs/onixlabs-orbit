import { PageErrorKind } from '@shared/browser/page-error-kind';

import type { PageErrorText } from './page-error-text';

/**
 * What Orbit's error page says for each kind of failure.
 * @param kind The kind of failure.
 * @param host The site's name.
 * @returns Returns the heading and the advice.
 */
export function describePageError(kind: PageErrorKind, host: string): PageErrorText {
  switch (kind) {
    case PageErrorKind.Offline:
      return { icon: 'wifi-off', heading: 'You’re offline', advice: 'Check your internet connection, then try again.' };
    case PageErrorKind.NotFound:
      return {
        icon: 'world-question',
        heading: `Can’t find ${host}`,
        advice: 'Check the address for typing mistakes. The site may also have moved or closed.',
      };
    case PageErrorKind.Unreachable:
      return {
        icon: 'plug-connected-x',
        heading: `${host} didn’t answer`,
        advice: 'The site may be down or busy. Try again in a moment.',
      };
    case PageErrorKind.Certificate:
      return {
        icon: 'shield-x',
        heading: 'This connection isn’t private',
        advice:
          `Orbit can’t confirm this really is ${host}: its security certificate isn’t valid. Someone may be ` +
          'trying to read what you send it.',
      };
    case PageErrorKind.Blocked:
      return {
        icon: 'ban',
        heading: 'This page was blocked',
        advice: 'Orbit or your network stopped this page from loading.',
      };
    case PageErrorKind.Crashed:
      return {
        icon: 'bug',
        heading: 'This page stopped working',
        advice: `Something went wrong while ${host} was showing. Reload it to try again.`,
      };
    case PageErrorKind.NotSecure:
      return {
        icon: 'lock-open',
        heading: `${host} doesn’t offer a secure connection`,
        advice:
          'Orbit tried to open it securely, as you asked, and couldn’t. Anyone on your network could see or ' +
          'change what you send it, and what it shows you.',
      };
    case PageErrorKind.Other:
      return { icon: 'alert-triangle', heading: 'This page didn’t load', advice: 'Something went wrong. Try again.' };
  }
}
