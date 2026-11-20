/**
 * A harness's lazy finder for an element (or harness) inside its host, as `locatorFor` returns.
 */
export type Locator<TFound> = () => Promise<TFound>;
