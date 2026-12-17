import { ChatFileKind } from '@shared/ai/chat-file-kind';
import { describe, expect, it } from 'vitest';

import type { QuestionFileReading } from './question-file-reading';
import { readQuestionFile } from './read-question-file';

const pngBytes: Uint8Array<ArrayBuffer> = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe('readQuestionFile', (): void => {
  it('reads a picture as base64 when the service can look at it', async (): Promise<void> => {
    const reading: QuestionFileReading = await readQuestionFile(
      new File([pngBytes], 'chart.png', { type: 'image/png' }),
      true,
    );

    expect(reading).toEqual({
      file: { kind: ChatFileKind.Image, name: 'chart.png', mediaType: 'image/png', content: 'iVBORw0KGgo=' },
      problem: undefined,
    });
  });

  it('knows a picture by its name when the system gives no type', async (): Promise<void> => {
    const reading: QuestionFileReading = await readQuestionFile(new File([pngBytes], 'photo.JPG'), true);

    expect(reading.file?.mediaType).toBe('image/jpeg');
  });

  it('refuses a picture, saying what to do, when the service cannot look at it', async (): Promise<void> => {
    const reading: QuestionFileReading = await readQuestionFile(
      new File([pngBytes], 'chart.png', { type: 'image/png' }),
      false,
    );

    expect(reading.file).toBeUndefined();
    expect(reading.problem).toContain('can’t look at pictures');
  });

  it('refuses a picture over 5 MB', async (): Promise<void> => {
    const reading: QuestionFileReading = await readQuestionFile(
      new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'huge.png', { type: 'image/png' }),
      true,
    );

    expect(reading.problem).toContain('larger than 5 MB');
  });

  it('reads Markdown, CSV and code as text', async (): Promise<void> => {
    const notes: QuestionFileReading = await readQuestionFile(
      new File(['# Plan'], 'plan.md', { type: 'text/markdown' }),
      false,
    );
    const code: QuestionFileReading = await readQuestionFile(new File(['let x = 1;'], 'main.ts'), false);

    expect(notes.file).toEqual({
      kind: ChatFileKind.Text,
      name: 'plan.md',
      mediaType: 'text/markdown',
      content: '# Plan',
    });
    expect(code.file).toMatchObject({ kind: ChatFileKind.Text, mediaType: 'text/plain', content: 'let x = 1;' });
  });

  it('refuses a text file that is too long or not really text', async (): Promise<void> => {
    const long: QuestionFileReading = await readQuestionFile(new File(['a'.repeat(100_001)], 'long.txt'), true);
    const binary: QuestionFileReading = await readQuestionFile(new File([new Uint8Array([0, 1, 2])], 'x.txt'), true);

    expect(long.problem).toContain('too long');
    expect(binary.problem).toContain('isn’t readable text');
  });

  it('refuses a PDF, saying Orbit cannot read its text', async (): Promise<void> => {
    const reading: QuestionFileReading = await readQuestionFile(
      new File(['%PDF-1.7'], 'report.pdf', { type: 'application/pdf' }),
      true,
    );

    expect(reading.problem).toContain('can’t read the text out of PDFs');
  });

  it('refuses anything else, naming what it takes', async (): Promise<void> => {
    const reading: QuestionFileReading = await readQuestionFile(
      new File([new Uint8Array([1])], 'archive.zip', { type: 'application/zip' }),
      true,
    );

    expect(reading.problem).toContain('pictures (PNG, JPEG, GIF or WebP) and text files');
  });
});
