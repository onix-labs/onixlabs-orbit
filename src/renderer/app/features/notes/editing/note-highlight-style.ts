import { HighlightStyle } from '@codemirror/language';
import { tags } from '@lezer/highlight';

/**
 * Colours for the note's Markdown and for code in fenced blocks, from Pebble's palette so they
 * follow light and dark appearance.
 */
export const noteHighlightStyle: HighlightStyle = HighlightStyle.define([
  { tag: tags.heading, color: 'var(--pebble-heading)', fontWeight: 'var(--pebble-weight-semibold)' },
  { tag: tags.strong, fontWeight: 'var(--pebble-weight-bold)' },
  { tag: tags.emphasis, fontStyle: 'italic' },
  { tag: tags.strikethrough, textDecoration: 'line-through' },
  { tag: [tags.link, tags.url], color: 'var(--pebble-info)' },
  { tag: [tags.processingInstruction, tags.contentSeparator, tags.meta], color: 'var(--pebble-text-muted)' },
  { tag: tags.quote, color: 'var(--pebble-text-muted)' },
  { tag: tags.monospace, fontFamily: 'var(--pebble-font-mono)' },
  { tag: [tags.keyword, tags.modifier, tags.operatorKeyword], color: 'var(--pebble-brand-violet)' },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], color: 'var(--pebble-brand-green)' },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: 'var(--pebble-brand-amber)' },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: 'var(--pebble-text-muted)', fontStyle: 'italic' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: 'var(--pebble-brand-blue)' },
  { tag: [tags.typeName, tags.className, tags.namespace], color: 'var(--pebble-brand-teal)' },
  { tag: [tags.propertyName, tags.attributeName], color: 'var(--pebble-brand-cyan)' },
  { tag: [tags.tagName, tags.angleBracket], color: 'var(--pebble-brand-coral)' },
  { tag: tags.invalid, color: 'var(--pebble-danger)' },
]);
