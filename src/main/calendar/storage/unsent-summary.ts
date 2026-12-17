import { OutboxOperation } from './outbox-operation';

/**
 * Says in a few words what a change that did not reach the account was.
 * @param operation The change.
 * @param title The event's title, when Orbit still knows it.
 * @returns Returns the words, such as `Changed “Team sync”`.
 */
export function unsentSummary(operation: OutboxOperation, title: string): string {
  const named: string = title === '' ? 'an event' : `“${title}”`;
  switch (operation) {
    case OutboxOperation.Create:
      return `Added ${named}`;
    case OutboxOperation.Update:
      return `Changed ${named}`;
    case OutboxOperation.Delete:
      return `Deleted ${named}`;
    case OutboxOperation.Respond:
      return `Answered ${named}`;
    case OutboxOperation.EndSeries:
      return `Ended ${named} early`;
    case OutboxOperation.AddAttachment:
      return `Added a file to ${named}`;
    case OutboxOperation.RemoveAttachment:
      return `Removed a file from ${named}`;
  }
}
