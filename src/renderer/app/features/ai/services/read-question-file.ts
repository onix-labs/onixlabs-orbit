import { ChatFileKind } from '@shared/ai/chat-file-kind';
import { chatFileLimits } from '@shared/ai/chat-file-limits';

import type { QuestionFileReading } from './question-file-reading';

const imageTypesByExtension: ReadonlyMap<string, string> = new Map<string, string>([
  ['png', 'image/png'],
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['gif', 'image/gif'],
  ['webp', 'image/webp'],
]);
const textExtensions: ReadonlySet<string> = new Set<string>(
  (
    'txt text md markdown csv tsv log json jsonl xml yaml yml toml ini cfg conf env ics vcf html htm css scss less ' +
    'js mjs cjs jsx ts tsx py rb go rs java kt kts swift c h cc cpp hpp cs php pl sh bash zsh fish ps1 sql r lua ' +
    'dart scala clj ex exs erl hs ml vue svelte graphql gql proto tex srt vtt diff patch'
  ).split(' '),
);
const textTypes: ReadonlySet<string> = new Set<string>([
  'application/json',
  'application/xml',
  'application/x-yaml',
  'application/yaml',
  'application/javascript',
  'application/typescript',
  'application/x-sh',
  'application/sql',
  'application/toml',
]);
const controlCharacters: RegExp = /[\u0000-\u0008\u000b\u000e-\u001f]/;
const chunkLength: number = 0x8000;

function extensionOf(name: string): string {
  const dot: number = name.lastIndexOf('.');
  return dot === -1 ? '' : name.slice(dot + 1).toLowerCase();
}

function refused(problem: string): QuestionFileReading {
  return { file: undefined, problem };
}

function toBase64(bytes: Uint8Array): string {
  let binary: string = '';
  for (let start: number = 0; start < bytes.length; start += chunkLength) {
    binary += String.fromCharCode(...bytes.subarray(start, start + chunkLength));
  }
  return btoa(binary);
}

async function readImage(file: File, mediaType: string, canSeeImages: boolean): Promise<QuestionFileReading> {
  if (!canSeeImages) {
    return refused(
      `This agent’s AI service can’t look at pictures, so “${file.name}” wasn’t added. To send pictures, choose Claude, ChatGPT, Gemini or Grok for this agent in Assistant settings.`,
    );
  }
  if (file.size > chatFileLimits.imageBytes) {
    return refused(`“${file.name}” is larger than 5 MB, the most a picture can be.`);
  }
  const bytes: Uint8Array = new Uint8Array(await file.arrayBuffer());
  return {
    file: { kind: ChatFileKind.Image, name: file.name, mediaType, content: toBase64(bytes) },
    problem: undefined,
  };
}

async function readText(file: File): Promise<QuestionFileReading> {
  const tooLong: string = `“${file.name}” is too long: a text file can be up to ${chatFileLimits.textLength.toLocaleString('en-GB')} characters.`;
  // UTF-8 takes at most four bytes a character, so a file larger than that is too long for certain.
  if (file.size > chatFileLimits.textLength * 4) {
    return refused(tooLong);
  }
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    return refused(`“${file.name}” isn’t readable text, so it wasn’t added.`);
  }
  if (controlCharacters.test(text)) {
    return refused(`“${file.name}” isn’t readable text, so it wasn’t added.`);
  }
  if (text.length > chatFileLimits.textLength) {
    return refused(tooLong);
  }
  return {
    file: { kind: ChatFileKind.Text, name: file.name, mediaType: file.type || 'text/plain', content: text },
    problem: undefined,
  };
}

/**
 * Reads a file the user picked or dropped onto the question box. Pictures (PNG, JPEG, GIF, WebP)
 * go to the model as pictures, when its service can look at them; text files (plain text,
 * Markdown, CSV, JSON, code) go as text. Orbit has nothing that reads the text out of a PDF, so a
 * PDF is refused, saying so, as is anything else.
 * @param file The file.
 * @param canSeeImages Whether the agent's service can look at pictures.
 * @returns Returns the file to send, or why it wasn't added.
 */
export async function readQuestionFile(file: File, canSeeImages: boolean): Promise<QuestionFileReading> {
  const extension: string = extensionOf(file.name);
  if (file.type === 'application/pdf' || extension === 'pdf') {
    return refused(
      `“${file.name}” is a PDF. Orbit can’t read the text out of PDFs yet, so it wasn’t added; copy the text you need into the question instead.`,
    );
  }
  const imageType: string | undefined = chatFileLimits.imageMediaTypes.includes(file.type)
    ? file.type
    : imageTypesByExtension.get(extension);
  if (imageType !== undefined) {
    return readImage(file, imageType, canSeeImages);
  }
  if (file.type.startsWith('text/') || textTypes.has(file.type) || textExtensions.has(extension)) {
    return readText(file);
  }
  return refused(
    `“${file.name}” wasn’t added: the assistant takes pictures (PNG, JPEG, GIF or WebP) and text files, such as .txt, .md, .csv, .json or code.`,
  );
}
