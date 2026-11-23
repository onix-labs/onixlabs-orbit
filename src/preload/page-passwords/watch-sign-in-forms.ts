import type { SignInFieldBox, SignInFill, SignInSubmission } from '@shared/browser/sign-in-form-messages';
import {
  pageFillSignInContract,
  pageSignInFocusedContract,
  pageSignInSettledContract,
  pageSignInSubmittedContract,
} from '@shared/ipc/contracts/page-sign-in-contracts';
import type { ZodSafeParseResult } from 'zod';

import { isShown, type SignInFields, signInFieldsFor } from './sign-in-fields';

/** How long after sending a form the preload watches for it to go away (a sign-in without a new page). */
const settleMs: number = 10_000;
const settleCheckMs: number = 500;
/** How soon after the user's press a field taking focus counts as the user moving into it. */
const pressMs: number = 1000;

/** How the watcher judges events and fields; tests stand in for the browser's own answers. */
export interface SignInJudgement {
  /** Whether the browser made an event from the user's own input. */
  readonly isTrusted: (event: Event) => boolean;
  /** Whether a field is really there for the user. */
  readonly shown: (element: HTMLElement) => boolean;
}

const browserJudgement: SignInJudgement = {
  isTrusted: (event: Event): boolean => event.isTrusted,
  shown: (element: HTMLElement): boolean => isShown(element),
};

/** What the preload needs of Electron's `ipcRenderer`, so tests can stand in for it. */
export interface SignInPort {
  send(channel: string, payload: unknown): void;
  on(channel: string, listener: (event: unknown, payload: unknown) => void): void;
}

/**
 * Watches the page for sign-in forms, in Electron's isolated world, so the page itself never sees
 * Orbit's passwords or messages. It tells the main process when the user moves into a sign-in field
 * (so Orbit can offer the site's saved sign-ins) and when the user sends one (so Orbit can offer
 * to save it), counting only what the user really did (`isTrusted`). It fills a field only when
 * the main process says the user chose a saved sign-in, only into the field the user is still in
 * and the fields of its form the user can see.
 * @param port Electron's `ipcRenderer`.
 * @param page The page's window.
 * @param judgement How events and fields are judged.
 */
export function watchSignInForms(
  port: SignInPort,
  page: Window = window,
  judgement: SignInJudgement = browserJudgement,
): void {
  const { isTrusted, shown } = judgement;
  if (page.top !== page) {
    return;
  }
  let focused: HTMLInputElement | undefined = undefined;
  let lastSent: string | undefined = undefined;
  let lastPress: { readonly target: EventTarget | null; readonly isKey: boolean; readonly at: number } | undefined =
    undefined;

  // A page can focus a field itself, and the browser calls that focus real; only one the user's
  // own press led to (a click on the field or its label, or a key such as Tab) offers sign-ins,
  // so a page can't spring the menu under a click meant for something else.
  const notePress: (event: Event) => void = (event: Event): void => {
    if (isTrusted(event)) {
      lastPress = { target: event.target, isKey: event.type === 'keydown', at: Date.now() };
    }
  };
  page.addEventListener('pointerdown', notePress, { capture: true, passive: true });
  page.addEventListener('keydown', notePress, { capture: true, passive: true });
  const pressLedTo: (field: HTMLInputElement) => boolean = (field: HTMLInputElement): boolean => {
    if (lastPress === undefined || Date.now() - lastPress.at > pressMs) {
      return false;
    }
    if (lastPress.isKey) {
      return true;
    }
    const target: EventTarget | null = lastPress.target;
    return target === field || (target instanceof HTMLLabelElement && target.control === field);
  };

  page.addEventListener(
    'focusin',
    (event: FocusEvent): void => {
      if (!isTrusted(event) || !(event.target instanceof HTMLInputElement)) {
        return;
      }
      const fields: SignInFields | undefined = signInFieldsFor(event.target, shown);
      // Only the field sign-ins were offered for can be filled.
      focused = undefined;
      // A field already typed in is left to the user.
      if (fields === undefined || event.target.value !== '' || !pressLedTo(event.target)) {
        return;
      }
      focused = event.target;
      const box: DOMRect = event.target.getBoundingClientRect();
      const message: SignInFieldBox = {
        x: box.left,
        y: box.top,
        width: box.width,
        height: box.height,
        hasPassword: fields.password !== undefined,
      };
      port.send(pageSignInFocusedContract.channel, message);
    },
    { capture: true, passive: true },
  );

  port.on(pageFillSignInContract.channel, (_event: unknown, payload: unknown): void => {
    const fill: ZodSafeParseResult<SignInFill> = pageFillSignInContract.payload.safeParse(payload);
    // Only into the field the user is still in; the page may have moved them elsewhere since.
    if (!fill.success || focused === undefined || page.document.activeElement !== focused) {
      return;
    }
    // Looked at again now: the page may have hidden or swapped its fields since.
    const fields: SignInFields | undefined = signInFieldsFor(focused, shown);
    if (fields === undefined) {
      return;
    }
    if (fields.username !== undefined) {
      setValue(fields.username, fill.data.username);
    }
    if (fields.password !== undefined && fill.data.password !== undefined) {
      setValue(fields.password, fill.data.password);
    }
  });

  const report: (password: HTMLInputElement | undefined) => void = (password: HTMLInputElement | undefined): void => {
    const fields: SignInFields | undefined = password === undefined ? undefined : signInFieldsFor(password, shown);
    if (fields?.password === undefined || fields.password.value === '') {
      return;
    }
    const submission: SignInSubmission = {
      username: fields.username?.value ?? '',
      password: fields.password.value,
    };
    // A press of Return and the submit it causes are one sending.
    const key: string = `${submission.username}\n${submission.password}`;
    if (key === lastSent) {
      return;
    }
    lastSent = key;
    page.setTimeout((): void => {
      lastSent = undefined;
    }, 2000);
    port.send(pageSignInSubmittedContract.channel, submission);
    watchSettle(port, page, fields.password, shown);
  };

  page.addEventListener(
    'submit',
    (event: SubmitEvent): void => {
      if (isTrusted(event) && event.target instanceof HTMLFormElement) {
        report(shownPasswordIn(event.target, shown));
      }
    },
    { capture: true, passive: true },
  );
  page.addEventListener(
    'keydown',
    (event: KeyboardEvent): void => {
      if (isTrusted(event) && event.key === 'Enter' && event.target instanceof HTMLInputElement) {
        report(shownPasswordIn(event.target.form ?? page.document, shown));
      }
    },
    { capture: true, passive: true },
  );
  // Many sites sign in from a button's click handler, with no form sent at all.
  page.addEventListener(
    'click',
    (event: MouseEvent): void => {
      const target: unknown = event.target;
      if (!isTrusted(event) || !(target instanceof Element)) {
        return;
      }
      const button: Element | null = target.closest('button, input[type="submit"], [role="button"]');
      if (button !== null) {
        const form: HTMLFormElement | null = button.closest('form');
        report(shownPasswordIn(form ?? page.document, shown));
      }
    },
    { capture: true, passive: true },
  );
}

function shownPasswordIn(scope: ParentNode, shown: (element: HTMLElement) => boolean): HTMLInputElement | undefined {
  return [...scope.querySelectorAll<HTMLInputElement>('input[type="password"]')].find(
    (input: HTMLInputElement): boolean => shown(input) && input.value !== '',
  );
}

// A sign-in that changes the page without loading another: the form goes away.
function watchSettle(
  port: SignInPort,
  page: Window,
  password: HTMLInputElement,
  shown: (element: HTMLElement) => boolean,
): void {
  const started: number = Date.now();
  const timer: number = page.setInterval((): void => {
    if (!password.isConnected || !shown(password)) {
      page.clearInterval(timer);
      port.send(pageSignInSettledContract.channel, undefined);
    } else if (Date.now() - started > settleMs) {
      page.clearInterval(timer);
    }
  }, settleCheckMs);
}

// Sets a field as typing would, so the page's own scripts (React's, say) see the change.
function setValue(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}
