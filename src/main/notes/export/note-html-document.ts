import { escapeHtml } from '@shared/notes/markdown/escape-html';

/**
 * Wraps a rendered note in a standalone HTML page. The page's own content security policy lets
 * nothing run and nothing load except the images embedded in it, whoever opens it later.
 * @param title The note's title.
 * @param content The rendered note.
 * @returns Returns the page.
 */
export function noteHtmlDocument(title: string, content: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: https:; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="ONIXLabs Orbit">
<title>${escapeHtml(title)}</title>
<style>
body { max-width: 46rem; margin: 3rem auto; padding: 0 1.5rem; font: 16px/1.6 system-ui, sans-serif; color: #212529; }
img { max-width: 100%; }
pre { padding: 1rem; overflow-x: auto; background: #f1f3f5; border-radius: 0.5rem; }
code { font-family: ui-monospace, monospace; }
blockquote { margin-left: 0; padding-left: 1rem; border-left: 3px solid #ced4da; color: #495057; }
table { border-collapse: collapse; }
th, td { padding: 0.25rem 0.75rem; border: 1px solid #ced4da; }
.wiki-link { color: inherit; text-decoration: underline dotted; }
@page { margin: 2cm; }
@media print {
  body { max-width: none; margin: 0; padding: 0; font-size: 11pt; }
  pre { white-space: pre-wrap; }
  img, pre, blockquote, table { break-inside: avoid; }
  h1, h2, h3, h4 { break-after: avoid; }
}
</style>
</head>
<body>
${content}
</body>
</html>
`;
}
