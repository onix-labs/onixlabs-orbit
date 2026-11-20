/**
 * A server sent XML Orbit cannot read.
 */
export class XmlParseError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'XmlParseError';
  }
}
