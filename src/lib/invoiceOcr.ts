import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { createWorker, PSM, type Worker } from 'tesseract.js';
import { placeInvoiceLines, type LaidText, type ParsedPurchaseLine } from '@/lib/invoiceParse';

const MAX_BYTES = 12 * 1024 * 1024;
const MAX_PDF_PAGES = 3;

let workerTask: Promise<Worker> | null = null;

async function ocrWorker(): Promise<Worker> {
  if (!workerTask) {
    workerTask = createWorker('tur+eng')
      .then(async (worker) => {
        await worker.setParameters({
          tessedit_pageseg_mode: PSM.AUTO,
          preserve_interword_spaces: '1',
        });
        return worker;
      })
      .catch((error: unknown) => {
        workerTask = null;
        throw error;
      });
  }
  return workerTask;
}

function repairOcrDigits(text: string): string {
  return text.replace(/[0-9OoIl|,.]{2,}/g, (token) => {
    if (!/\d/.test(token)) return token;
    return token.replace(/[Oo]/g, '0').replace(/[Il|]/g, '1');
  });
}

function wordsFromBlocks(blocks: { paragraphs?: { lines?: { bbox?: { y0: number }; words?: { text: string; bbox: { x0: number; y0: number; x1: number } }[] }[] }[] }[] | null): LaidText[] {
  const words: LaidText[] = [];
  for (const block of blocks ?? []) {
    for (const paragraph of block.paragraphs ?? []) {
      for (const line of paragraph.lines ?? []) {
        for (const word of line.words ?? []) {
          const text = repairOcrDigits(word.text ?? '');
          if (!text.trim()) continue;
          words.push({
            str: text,
            x: word.bbox.x0,
            y: line.bbox?.y0 ?? word.bbox.y0,
            width: Math.max(word.bbox.x1 - word.bbox.x0, 1),
          });
        }
      }
    }
  }
  return words;
}

async function recognize(image: HTMLCanvasElement): Promise<ParsedPurchaseLine[]> {
  const worker = await ocrWorker();
  const result = await worker.recognize(image, {}, { text: true, blocks: true });
  return placeInvoiceLines(wordsFromBlocks(result.data.blocks), { descendingY: false, yTolerance: 16 });
}

function contrastCanvas(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const scale = width < 1600 ? Math.min(3, 1600 / Math.max(width, 1)) : 1;
  const canvas = window.document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(width * scale));
  canvas.height = Math.max(1, Math.floor(height * scale));
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return canvas;
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = image.data;
  for (let index = 0; index < pixels.length; index += 4) {
    const gray = pixels[index] * 0.299 + pixels[index + 1] * 0.587 + pixels[index + 2] * 0.114;
    const contrasted = Math.min(255, Math.max(0, (gray - 128) * 1.35 + 128));
    pixels[index] = contrasted;
    pixels[index + 1] = contrasted;
    pixels[index + 2] = contrasted;
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

async function canvasFromFile(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  try {
    return contrastCanvas(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}

interface PositionedItem {
  str: string;
  x: number;
  y: number;
  width: number;
}

function linesFromItems(items: unknown[]): ParsedPurchaseLine[] {
  const positioned: PositionedItem[] = [];
  for (const item of items) {
    if (!item || typeof item !== 'object' || !('str' in item)) continue;
    const row = item as { str: string; transform?: number[]; width?: number };
    if (!row.str || !row.transform) continue;
    positioned.push({
      str: row.str,
      x: row.transform[4] ?? 0,
      y: row.transform[5] ?? 0,
      width: typeof row.width === 'number' && row.width > 0 ? row.width : row.str.length * 4,
    });
  }
  return placeInvoiceLines(positioned, { descendingY: true, yTolerance: 8 });
}

async function readPdf(file: File): Promise<ParsedPurchaseLine[]> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const data = new Uint8Array(await file.arrayBuffer());
  const document = await pdfjs.getDocument({ data }).promise;
  const pageCount = Math.min(document.numPages, MAX_PDF_PAGES);
  const read: ParsedPurchaseLine[] = [];

  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    read.push(...linesFromItems(content.items));
  }
  if (read.length > 0) return read.slice(0, 400);

  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(3, Math.max(2, 1600 / Math.max(base.width, 1)));
    const viewport = page.getViewport({ scale });
    const canvas = window.document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    await page.render({ canvas, viewport }).promise;
    const prepared = contrastCanvas(canvas, canvas.width, canvas.height);
    read.push(...(await recognize(prepared)));
  }
  return read.slice(0, 400);
}

export async function extractInvoiceLines(file: File): Promise<ParsedPurchaseLine[]> {
  if (file.size > MAX_BYTES) throw new Error('too_large');
  const name = file.name.toLowerCase();
  const isPdf = file.type === 'application/pdf' || name.endsWith('.pdf');
  const isImage = file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp' || /\.(jpe?g|png|webp)$/.test(name);
  if (!isPdf && !isImage) throw new Error('unsupported');
  if (isPdf) return readPdf(file);

  return recognize(await canvasFromFile(file));
}
