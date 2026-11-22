import type { AppLinkHandler } from './app-links/app-link-handler';
import type { CertificateGate } from './certificates/certificate-gate';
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
}
