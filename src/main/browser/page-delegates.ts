import type { AppLinkHandler } from './app-links/app-link-handler';
import type { CertificateGate } from './certificates/certificate-gate';
import type { PopupBlocker } from './popup-blocking/popup-blocker';
import type { LocalFileAccess } from './local-files/local-file-access';
import type { PagePromptHandler } from './page-prompts/page-prompt-handler';

/**
 * What a page view hands to the rest of the browser to decide: the links it follows to other apps,
 * and the prompts it needs a person for.
 */
export interface PageDelegates {
  readonly appLinks: AppLinkHandler;
  readonly prompts: PagePromptHandler;
  /**
   * Decides about certificates Chromium can't trust. Without it (as for docked apps), every such
   * certificate is refused.
   */
  readonly certificates?: CertificateGate | undefined;
  /** The local files the user opened, which the page may show. Without it, no local file loads. */
  readonly localFiles?: LocalFileAccess | undefined;
  /** Blocks the pop-ups a page opens without a click. Without it (docked apps), pop-ups aren't blocked. */
  readonly popups?: PopupBlocker | undefined;
}
