// @vitest-environment jsdom
import { PageChannel } from '@shared/ipc/page-channel';
import { beforeEach, describe, expect, it } from 'vitest';

import { isShown, signInFieldsFor } from './sign-in-fields';
import { type SignInJudgement, type SignInPort, watchSignInForms } from './watch-sign-in-forms';

class FakePort implements SignInPort {
  public readonly sent: Array<{ readonly channel: string; readonly payload: unknown }> = [];
  private readonly listeners: Map<string, (event: unknown, payload: unknown) => void> = new Map<
    string,
    (event: unknown, payload: unknown) => void
  >();

  public send(channel: string, payload: unknown): void {
    this.sent.push({ channel, payload });
  }

  public on(channel: string, listener: (event: unknown, payload: unknown) => void): void {
    this.listeners.set(channel, listener);
  }

  public deliver(channel: string, payload: unknown): void {
    this.listeners.get(channel)?.({}, payload);
  }

  public channels(): ReadonlyArray<string> {
    return this.sent.map((message: { readonly channel: string }): string => message.channel);
  }
}

// jsdom lays nothing out, so every field "takes room"; what CSS and attributes hide still counts.
const shown: (element: HTMLElement) => boolean = (element: HTMLElement): boolean =>
  isShown(element, (): boolean => true);
const trusted: SignInJudgement = { isTrusted: (): boolean => true, shown };

function input(id: string): HTMLInputElement {
  const found: HTMLElement | null = document.getElementById(id);
  if (!(found instanceof HTMLInputElement)) {
    throw new Error(`No field ${id}.`);
  }
  return found;
}

describe('signInFieldsFor', (): void => {
  beforeEach((): void => {
    document.body.innerHTML = `
      <form id="sign-in">
        <input id="search" type="search">
        <input id="user" type="email">
        <input id="trap" type="text" style="display: none">
        <input id="password" type="password">
        <input id="hidden-password" type="password" hidden>
      </form>
      <form id="sign-up"><input id="new-user"><input id="new-1" type="password"><input id="new-2" type="password"></form>
      <form id="step"><input id="step-user" type="email" autocomplete="username"></form>
      <form id="plain"><input id="name" type="text"></form>`;
  });

  it('pairs the password with the username field the user can see before it', (): void => {
    expect(signInFieldsFor(input('password'), shown)).toEqual({ username: input('user'), password: input('password') });
    expect(signInFieldsFor(input('user'), shown)?.password).toBe(input('password'));
  });

  it('never counts a hidden field, nor a field the user is not in a sign-in form', (): void => {
    expect(signInFieldsFor(input('hidden-password'), shown)).toBeUndefined();
    expect(signInFieldsFor(input('trap'), shown)).toBeUndefined();
    expect(signInFieldsFor(input('search'), shown)).toBeUndefined();
    expect(signInFieldsFor(input('name'), shown)).toBeUndefined();
  });

  it('treats a form with two passwords as no sign-in, and a named username step as one', (): void => {
    expect(signInFieldsFor(input('new-1'), shown)).toBeUndefined();
    expect(signInFieldsFor(input('step-user'), shown)).toEqual({ username: input('step-user'), password: undefined });
  });

  it('sees through see-through and invisible ancestors', (): void => {
    document.body.innerHTML = `<div style="opacity: 0"><input id="a" type="password"></div>
      <div style="visibility: hidden"><input id="b" type="password"></div>`;
    expect(shown(input('a'))).toBe(false);
    expect(shown(input('b'))).toBe(false);
  });
});

describe('watchSignInForms', (): void => {
  let port: FakePort;

  beforeEach((): void => {
    document.body.innerHTML = `
      <form id="sign-in">
        <input id="user" type="email">
        <input id="trap" type="text" style="opacity: 0">
        <input id="password" type="password">
        <button id="go" type="submit">Sign in</button>
      </form>
      <input id="elsewhere" type="text">`;
    port = new FakePort();
  });

  // The user clicks into a field.
  function focus(id: string): void {
    input(id).dispatchEvent(new Event('pointerdown', { bubbles: true }));
    input(id).focus();
  }

  it('says where the sign-in field the user moved into is, and nothing for other fields', (): void => {
    watchSignInForms(port, window, trusted);
    focus('elsewhere');
    expect(port.sent).toEqual([]);
    focus('password');
    expect(port.sent).toEqual([
      { channel: PageChannel.SignInFocused, payload: { x: 0, y: 0, width: 0, height: 0, hasPassword: true } },
    ]);
  });

  it('fills the fields the user can see, of the form they are in, once Orbit says so', (): void => {
    watchSignInForms(port, window, trusted);
    focus('user');
    port.deliver(PageChannel.FillSignIn, { username: 'ada@example.com', password: 'secret' });
    expect(input('user').value).toBe('ada@example.com');
    expect(input('password').value).toBe('secret');
    expect(input('trap').value).toBe('');
  });

  it('fills nothing once the user has left the field, or when the message is malformed', (): void => {
    watchSignInForms(port, window, trusted);
    focus('user');
    focus('elsewhere');
    port.deliver(PageChannel.FillSignIn, { username: 'ada@example.com', password: 'secret' });
    focus('user');
    port.deliver(PageChannel.FillSignIn, { username: 42 });
    expect(input('user').value).toBe('');
    expect(input('password').value).toBe('');
  });

  it('offers nothing when the page moves the user into a field itself', (): void => {
    watchSignInForms(port, window, trusted);
    input('password').focus();
    expect(port.sent).toEqual([]);
  });

  it('ignores events the page made itself: a scripted press can’t lead to a fill', (): void => {
    watchSignInForms(port, window, { isTrusted: (event: Event): boolean => event.isTrusted, shown });
    focus('password');
    port.deliver(PageChannel.FillSignIn, { username: 'ada@example.com', password: 'secret' });
    input('password').value = 'typed';
    document.getElementById('sign-in')?.dispatchEvent(new Event('submit', { bubbles: true }));
    expect(port.sent).toEqual([]);
    expect(input('user').value).toBe('');
  });

  it('reports a sign-in sent with its username and password, once', (): void => {
    watchSignInForms(port, window, trusted);
    input('user').value = 'ada@example.com';
    input('password').value = 'secret';
    input('password').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    document.getElementById('sign-in')?.dispatchEvent(new Event('submit', { bubbles: true }));
    expect(port.sent).toEqual([
      { channel: PageChannel.SignInSubmitted, payload: { username: 'ada@example.com', password: 'secret' } },
    ]);
  });

  it('does nothing inside a frame', (): void => {
    const frame: HTMLIFrameElement = document.createElement('iframe');
    document.body.append(frame);
    const framed: Window | null = frame.contentWindow;
    if (framed === null) {
      throw new Error('The frame has no window.');
    }
    framed.document.body.innerHTML = '<form><input id="user" type="email"><input id="password" type="password"></form>';
    watchSignInForms(port, framed, trusted);
    const field: HTMLElement | null = framed.document.getElementById('password');
    field?.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    field?.focus();
    expect(port.sent).toEqual([]);
  });
});
