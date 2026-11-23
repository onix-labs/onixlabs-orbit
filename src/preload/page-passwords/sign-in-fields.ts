/** The fields of a sign-in form: the password (absent on a username-only step) and the username. */
export interface SignInFields {
  readonly username: HTMLInputElement | undefined;
  readonly password: HTMLInputElement | undefined;
}

/** Input types a username is typed into. */
const usernameTypes: ReadonlySet<string> = new Set<string>(['text', 'email', 'tel']);

/**
 * Whether an element is really there for the user: not hidden, not see-through, not shrunk to
 * nothing and not pushed off the page. A page hiding a field to catch a filled-in password gets
 * nothing, because hidden fields are never filled.
 * @param element The element.
 * @param hasBox Whether it takes up room on screen (checked by its box, which tests replace).
 */
export function isShown(element: HTMLElement, hasBox: (element: HTMLElement) => boolean = takesRoom): boolean {
  if (element instanceof HTMLInputElement && (element.type === 'hidden' || element.disabled || element.readOnly)) {
    return false;
  }
  const view: Window | null = element.ownerDocument.defaultView;
  for (let node: HTMLElement | null = element; node !== null; node = node.parentElement) {
    if (node.hidden || node.inert) {
      return false;
    }
    const style: CSSStyleDeclaration | undefined = view?.getComputedStyle(node);
    if (
      style !== undefined &&
      (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.1)
    ) {
      return false;
    }
  }
  return hasBox(element);
}

/**
 * The sign-in fields that go with the one the user is in, from its form (or the page, for fields
 * outside one). Only fields the user can see count. A form with more than one password field (a
 * sign-up or a password change) isn't a sign-in form.
 * @param field The field the user is in.
 * @param shown Whether a field is really there (see {@link isShown}).
 * @returns Returns the fields, or `undefined` when the field isn't part of a sign-in form.
 */
export function signInFieldsFor(
  field: HTMLInputElement,
  shown: (element: HTMLElement) => boolean = isShown,
): SignInFields | undefined {
  if (!shown(field)) {
    return undefined;
  }
  const scope: ParentNode = field.form ?? field.ownerDocument;
  const inputs: ReadonlyArray<HTMLInputElement> = [...scope.querySelectorAll('input')].filter(
    (input: HTMLInputElement): boolean => shown(input),
  );
  const passwords: ReadonlyArray<HTMLInputElement> = inputs.filter(
    (input: HTMLInputElement): boolean => input.type === 'password',
  );
  if (passwords.length > 1) {
    return undefined;
  }
  const [password] = passwords;
  if (password === undefined) {
    // A username-only first step (as Google's and Microsoft's are), named as one by the site.
    return isUsernameField(field) && /\b(username|email)\b/.test(field.autocomplete)
      ? { username: field, password: undefined }
      : undefined;
  }
  const username: HTMLInputElement | undefined = inputs
    .filter(
      (input: HTMLInputElement): boolean =>
        isUsernameField(input) && (input.compareDocumentPosition(password) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    )
    .at(-1);
  return field === password || field === username ? { username, password } : undefined;
}

function isUsernameField(input: HTMLInputElement): boolean {
  return usernameTypes.has(input.type);
}

// Big enough to see, and inside the page: a field placed off its left, top or right edge (a
// common way to hide one) is not. Below the fold is fine; the page scrolls there.
function takesRoom(element: HTMLElement): boolean {
  const box: DOMRect = element.getBoundingClientRect();
  const view: Window | null = element.ownerDocument.defaultView;
  const scrollX: number = view?.scrollX ?? 0;
  const scrollY: number = view?.scrollY ?? 0;
  const pageWidth: number = element.ownerDocument.documentElement.scrollWidth;
  return (
    box.width >= 4 &&
    box.height >= 4 &&
    box.right + scrollX > 0 &&
    box.bottom + scrollY > 0 &&
    box.left + scrollX < pageWidth
  );
}
