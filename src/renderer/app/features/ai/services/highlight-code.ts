import { escapeHtml } from '@shared/mail/escape-html';

const keywords: ReadonlySet<string> = new Set<string>([
  'abstract',
  'and',
  'as',
  'async',
  'await',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'def',
  'default',
  'do',
  'elif',
  'else',
  'enum',
  'export',
  'extends',
  'false',
  'fi',
  'finally',
  'fn',
  'for',
  'from',
  'func',
  'function',
  'if',
  'impl',
  'implements',
  'import',
  'in',
  'interface',
  'is',
  'lambda',
  'let',
  'match',
  'mut',
  'new',
  'nil',
  'none',
  'None',
  'not',
  'null',
  'or',
  'package',
  'private',
  'protected',
  'pub',
  'public',
  'readonly',
  'return',
  'select',
  'self',
  'static',
  'struct',
  'super',
  'switch',
  'then',
  'this',
  'throw',
  'true',
  'True',
  'False',
  'try',
  'type',
  'typeof',
  'undefined',
  'use',
  'var',
  'void',
  'where',
  'while',
  'with',
  'yield',
]);

// Languages whose comments start with `#` rather than `//`.
const hashComments: ReadonlySet<string> = new Set<string>([
  'bash',
  'sh',
  'shell',
  'zsh',
  'python',
  'py',
  'ruby',
  'rb',
  'yaml',
  'yml',
  'toml',
  'r',
  'perl',
  'powershell',
  'ps1',
  'dockerfile',
  'makefile',
]);

const slashToken: RegExp =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)/g;
const hashToken: RegExp =
  /(#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)/g;

function span(kind: string, text: string): string {
  return `<span class="tok-${kind}">${escapeHtml(text)}</span>`;
}

/**
 * Colours a piece of code: comments, strings, numbers and common keywords, for any language,
 * without trying to understand it. Everything is escaped, so the result is safe to show.
 * @param code The code.
 * @param language The language the answer named, or `''`.
 * @returns Returns the code as HTML.
 */
export function highlightCode(code: string, language: string): string {
  const pattern: RegExp = new RegExp(hashComments.has(language.toLowerCase()) ? hashToken : slashToken);
  let html: string = '';
  let last: number = 0;
  for (const match of code.matchAll(pattern)) {
    const [whole, comment, text, number, word] = match;
    html += escapeHtml(code.slice(last, match.index));
    last = match.index + whole.length;
    if (comment !== undefined) {
      html += span('comment', comment);
    } else if (text !== undefined) {
      html += span('string', text);
    } else if (number !== undefined) {
      html += span('number', number);
    } else if (word !== undefined && keywords.has(word)) {
      html += span('keyword', word);
    } else {
      html += escapeHtml(whole);
    }
  }
  return html + escapeHtml(code.slice(last));
}
