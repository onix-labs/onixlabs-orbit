import type { Config } from 'dompurify';

/**
 * DOMPurify's rules for HTML Orbit did not write: a message's body, or an AI answer that may echo
 * one. Beyond what DOMPurify always removes (scripts, event handlers, `javascript:` addresses), no
 * forms or controls a page could use to fake Orbit's own, no frames, plug-ins, media or document
 * metadata, and no attributes that load, post or move focus.
 */
export const untrustedHtmlRules: Config = {
  ALLOW_DATA_ATTR: false,
  FORBID_TAGS: [
    'form',
    'input',
    'button',
    'textarea',
    'select',
    'option',
    'optgroup',
    'fieldset',
    'iframe',
    'frame',
    'frameset',
    'object',
    'embed',
    'applet',
    'portal',
    'link',
    'meta',
    'base',
    'script',
    'noscript',
    'audio',
    'video',
    'source',
    'track',
    'dialog',
    'template',
    'title',
  ],
  FORBID_ATTR: ['srcset', 'ping', 'action', 'formaction', 'autofocus', 'target'],
};
