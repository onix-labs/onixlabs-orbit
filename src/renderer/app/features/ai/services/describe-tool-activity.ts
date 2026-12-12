const places: ReadonlyMap<string, string> = new Map<string, string>([
  ['mail', 'your mail'],
  ['calendar', 'your calendar'],
  ['todos', 'your to-dos'],
  ['notes', 'your notes'],
  ['browser', 'your tabs'],
]);

const verbs: ReadonlyMap<string, string> = new Map<string, string>([
  ['list', 'Reading'],
  ['read', 'Reading'],
  ['search', 'Searching'],
  ['find', 'Searching'],
  ['create', 'Adding to'],
  ['add', 'Adding to'],
  ['book', 'Adding to'],
  ['import', 'Adding to'],
  ['update', 'Updating'],
  ['complete', 'Updating'],
  ['flag', 'Updating'],
  ['mark', 'Updating'],
  ['move', 'Updating'],
  ['respond', 'Updating'],
  ['delete', 'Removing from'],
  ['close', 'Updating'],
  ['send', 'Sending from'],
  ['draft', 'Writing in'],
  ['open', 'Opening'],
]);

const whole: ReadonlyMap<string, string> = new Map<string, string>([
  ['browser.search-web', 'Searching the web…'],
  ['browser.read-page', 'Reading a web page…'],
  ['browser.open-tab', 'Opening a tab…'],
]);

/**
 * Says what the agent is doing while one of its actions runs, from the action's name: `mail.list-messages`
 * is "Reading your mail…".
 * @param name The action's name.
 * @returns Returns the line to show.
 */
export function describeToolActivity(name: string): string {
  const known: string | undefined = whole.get(name);
  if (known !== undefined) {
    return known;
  }
  const [part = '', action = ''] = name.split('.');
  const place: string = places.get(part) ?? part;
  const verb: string | undefined = verbs.get(action.split('-')[0] ?? '');
  return verb === undefined ? `Working in ${place}…` : `${verb} ${place}…`;
}
