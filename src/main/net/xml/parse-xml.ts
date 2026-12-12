import { decodeXmlEntities } from './decode-xml-entities';
import { XmlElement } from './xml-element';
import { XmlParseError } from './xml-parse-error';

interface OpenElement {
  readonly prefix: string;
  readonly name: string;
  readonly attributes: Record<string, string>;
  readonly namespaces: ReadonlyMap<string, string>;
  readonly elements: Array<XmlElement>;
  text: string;
}

const attributePattern: RegExp = /([^\s=/>]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
const maximumLength: number = 20_000_000;

function split(qualified: string): readonly [string, string] {
  const colon: number = qualified.indexOf(':');
  return colon < 0 ? ['', qualified] : [qualified.slice(0, colon), qualified.slice(colon + 1)];
}

/**
 * Reads an XML document (a WebDAV multistatus) into elements with resolved namespaces. Comments,
 * processing instructions and doctypes are skipped; CDATA is kept as text.
 * @param text The document.
 * @param largest The longest document read; 20 million characters unless given.
 * @returns Returns the root element.
 * @throws XmlParseError when the document is not well formed.
 */
export function parseXml(text: string, largest: number = maximumLength): XmlElement {
  if (text.length > largest) {
    throw new XmlParseError('The document is too large.');
  }
  const stack: Array<OpenElement> = [];
  let root: XmlElement | undefined;
  let index: number = 0;
  const close: (open: OpenElement) => void = (open: OpenElement): void => {
    const [, local] = split(open.name);
    const element: XmlElement = new XmlElement(
      open.namespaces.get(open.prefix) ?? '',
      local,
      open.attributes,
      open.elements,
      open.text,
    );
    const parent: OpenElement | undefined = stack.at(-1);
    if (parent === undefined) {
      root = element;
    } else {
      parent.elements.push(element);
    }
  };
  while (index < text.length) {
    const lt: number = text.indexOf('<', index);
    if (lt < 0) {
      break;
    }
    const current: OpenElement | undefined = stack.at(-1);
    if (current !== undefined && lt > index) {
      current.text += decodeXmlEntities(text.slice(index, lt));
    }
    if (text.startsWith('<!--', lt)) {
      const end: number = text.indexOf('-->', lt + 4);
      index = end < 0 ? text.length : end + 3;
      continue;
    }
    if (text.startsWith('<![CDATA[', lt)) {
      const end: number = text.indexOf(']]>', lt + 9);
      if (end < 0) {
        throw new XmlParseError('A CDATA section is not closed.');
      }
      if (current !== undefined) {
        current.text += text.slice(lt + 9, end);
      }
      index = end + 3;
      continue;
    }
    if (text.startsWith('<?', lt) || text.startsWith('<!', lt)) {
      const end: number = text.indexOf('>', lt + 2);
      index = end < 0 ? text.length : end + 1;
      continue;
    }
    const gt: number = text.indexOf('>', lt + 1);
    if (gt < 0) {
      throw new XmlParseError('A tag is not closed.');
    }
    const tag: string = text.slice(lt + 1, gt);
    index = gt + 1;
    if (tag.startsWith('/')) {
      const open: OpenElement | undefined = stack.pop();
      if (open?.name !== tag.slice(1).trim()) {
        throw new XmlParseError(`</${tag.slice(1)}> does not close the open element.`);
      }
      close(open);
      continue;
    }
    const isEmpty: boolean = tag.endsWith('/');
    const body: string = isEmpty ? tag.slice(0, -1) : tag;
    const nameMatch: RegExpExecArray | null = /^[^\s/>]+/.exec(body);
    if (nameMatch === null) {
      throw new XmlParseError('A tag has no name.');
    }
    const namespaces: Map<string, string> = new Map<string, string>(current?.namespaces ?? []);
    const attributes: Record<string, string> = {};
    for (const match of body.slice(nameMatch[0].length).matchAll(attributePattern)) {
      const attributeName: string = match[1] ?? '';
      const value: string = decodeXmlEntities(match[3] ?? match[4] ?? '');
      if (attributeName === 'xmlns') {
        namespaces.set('', value);
      } else if (attributeName.startsWith('xmlns:')) {
        namespaces.set(attributeName.slice(6), value);
      } else {
        attributes[attributeName] = value;
      }
    }
    const [prefix] = split(nameMatch[0]);
    const open: OpenElement = { prefix, name: nameMatch[0], attributes, namespaces, elements: [], text: '' };
    if (isEmpty) {
      close(open);
    } else {
      stack.push(open);
    }
  }
  if (stack.length > 0 || root === undefined) {
    throw new XmlParseError('The document ends inside an element.');
  }
  return root;
}
