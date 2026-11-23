// The filter lists' thread: builds the blocking engine from the lists it is sent (a few hundred
// milliseconds of work) and answers with the engine, serialised, so the main process never waits.
import { type MessagePort, parentPort } from 'node:worker_threads';

import { parseFilterLists } from './parse-filter-lists';

if (parentPort === null) {
  throw new Error('The filter lists’ thread needs a parent.');
}
const port: MessagePort = parentPort;

port.on('message', (message: unknown): void => {
  const lists: ReadonlyArray<string> = Array.isArray(message)
    ? message.filter((list: unknown): list is string => typeof list === 'string')
    : [];
  const serialized: Uint8Array = parseFilterLists(lists).serialize();
  // Handed over rather than copied, where it can be.
  const { buffer } = serialized;
  port.postMessage(serialized, buffer instanceof ArrayBuffer ? [buffer] : []);
});
