import { HttpClient } from '../../../net/http-client';
import type { HttpRequest } from '../../../net/http-request';
import type { HttpResponse } from '../../../net/http-response';
import { jsonResponse } from '../../mailbox-settings/testing/json-response';
import { readSearchTerms } from './read-search-terms';
import type { SearchTerm } from './search-term';
import type { SearchTestMessage } from './search-test-message';

/** Microsoft Graph's message search (`$search`, in KQL) over messages it is given, for tests. */
export class FakeGraphSearchServer extends HttpClient {
  public constructor(private readonly messages: ReadonlyArray<SearchTestMessage>) {
    super();
  }

  public async send(request: HttpRequest): Promise<HttpResponse> {
    await Promise.resolve();
    const url: URL = new URL(request.url);
    const search: string = url.searchParams.get('$search') ?? '';
    // The whole search is one quoted string, the quotes inside it escaped.
    if (!/^"(?:[^"\\]|\\")*"$/.test(search)) {
      return jsonResponse(400, { error: { code: 'BadRequest' } });
    }
    const terms: ReadonlyArray<SearchTerm> = readSearchTerms(search.slice(1, -1).replaceAll('\\"', '"'));
    const found: ReadonlyArray<SearchTestMessage> = this.messages
      .filter((message: SearchTestMessage): boolean =>
        terms.every((term: SearchTerm): boolean => isMatch(message, term)),
      )
      .slice(0, Number(url.searchParams.get('$top')));
    return jsonResponse(200, { value: found.map(toGraph) });
  }
}

function isMatch(message: SearchTestMessage, term: SearchTerm): boolean {
  const value: string = term.value.toLowerCase();
  switch (`${term.property}${term.operator}`) {
    case '':
      return `${message.subject} ${message.text} ${message.fromName} ${message.fromAddress}`
        .toLowerCase()
        .includes(value);
    case 'from:':
      return `${message.fromName} ${message.fromAddress}`.toLowerCase().includes(value);
    case 'to:':
      return message.toAddress.toLowerCase().includes(value);
    case 'hasAttachments:':
      return String(message.hasAttachment) === value;
    // This mailbox keeps Sydney's time, eleven hours ahead, to show the mailbox's clock doesn't matter.
    case 'received>=':
      return Date.parse(message.receivedAt) >= Date.parse(`${value}T00:00:00+11:00`);
    case 'received<':
      return Date.parse(message.receivedAt) < Date.parse(`${value}T00:00:00+11:00`);
    default:
      throw new Error(`Graph has no property ${term.property}${term.operator}`);
  }
}

function toGraph(message: SearchTestMessage): unknown {
  return {
    id: message.id,
    conversationId: `thread-${message.id}`,
    subject: message.subject,
    bodyPreview: message.text,
    from: { emailAddress: { name: message.fromName, address: message.fromAddress } },
    toRecipients: [{ emailAddress: { address: message.toAddress } }],
    receivedDateTime: message.receivedAt,
    isRead: message.isRead,
    flag: { flagStatus: message.isFlagged ? 'flagged' : 'notFlagged' },
    hasAttachments: message.hasAttachment,
    parentFolderId: 'inbox-id',
  };
}
