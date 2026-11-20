// Runs in every web page while Orbit can't use passkeys (until feature 3.9), before the page's own
// scripts. Ported from Neo. It exposes nothing to the page.
//
// Electron has no prompt for passkey and security-key requests, so such a request waits forever and
// the page never offers its other ways to sign in. This answers those requests at once with
// NotAllowedError, which is what Chrome reports when its prompt is cancelled, so sites fall back to
// passwords, codes or authenticator apps. Quiet requests that only fill in a sign-in field
// (`mediation: 'conditional'`) are left alone: they wait in Chrome too.
import { pagePasskeyDeclinedContract } from '@shared/ipc/contracts/page-passkey-declined-contract';
import { contextBridge, ipcRenderer } from 'electron';

const declinedEvent: string = 'orbit-passkey-declined';

contextBridge.executeInMainWorld({
  // Serialised into the page's world, so it may use nothing from this file.
  func: (eventName: string): void => {
    const credentials: unknown = Reflect.get(navigator, 'credentials');
    if (!(credentials instanceof CredentialsContainer)) {
      return;
    }
    const originalGet: (options?: CredentialRequestOptions) => Promise<Credential | null> =
      credentials.get.bind(credentials);
    const originalCreate: (options?: CredentialCreationOptions) => Promise<Credential | null> =
      credentials.create.bind(credentials);
    const needsPrompt: (options: CredentialRequestOptions | CredentialCreationOptions | undefined) => boolean = (
      options: CredentialRequestOptions | CredentialCreationOptions | undefined,
    ): boolean => {
      if (options?.publicKey === undefined) {
        return false;
      }
      return Reflect.get(options, 'mediation') !== 'conditional';
    };
    const decline: () => Promise<never> = async (): Promise<never> => {
      window.dispatchEvent(new Event(eventName));
      return Promise.reject(
        new DOMException('This browser cannot use passkeys or security keys yet.', 'NotAllowedError'),
      );
    };
    credentials.get = async (options?: CredentialRequestOptions): Promise<Credential | null> =>
      needsPrompt(options) ? decline() : originalGet(options);
    credentials.create = async (options?: CredentialCreationOptions): Promise<Credential | null> =>
      needsPrompt(options) ? decline() : originalCreate(options);
  },
  args: [declinedEvent],
});

// DOM events cross from the page's world to this one. The message names no site: the main process
// takes it from the frame that sent it.
window.addEventListener(declinedEvent, (): void => {
  ipcRenderer.send(pagePasskeyDeclinedContract.channel, undefined);
});
