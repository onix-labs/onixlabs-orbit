import { describe, expect, it } from 'vitest';

import { parseXml } from './parse-xml';
import type { XmlElement } from './xml-element';
import { XmlParseError } from './xml-parse-error';

describe('parseXml', (): void => {
  it('resolves namespaces, entities and CDATA', (): void => {
    const root: XmlElement = parseXml(
      '<?xml version="1.0"?><!-- hi --><d:multistatus xmlns:d="DAV:" xmlns="urn:x"><d:response><d:href>/a&amp;b&#x20;c</d:href><item attr=\'1\'><![CDATA[<raw>]]></item><empty/></d:response></d:multistatus>',
    );
    expect(root).toMatchObject({ namespace: 'DAV:', name: 'multistatus' });
    const response: XmlElement | undefined = root.child('DAV:', 'response');
    expect(response?.textOf('DAV:', 'href')).toBe('/a&b c');
    expect(response?.child('urn:x', 'item')).toMatchObject({ text: '<raw>', attributes: { attr: '1' } });
    expect(response?.child('urn:x', 'empty')).toBeDefined();
  });

  it('refuses documents that are not well formed', (): void => {
    expect((): XmlElement => parseXml('<a><b></a>')).toThrow(XmlParseError);
    expect((): XmlElement => parseXml('<a>')).toThrow(XmlParseError);
  });
});
