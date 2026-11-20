/**
 * An element of an XML document, with its namespace resolved.
 */
export class XmlElement {
  public constructor(
    public readonly namespace: string,
    public readonly name: string,
    public readonly attributes: Readonly<Record<string, string>>,
    public readonly elements: ReadonlyArray<XmlElement>,
    public readonly text: string,
  ) {}

  /** The child elements with a namespace and local name. */
  public children(namespace: string, name: string): ReadonlyArray<XmlElement> {
    return this.elements.filter(
      (element: XmlElement): boolean => element.namespace === namespace && element.name === name,
    );
  }

  /** The first child element with a namespace and local name. */
  public child(namespace: string, name: string): XmlElement | undefined {
    return this.children(namespace, name)[0];
  }

  /** Every element below this one with a namespace and local name, at any depth. */
  public descendants(namespace: string, name: string): ReadonlyArray<XmlElement> {
    return this.elements.flatMap((element: XmlElement): ReadonlyArray<XmlElement> => [
      ...(element.namespace === namespace && element.name === name ? [element] : []),
      ...element.descendants(namespace, name),
    ]);
  }

  /** The trimmed text of the first descendant with a namespace and local name. */
  public textOf(namespace: string, name: string): string | undefined {
    return this.descendants(namespace, name)[0]?.text.trim();
  }
}
