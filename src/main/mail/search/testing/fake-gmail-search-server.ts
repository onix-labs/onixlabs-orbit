import { HttpClient } from '../../../net/http-client';
import type { HttpRequest } from '../../../net/http-request';
import type { HttpResponse } from '../../../net/http-response';
import { jsonResponse } from '../../mailbox-settings/testing/json-response';
import { readSearchTerms } from './read-search-terms';
import type { SearchTerm } from './search-term';
import type { SearchTestMessage } from './search-test-message';

/** Gmail's message search (`q`) over messages it is given, for tests. */
export class FakeGmailSearchServer extends HttpClient {
  public constructor(private readonly messages: ReadonlyArray<SearchTestMessage>) {
    super();
  }

  public async send(request: HttpRequest): Promise<HttpResponse> {
    await Promise.resolve();
    const url: URL = new URL(request.url);
    const id: string | undefined = /\/messages\/([^/]+)$/.exec(url.pathname)?.[1];
    if (id !== undefined) {
      const message: SearchTestMessage | undefined = this.messages.find(
        (each: SearchTestMessage): boolean => each.id === decodeURIComponent(id),
      );
      return message === undefined ? jsonResponse(404) : jsonResponse(200, toGmail(message));
    }
    const terms: ReadonlyArray<SearchTerm> = readSearchTerms(url.searchParams.get('q') ?? '');
    const found: ReadonlyArray<SearchTestMessage> = this.messages
      .filter((message: SearchTestMessage): boolean =>
        terms.every((term: SearchTerm): boolean => isMatch(message, term)),
      )
      .slice(0, Number(url.searchParams.get('maxResults')));
    return jsonResponse(200, {
      messages: found.map((message: SearchTestMessage): unknown => ({
        id: message.id,
        threadId: `thread-${message.id}`,
      })),
    });
  }
}

function isMatch(message: SearchTestMessage, term: SearchTerm): boolean {
  const value: string = term.value.toLowerCase();
  switch (term.property) {
    case '':
      return `${message.subject} ${message.text} ${message.fromName} ${message.fromAddress}`
        .toLowerCase()
        .includes(value);
    case 'from':
      return `${message.fromName} ${message.fromAddress}`.toLowerCase().includes(value);
    case 'to':
      return message.toAddress.toLowerCase().includes(value);
    case 'has':
      return value === 'attachment' && message.hasAttachment;
    case 'is':
      return (value === 'unread' && !message.isRead) || (value === 'starred' && message.isFlagged);
    case 'after':
      return Date.parse(message.receivedAt) > gmailTimeOf(value);
    case 'before':
      return Date.parse(message.receivedAt) < gmailTimeOf(value);
    default:
      throw new Error(`Gmail has no operator ${term.property}`);
  }
}

// Seconds since 1970, or a day, which Gmail reads as midnight in California.
function gmailTimeOf(value: string): number {
  return /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(`${value.replaceAll('/', '-')}T00:00:00-08:00`);
}

function toGmail(message: SearchTestMessage): unknown {
  return {
    id: message.id,
    threadId: `thread-${message.id}`,
    labelIds: ['INBOX', ...(message.isRead ? [] : ['UNREAD']), ...(message.isFlagged ? ['STARRED'] : [])],
    snippet: message.text,
    internalDate: String(Date.parse(message.receivedAt)),
    payload: {
      mimeType: message.hasAttachment ? 'multipart/mixed' : 'text/plain',
      headers: [
        { name: 'From', value: `"${message.fromName}" <${message.fromAddress}>` },
        { name: 'To', value: message.toAddress },
        { name: 'Subject', value: message.subject },
      ],
    },
  };
}
